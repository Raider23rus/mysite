// Отрисовка карточек и поиск
export function initCards(links, gridEl, searchEl) {
  // Отрисовать список
  function render(list) {
    gridEl.innerHTML = list.map(item => `
      <a class="card" href="${item.url}" target="_blank" rel="noopener">
        <h3>${item.title}</h3>
        <p>${item.desc}</p>
      </a>
    `).join("");
  }

  // Первичная отрисовка
  render(links);

  // Поиск
  searchEl.addEventListener("input", () => {
    const q = searchEl.value.toLowerCase();
    render(links.filter(l =>
      l.title.toLowerCase().includes(q) ||
      l.desc.toLowerCase().includes(q) ||
      l.tag.toLowerCase().includes(q)
    ));
  });
}
