const AUTH_STORAGE_KEY = "footballSystemAuth";

function getStoredAuth() {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

function saveAuthSession(session) {
  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
}

function clearAuthSession() {
  window.localStorage.removeItem(AUTH_STORAGE_KEY);
}

function requireRole(expectedRole) {
  const session = getStoredAuth();
  if (!session || session.role !== expectedRole) {
    window.location.href = "login.html";
    return null;
  }
  return session;
}

function logout() {
  clearAuthSession();
  window.location.href = "login.html";
}
