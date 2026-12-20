const teacherToken = localStorage.getItem("teacherToken");

const menuBtn = document.getElementById("menuBtn");
const menuDropdown = document.getElementById("menuDropdown");

const loginMenuBtn = document.getElementById("loginMenuBtn");
const sessionsMenuBtn = document.getElementById("sessionsMenuBtn");
const logoutMenuBtn = document.getElementById("logoutMenuBtn");

menuBtn?.addEventListener("click", () => {
  menuDropdown.classList.toggle("open");
});

document.addEventListener("click", (event) => {
  if (
    !event.target.closest(".top-menu")
  ) {
    menuDropdown?.classList.remove("open");
  }
});

if (!teacherToken) {
  sessionsMenuBtn.style.display = "none";
  logoutMenuBtn.style.display = "none";
} else {
  loginMenuBtn.style.display = "none";
}

loginMenuBtn?.addEventListener("click", () => {
  window.location.href = "login.html";
});

sessionsMenuBtn?.addEventListener("click", () => {
  window.location.href = "my-sessions.html";
});

logoutMenuBtn?.addEventListener("click", () => {
  localStorage.removeItem("teacherToken");

  window.location.reload();
});