const token = localStorage.getItem("teacherToken");

if (!token) {
  window.location.href = "login.html";
}

const sessionsBody = document.getElementById("sessionsBody");

async function loadSessions() {
  try {
    const response = await fetch("/api/my-sessions", {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const sessions = await response.json();

    if (!response.ok) {
      throw new Error("Ошибка загрузки занятий");
    }

    sessionsBody.innerHTML = "";

    sessions.forEach((session) => {
      const row = document.createElement("tr");

      row.innerHTML = `
        <td>${session.id}</td>
        <td>${session.room_name}</td>
        <td>${session.participants_count}</td>
        <td>${new Date(session.created_at).toLocaleString()}</td>
        <td>
          <a class="open-link" href="${session.screen_recording}" target="_blank">
            Открыть
          </a>
        </td>
      `;

      sessionsBody.appendChild(row);
    });
  } catch (error) {
    console.error(error);
  }
}

loadSessions();