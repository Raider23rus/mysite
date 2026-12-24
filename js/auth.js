const USERS_KEY = "ex8_users";
const CURRENT_KEY = "ex8_current";
const LOGIN_REGEX = /^[a-zA-Z][a-zA-Z0-9_-]{2,19}$/;

function getUsers() {
  return JSON.parse(localStorage.getItem(USERS_KEY) || "{}");
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function validateLogin(user) {
  const normalized = (user || "").trim().toLowerCase();

  if (!normalized) {
    return { ok: false, error: "Введите логин" };
  }
  if (!LOGIN_REGEX.test(normalized)) {
    return {
      ok: false,
      error: "Логин: 3–20 символов, только латиница, цифры, '_' или '-', первый символ — буква"
    };
  }
  return { ok: true, value: normalized };
}

export function getCurrentUser() {
  return localStorage.getItem(CURRENT_KEY);
}

export function logout() {
  localStorage.removeItem(CURRENT_KEY);
}

export function register(user, pass) {
  const check = validateLogin(user);
  if (!check.ok) return { ok: false, error: check.error };

  const loginName = check.value;
  const users = getUsers();
  if (users[loginName]) return { ok: false, error: "Пользователь уже существует" };

  users[loginName] = pass;
  saveUsers(users);
  return { ok: true };
}

export function login(user, pass) {
  const check = validateLogin(user);
  if (!check.ok) return { ok: false, error: check.error };

  const loginName = check.value;
  const users = getUsers();
  if (users[loginName] !== pass) return { ok: false, error: "Неверный логин или пароль" };

  localStorage.setItem(CURRENT_KEY, loginName);
  return { ok: true };
}
