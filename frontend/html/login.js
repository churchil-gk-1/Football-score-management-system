const API = "http://localhost:5000/api";

const loginToast = document.getElementById("loginToast");
let loginToastTimer;

function showLoginToast(message, isError = false) {
  loginToast.textContent = message;
  loginToast.style.borderColor = isError ? "rgba(255, 107, 107, 0.35)" : "rgba(67, 217, 163, 0.35)";
  loginToast.classList.add("visible");
  window.clearTimeout(loginToastTimer);
  loginToastTimer = window.setTimeout(() => loginToast.classList.remove("visible"), 2800);
}

function setRole(role) {
  const roleInput = document.getElementById("role");
  const title = document.getElementById("loginTitle");
  const description = document.getElementById("loginDescription");
  const button = document.getElementById("loginButton");
  const email = document.getElementById("email");

  roleInput.value = role;
  document.querySelectorAll("[data-role-card]").forEach((card) => {
    card.classList.toggle("active", card.dataset.roleCard === role);
  });

  if (role === "admin") {
    title.textContent = "Admin login";
    description.textContent = "Sign in with admin credentials to access the management dashboard.";
    button.textContent = "Login as admin";
    email.placeholder = "admin@football.com";
  } else {
    title.textContent = "User login";
    description.textContent = "Sign in with user credentials to access the viewer dashboard.";
    button.textContent = "Login as user";
    email.placeholder = "user@football.com";
  }
}

async function handleLogin(event) {
  event.preventDefault();

  const payload = {
    role: document.getElementById("role").value,
    email: document.getElementById("email").value.trim(),
    password: document.getElementById("password").value
  };

  if (!payload.email || !payload.password) {
    showLoginToast("Enter your email and password.", true);
    return;
  }

  try {
    const response = await fetch(`${API}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Login failed.");
    }

    saveAuthSession({
      token: data.token,
      role: data.role,
      name: data.name
    });

    window.location.href = data.redirectTo || "login.html";
  } catch (error) {
    showLoginToast(error.message, true);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  const session = getStoredAuth();
  if (session?.role === "admin") {
    window.location.href = "index.html";
    return;
  }
  if (session?.role === "user") {
    window.location.href = "user.html";
    return;
  }

  document.querySelectorAll("[data-role-card]").forEach((card) => {
    card.addEventListener("click", () => setRole(card.dataset.roleCard));
  });

  document.getElementById("loginForm").addEventListener("submit", handleLogin);
  setRole("admin");
});
