const API_BASE = ""; // если Worker повешен на aqodix.ru/api/*, оставьте пустым; иначе укажите https://<worker>.workers.dev
const TOKEN_KEY = "ex8_token";
const USER_KEY = "ex8_current";
const LOGIN_REGEX = /^[a-zA-Z][a-zA-Z0-9_-]{2,19}$/;

export function validateLogin(user) {
  const normalized = (user || "").trim().toLowerCase();
  if (!normalized) {
    return { ok: false, error: "Введите логин" };
  }
  if (!LOGIN_REGEX.test(normalized)) {
    return {
      ok: false,
      error: "Логин: 3–20 символов, только латиница, цифры, '_' или '-', первый символ — буква",
    };
  }
  return { ok: true, value: normalized };
}

export function getCurrentUser() {
  return localStorage.getItem(USER_KEY);
}

export async function fetchCurrentUser() {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = token ? { Authorization: `Bearer ${token}` } : {};

  try {
    const res = await fetch(`${API_BASE}/api/me`, {
      credentials: "include",
      headers,
    });
    if (!res.ok) {
      localStorage.removeItem(USER_KEY);
      return null;
    }
    const data = await res.json();
    if (data.user) {
      localStorage.setItem(USER_KEY, data.user);
      return data.user;
    }
    return null;
  } catch {
    return null;
  }
}

export async function register(user, pass) {
  const check = validateLogin(user);
  if (!check.ok) return { ok: false, error: check.error };

  const res = await fetch(`${API_BASE}/api/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ user: check.value, pass }),
  });
  return res.json().catch(() => ({ ok: false, error: "Ошибка сервера" }));
}

export async function login(user, pass) {
  const check = validateLogin(user);
  if (!check.ok) return { ok: false, error: check.error };

  const res = await fetch(`${API_BASE}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ user: check.value, pass }),
  });
  const data = await res.json().catch(() => ({ ok: false, error: "Ошибка сервера" }));

  if (data.ok && data.user) {
    localStorage.setItem(USER_KEY, data.user);
    if (data.token) localStorage.setItem(TOKEN_KEY, data.token);
  }
  return data;
}

export async function logout() {
  const token = localStorage.getItem(TOKEN_KEY);
  try {
    await fetch(`${API_BASE}/api/logout`, {
      method: "POST",
      credentials: "include",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } finally {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
}
