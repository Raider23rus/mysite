// Ключи localStorage
const USERS_KEY = "ex8_users";
const CURRENT_KEY = "ex8_current";

// Получить всех пользователей
function getUsers() {
  return JSON.parse(localStorage.getItem(USERS_KEY) || "{}");
}

// Сохранить пользователей
function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// Текущий пользователь
export function getCurrentUser() {
  return localStorage.getItem(CURRENT_KEY);
}

// Выход
export function logout() {
  localStorage.removeItem(CURRENT_KEY);
}

// Регистрация
export function register(user, pass) {
  const users = getUsers();
  if (users[user]) return { ok: false, error: "Пользователь уже существует" };
  users[user] = pass;
  saveUsers(users);
  return { ok: true };
}

// Вход
export function login(user, pass) {
  const users = getUsers();
  if (users[user] !== pass) return { ok: false, error: "Неверный логин или пароль" };
  localStorage.setItem(CURRENT_KEY, user);
  return { ok: true };
}
