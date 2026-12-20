const emailInput = document.getElementById("emailInput");
const passwordInput = document.getElementById("passwordInput");
const loginBtn = document.getElementById("loginBtn");
const errorText = document.getElementById("errorText");

loginBtn.addEventListener("click", async () => {
  const email = emailInput.value.trim();
  const password = passwordInput.value.trim();

  errorText.textContent = "";

  try {
    const response = await fetch("/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (!response.ok) {
      errorText.textContent = data.error || "Ошибка входа";
      return;
    }

    localStorage.setItem("teacherToken", data.token);
    localStorage.setItem("teacherName", data.teacher.name);
    localStorage.setItem("role", "teacher");

    window.location.href = "create.html";
  } catch (error) {
    errorText.textContent = "Ошибка соединения с сервером";
  }
});