const USERS_KEY = "ex8_users";
const CURRENT_KEY = "ex8_current";

function getUsers() {
  return JSON.parse(localStorage.getItem(USERS_KEY) || "{}");
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getCurrentUser() {
  return localStorage.getItem(CURRENT_KEY);
}

export function logout() {
  localStorage.removeItem(CURRENT_KEY);
}

export function register(user, pass) {
  const users = getUsers();
  if (users[user]) return { ok: false, error: "Пользователь уже существует" };
  users[user] = pass;
  saveUsers(users);
  return { ok: true };
}

export function login(user, pass) {
  const users = getUsers();
  if (users[user] !== pass) return { ok: false, error: "Неверный логин или пароль" };
  localStorage.setItem(CURRENT_KEY, user);
  return { ok: true };
}
