import { links } from "./data.js";
import { getCurrentUser, fetchCurrentUser, login, register, logout } from "./auth.js";
import { initCards } from "./cards.js";

const authScreen = document.getElementById("auth-screen");
const site = document.getElementById("site");
const authForm = document.getElementById("auth-form");
const authUser = document.getElementById("auth-user");
const authPass = document.getElementById("auth-pass");
const tabs = document.querySelectorAll(".tab");
const currentUserEl = document.getElementById("current-user");
const logoutBtn = document.getElementById("logout-btn");
const cardsGrid = document.getElementById("cards-grid");
const searchEl = document.getElementById("search");
const filesCountEl = document.getElementById("files-count");

let mode = "login";

tabs.forEach(tab => {
  tab.addEventListener("click", () => {
    tabs.forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    mode = tab.id === "tab-login" ? "login" : "register";
  });
});

authForm.addEventListener("submit", async e => {
  e.preventDefault();
  const user = authUser.value.trim();
  const pass = authPass.value.trim();
  if (!user || !pass) return;

  if (mode === "register") {
    const res = await register(user, pass);
    if (!res.ok) return alert(res.error);
    alert("Зарегистрирован. Теперь войди.");
    document.getElementById("tab-login").click();
  } else {
    const res = await login(user, pass);
    if (!res.ok) return alert(res.error);
    showSite();
  }
});

function showSite() {
  authScreen.classList.add("hidden");
  site.classList.remove("hidden");
  currentUserEl.textContent = getCurrentUser() || "";
  initCards(links, cardsGrid, searchEl, filesCountEl);
}

logoutBtn.addEventListener("click", async () => {
  await logout();
  site.classList.add("hidden");
  authScreen.classList.remove("hidden");
  authForm.reset();
});

(async () => {
  const activeUser = await fetchCurrentUser();
  if (activeUser) showSite();
})();
