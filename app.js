const gallery = document.querySelector('#gallery');
const search = document.querySelector('#search');
const filters = document.querySelector('.filters');
const empty = document.querySelector('.empty');
const modal = document.querySelector('dialog');
const detail = modal.querySelector('.detail');
const statusText = document.querySelector('#status');
const categories = ['Все', 'Telegram-боты', 'Mini Apps', 'ИИ', 'Автоматизация', 'Документы', 'Мониторинг'];
const arrow = '<svg aria-hidden="true"><use href="#out"/></svg>';
let active = 'Все';
let modalSource;

function normalize(text) {
  return text.toLowerCase().replaceAll('ё', 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim();
}

const inventory = projects.map(item => normalize([item.name, item.summary, ...item.tags, item.stack, item.task, item.solution].join(' ')));

function cover(item) {
  return `<span class="art ${item.art}"><img src="assets/${item.art}.webp" alt="" loading="lazy"></span>`;
}

function tags(item) {
  return item.tags.map(tag => `<span>${tag}</span>`).join('');
}

function render() {
  const terms = normalize(search.value).split(' ');
  const matches = projects.filter((item, index) => (active === 'Все' || item.tags.includes(active)) && terms.every(term => inventory[index].includes(term)));
  const split = active === 'Все' && !search.value.trim() ? 6 : 3;
  const cards = matches.slice(0, split).map(item => `
    <button class="card" type="button" data-id="${item.id}" aria-haspopup="dialog">
      ${cover(item)}
      <span class="card-icon">${arrow}</span>
      <span class="tags">${tags(item)}</span>
      <strong>${item.name}</strong>
      <span class="summary">${item.summary}</span>
    </button>`);
  const rows = matches.slice(split).map(item => `
    <button class="row" type="button" data-id="${item.id}" aria-haspopup="dialog">
      ${cover(item)}
      <span class="description"><strong>${item.name}</strong><span class="summary">${item.summary}</span></span>
      <span class="tags">${tags(item)}</span>
      ${arrow}
    </button>`);
  gallery.innerHTML = `<div class="cards">${cards.join('')}</div>${rows.length ? `<div class="rows">${rows.join('')}</div>` : ''}`;
  empty.hidden = matches.length > 0;
  document.querySelector('#total').textContent = matches.length;
  statusText.textContent = `Найдено проектов: ${matches.length}`;
  for (const button of filters.children) button.setAttribute('aria-pressed', button.textContent === active);
}

function showProject(item) {
  detail.innerHTML = `${cover(item)}<div class="tags">${tags(item)}</div>
    <h2 id="project-name">${item.name}</h2>
    <h3>Задача</h3><p>${item.task}</p>
    <h3>Решение</h3><p>${item.solution}</p>
    ${item.stack ? `<p class="stack">${item.stack}</p>` : ''}`;
  const message = `Евгений, здравствуйте! Интересует проект, похожий на «${item.name}».`;
  document.querySelector('#discuss').href = `https://t.me/neuralguy?text=${encodeURIComponent(message)}`;
  modal.showModal();
  modal.scrollTop = 0;
}

function followLink() {
  const item = projects.find(project => location.hash === `#work-${project.id}`);
  if (item) showProject(item);
  else if (modal.open) modal.close();
}

filters.innerHTML = categories.map(tag => `<button type="button">${tag}</button>`).join('');
filters.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  active = button.textContent;
  render();
});
search.addEventListener('input', render);
empty.querySelector('button').addEventListener('click', () => {
  active = 'Все';
  search.value = '';
  render();
  search.focus({preventScroll: true});
});
gallery.addEventListener('click', event => {
  const card = event.target.closest('[data-id]');
  if (!card) return;
  modalSource = card;
  history.pushState({fromGallery: true}, '', `#work-${card.dataset.id}`);
  followLink();
});
modal.addEventListener('click', event => {
  if (event.target !== modal) return;
  const box = modal.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) modal.close();
});
modal.addEventListener('close', () => {
  if (location.hash.startsWith('#work-')) {
    if (history.state?.fromGallery) history.back();
    else {
      history.replaceState(null, '', '#projects');
      document.querySelector('#projects').scrollIntoView({behavior: 'instant'});
    }
  }
  modalSource?.focus({preventScroll: true});
  modalSource = null;
});
window.addEventListener('hashchange', followLink);
render();
followLink();
