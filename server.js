import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import sqlite3 from "sqlite3";
import { open } from "sqlite";
import multer from "multer";
import fs from "fs";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const DAILY_API_KEY = process.env.DAILY_API_KEY;
const JWT_SECRET = process.env.JWT_SECRET || "eduspace_secret_key";

if (!fs.existsSync("records")) {
  fs.mkdirSync("records");
}

app.use(cors());
app.use(express.json());
app.use(express.static("."));
app.use("/records", express.static("records"));

const storage = multer.diskStorage({
  destination: "records/",
  filename: (req, file, cb) => {
    cb(null, `eduspace-recording-${Date.now()}.webm`);
  }
});

const upload = multer({ storage });

const db = await open({
  filename: "./eduspace.db",
  driver: sqlite3.Database
});

await db.exec(`
  CREATE TABLE IF NOT EXISTS teachers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_id INTEGER NOT NULL,
    teacher_name TEXT NOT NULL,
    room_name TEXT NOT NULL,
    room_url TEXT NOT NULL,
    participants_count INTEGER DEFAULT 0,
    screen_recording TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (teacher_id) REFERENCES teachers(id)
  );
`);

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ error: "Нет токена" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.teacher = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: "Неверный токен" });
  }
}

app.post("/api/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: "Заполните все поля" });
    }

    const existingTeacher = await db.get(
      "SELECT * FROM teachers WHERE email = ?",
      email
    );

    if (existingTeacher) {
      return res.status(400).json({ error: "Такой email уже зарегистрирован" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await db.run(
      "INSERT INTO teachers (name, email, password_hash) VALUES (?, ?, ?)",
      name,
      email,
      passwordHash
    );

    return res.json({
      message: "Регистрация успешна",
      teacherId: result.lastID
    });
  } catch (error) {
    console.error("register error:", error);
    return res.status(500).json({ error: "Ошибка регистрации" });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const teacher = await db.get(
      "SELECT * FROM teachers WHERE email = ?",
      email
    );

    if (!teacher) {
      return res.status(400).json({ error: "Неверный email или пароль" });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      teacher.password_hash
    );

    if (!isPasswordValid) {
      return res.status(400).json({ error: "Неверный email или пароль" });
    }

    const token = jwt.sign(
      {
        id: teacher.id,
        name: teacher.name,
        email: teacher.email
      },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.json({
      token,
      teacher: {
        id: teacher.id,
        name: teacher.name,
        email: teacher.email
      }
    });
  } catch (error) {
    console.error("login error:", error);
    return res.status(500).json({ error: "Ошибка входа" });
  }
});

app.post("/api/create-room", authMiddleware, async (req, res) => {
  try {
    const roomName = String(req.body.roomName || "").trim();

    if (!roomName) {
      return res.status(400).json({ error: "Введите название комнаты" });
    }

    const dailyResponse = await fetch("https://api.daily.co/v1/rooms", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${DAILY_API_KEY}`
      },
      body: JSON.stringify({
        name: roomName,
        privacy: "public",
        properties: {
          enable_screenshare: true,
          start_video_off: true,
          start_audio_off: true
        }
      })
    });

    const data = await dailyResponse.json();

    if (!dailyResponse.ok) {
      return res.status(dailyResponse.status).json({
        error: data?.info || data?.error || "Daily API error"
      });
    }

    const sessionResult = await db.run(
      `
      INSERT INTO sessions 
      (teacher_id, teacher_name, room_name, room_url, participants_count, screen_recording)
      VALUES (?, ?, ?, ?, ?, ?)
      `,
      req.teacher.id,
      req.teacher.name,
      data.name,
      data.url,
      2,
      null
    );

    return res.json({
      sessionId: sessionResult.lastID,
      roomName: data.name,
      roomUrl: data.url
    });
  } catch (error) {
    console.error("create-room error:", error);
    return res.status(500).json({
      error: "Server error while creating room"
    });
  }
});

app.post(
  "/api/upload-recording",
  authMiddleware,
  upload.single("recording"),
  async (req, res) => {
    try {
      const { sessionId } = req.body;

      if (!req.file) {
        return res.status(400).json({ error: "Файл записи не получен" });
      }

      if (!sessionId) {
        return res.status(400).json({ error: "sessionId is required" });
      }

      const recordingUrl = `/records/${req.file.filename}`;

      await db.run(
        `
        UPDATE sessions
        SET screen_recording = ?
        WHERE id = ? AND teacher_id = ?
        `,
        recordingUrl,
        sessionId,
        req.teacher.id
      );

      return res.json({
        message: "Запись сохранена",
        recordingUrl
      });
    } catch (error) {
      console.error("upload-recording error:", error);
      return res.status(500).json({
        error: "Ошибка сохранения записи"
      });
    }
  }
);

app.get("/api/my-sessions", authMiddleware, async (req, res) => {
  try {
    const sessions = await db.all(
      `
      SELECT 
        id,
        teacher_name,
        room_name,
        room_url,
        participants_count,
        screen_recording,
        created_at
      FROM sessions
      WHERE teacher_id = ?
      ORDER BY created_at DESC
      `,
      req.teacher.id
    );

    return res.json(sessions);
  } catch (error) {
    console.error("my-sessions error:", error);
    return res.status(500).json({ error: "Ошибка получения занятий" });
  }
});

app.delete("/api/delete-room", authMiddleware, async (req, res) => {
  try {
    const { roomName } = req.body;

    if (!roomName) {
      return res.status(400).json({ error: "roomName is required" });
    }

    const dailyResponse = await fetch(
      `https://api.daily.co/v1/rooms/${encodeURIComponent(roomName)}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${DAILY_API_KEY}`
        }
      }
    );

    const data = await dailyResponse.json();

    if (!dailyResponse.ok) {
      return res.status(dailyResponse.status).json({
        error: data?.info || data?.error || "Daily delete room error"
      });
    }

    return res.json({
      message: "Room deleted",
      roomName
    });
  } catch (error) {
    console.error("delete-room error:", error);
    return res.status(500).json({
      error: "Server error while deleting room"
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server started on http://localhost:${PORT}`);
});