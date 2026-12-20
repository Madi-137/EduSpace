const usernameInput = document.getElementById("username");
const roomInput = document.getElementById("roomInput");

const joinBtn = document.getElementById("joinBtn");
const createPageBtn = document.getElementById("createPageBtn");
const errorText = document.getElementById("errorText");

function showError(text) {
  if (errorText) {
    errorText.textContent = text;
  }
}

function clearError() {
  if (errorText) {
    errorText.textContent = "";
  }
}

function parseRoom(input) {
  if (!input) return null;

  const value = input.trim();

  if (value.startsWith("http://") || value.startsWith("https://")) {
    return value;
  }

  return `https://eduspace1.daily.co/${value}`;
}

createPageBtn?.addEventListener("click", () => {
  const username = usernameInput?.value.trim();

  if (!username) {
    showError("Введите имя");
    return;
  }

  clearError();
  localStorage.setItem("username", username);
  window.location.href = "create.html";
});

joinBtn?.addEventListener("click", () => {
  const username = usernameInput?.value.trim();
  const roomValue = roomInput?.value.trim();

  if (!username) {
    showError("Введите имя");
    return;
  }

  if (!roomValue) {
    showError("Введите ссылку или код комнаты");
    return;
  }

  clearError();

  const roomUrl = parseRoom(roomValue);

  localStorage.setItem("username", username);
  localStorage.setItem("roomUrl", roomUrl);
  localStorage.setItem("role", "student");

  window.location.href = "conference.html";
});