const teacherToken = localStorage.getItem("teacherToken");

if (!teacherToken) {
  window.location.href = "login.html";
}

const teacherNameInput = document.getElementById("teacherName");
const roomNameInput = document.getElementById("roomName");
const createRoomBtn = document.getElementById("createRoomBtn");
const createStatus = document.getElementById("createStatus");
const mySessionsBtn = document.getElementById("mySessionsBtn");

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s_-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 40);
}

mySessionsBtn?.addEventListener("click", () => {
  window.location.href = "my-sessions.html";
});

createRoomBtn?.addEventListener("click", async () => {
  const teacherName = teacherNameInput.value.trim();
  const rawRoomName = roomNameInput.value.trim();

  if (!teacherName) {
    createStatus.textContent = "Введите имя преподавателя";
    return;
  }

  createStatus.textContent = "Создание комнаты...";

  try {
    const generatedName =
      slugify(rawRoomName) || `eduspace-${Date.now()}`;

    const token = localStorage.getItem("teacherToken");

    if (!token) {
      window.location.href = "login.html";
      return;
    }

    const response = await fetch("/api/create-room", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        roomName: generatedName
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Не удалось создать комнату");
    }

    const roomInfo = document.getElementById("roomInfo");
    const roomLinkInput = document.getElementById("roomLink");
    const copyBtn = document.getElementById("copyBtn");

    localStorage.setItem("username", teacherName);
    localStorage.setItem("roomUrl", data.roomUrl);
    localStorage.setItem("role", "teacher");
    localStorage.setItem("sessionId", data.sessionId);

    roomInfo.style.display = "block";
    roomLinkInput.value = data.roomUrl;

    copyBtn.onclick = () => {
      navigator.clipboard.writeText(data.roomUrl);
      copyBtn.textContent = "Скопировано!";
      setTimeout(() => {
        copyBtn.textContent = "Копировать ссылку";
      }, 1500);
    };

    setTimeout(() => {
      window.location.href = "conference.html";
}, 1500);
  } catch (error) {
    console.error(error);
    createStatus.textContent = error.message || "Ошибка создания комнаты";
  }
});