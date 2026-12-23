export function initCards(links, gridEl, searchEl, countEl) {
  function render(list) {
    if (countEl) countEl.textContent = list.length;

    gridEl.innerHTML = list.map(item => `
      <a class="card" href="${item.url}" target="_blank" rel="noopener">
        <div class="card-thumb">${item.title.slice(0, 2).toUpperCase()}</div>
        <div class="card-body">
          <h3>${item.title}</h3>
          <p>${item.desc}</p>
        </div>
      </a>
    `).join("");
  }

  render(links);

  searchEl.addEventListener("input", () => {
    const q = searchEl.value.toLowerCase();
    render(links.filter(l =>
      l.title.toLowerCase().includes(q) ||
      l.desc.toLowerCase().includes(q) ||
      l.tag.toLowerCase().includes(q)
    ));
  });
}
