const gallery = document.querySelector('#gallery');
const pagination = document.querySelector('.pagination');
const pageSize = 9;
const search = document.querySelector('#search');
const filters = document.querySelector('.filters');
const empty = document.querySelector('.empty');
const modal = document.querySelector('#project');
const detail = modal.querySelector('.detail');
const closeProjectButton = modal.querySelector('.dialog-close');
const viewer = document.querySelector('#screen-viewer');
const viewport = viewer.querySelector('.screen-viewport');
const viewerImage = viewport.querySelector('img');
const zoomButton = viewer.querySelector('.viewer-zoom');
const statusText = document.querySelector('#status');
const categories = ['Все', 'Telegram-боты', 'Mini Apps', 'ИИ', 'Автоматизация', 'Документы', 'Мониторинг'];
const arrow = '<svg aria-hidden="true"><use href="#out"/></svg>';
let active = 'Все';
let modalSource;
let project;
let screensRequest;
let shots = [];
let shotIndex = 0;
let preview;
const screenKinds = {
  web: 'Веб-интерфейс', desktop: 'Приложение для компьютера', telegram: 'Клиент Telegram',
  cli: 'Командная строка', output: 'Результат работы'
};

function normalize(text) {
  return text.toLowerCase().replaceAll('ё', 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim();
}

const inventory = projects.map(item => normalize([item.name, item.summary, ...item.tags, item.stack, item.task, item.solution].join(' ')));

function screenPath(id, index = 0) {
  return `assets/screens/${id}/${index + 1}.webp`;
}

function tags(item) {
  return item.tags.map(tag => `<span>${tag}</span>`).join('');
}

function render(page = 1) {
  const terms = normalize(search.value).split(' ');
  const matches = projects.filter((item, index) => (active === 'Все' || item.tags.includes(active)) && terms.every(term => inventory[index].includes(term)));
  const pages = Math.ceil(matches.length / pageSize);
  const start = (page - 1) * pageSize;
  gallery.innerHTML = matches.slice(start, start + pageSize).map(item => `
    <button class="card" type="button" data-id="${item.id}" aria-haspopup="dialog">
      <span class="art ${item.art}"><img src="${screenPath(item.id)}" alt="" loading="lazy"></span>
      <span class="card-meta"><span class="tags">${tags(item)}</span><span class="card-icon">${arrow}</span></span>
      <strong>${item.name}</strong>
      <span class="summary">${item.summary}</span>
    </button>`).join('');
  pagination.hidden = pages < 2;
  pagination.innerHTML = pages < 2 ? '' : Array.from({length: pages}, (_, index) => {
    const number = index + 1;
    return `<button type="button" data-page="${number}" aria-label="Страница ${number}"${number === page ? ' aria-current="page"' : ''}>${number}</button>`;
  }).join('');
  empty.hidden = matches.length > 0;
  document.querySelector('#total').textContent = matches.length;
  statusText.textContent = `Найдено проектов: ${matches.length}` + (pages > 1 ? `. Страница ${page} из ${pages}` : '');
  for (const button of filters.children) button.setAttribute('aria-pressed', button.textContent === active);
}

function loadScreens() {
  return screensRequest ??= new Promise(resolve => {
    const script = document.createElement('script');
    script.src = 'screens.js';
    script.onload = () => resolve(typeof screens === 'undefined' ? {} : screens);
    script.onerror = () => resolve({});
    document.head.append(script);
  });
}

function updateScreen(container) {
  const shot = shots[shotIndex];
  const image = container.querySelector('img');
  image.src = screenPath(project.id, shotIndex);
  image.alt = shot.alt;
  container.querySelector('.screen-caption span').textContent = shot.alt;
  container.querySelector('.screen-caption small').textContent = shot.kind === 'chat'
    ? 'Тестовый чат · ответы бота' : `${screenKinds[shot.kind]} · тестовые данные`;
  container.querySelector('.screen-controls').hidden = shots.length < 2;
  container.querySelector('.screen-count').textContent = `${shotIndex + 1} / ${shots.length}`;
}

function setZoom(zoomed) {
  viewport.classList.toggle('is-zoomed', zoomed);
  zoomButton.setAttribute('aria-pressed', zoomed);
  resizeZoom();
  viewport.scrollTo(0, 0);
}

function resizeZoom() {
  const {naturalWidth: width, naturalHeight: height} = viewerImage;
  const scale = Math.min(viewport.clientWidth / width, viewport.clientHeight / height);
  viewerImage.style.width = viewport.classList.contains('is-zoomed') && width
    ? `${Math.ceil(Math.max(width, 2 * width * scale))}px` : '';
}

function stepScreen(step) {
  if (shots.length < 2) return;
  shotIndex = (shotIndex + step + shots.length) % shots.length;
  updateScreen(preview);
  if (viewer.open) {
    setZoom(false);
    updateScreen(viewer);
  }
}

function bindSwipe(element, canSwipe) {
  let start;
  let swiped = false;
  element.addEventListener('pointerdown', event => {
    swiped = false;
    start = event.isPrimary && event.pointerType === 'touch' && canSwipe()
      ? {id: event.pointerId, x: event.clientX, y: event.clientY} : null;
  });
  element.addEventListener('pointercancel', () => { start = null; });
  element.addEventListener('pointerup', event => {
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      swiped = true;
      stepScreen(dx < 0 ? 1 : -1);
    }
  });
  element.addEventListener('click', event => {
    if (swiped && event.detail) event.stopImmediatePropagation();
    swiped = false;
  }, true);
}

function showProject(item) {
  project = item;
  shots = [];
  shotIndex = 0;
  preview = null;
  modal.classList.remove('has-screens');
  detail.innerHTML = `<span class="art ${item.art}"><img src="assets/${item.art}.webp" alt="" loading="lazy"></span><div class="tags">${tags(item)}</div>
    <h2 id="project-name">${item.name}</h2>
    <h3>Задача</h3><p>${item.task}</p>
    <h3>Решение</h3><p>${item.solution}</p>
    ${item.stack ? `<p class="stack">${item.stack}</p>` : ''}`;
  const message = `Евгений, здравствуйте! Интересует проект, похожий на «${item.name}».`;
  document.querySelector('#discuss').href = `https://t.me/neuralguy?text=${encodeURIComponent(message)}`;
  if (!modal.open) modal.showModal();
  closeProjectButton.focus({preventScroll: true});
  modal.scrollTop = 0;
  const illustration = detail.firstElementChild;
  loadScreens().then(collection => {
    if (!modal.open || !illustration.isConnected || !collection[item.id]?.length) return;
    shots = collection[item.id].slice(0, 3);
    preview = document.createElement('figure');
    preview.className = 'project-screens';
    preview.innerHTML = `<button class="screen-preview" type="button" aria-label="Рассмотреть снимок" aria-describedby="preview-caption" aria-haspopup="dialog"><img alt="" draggable="false"><span><svg aria-hidden="true"><use href="#lens"/></svg>Рассмотреть снимок</span></button>
      <figcaption class="screen-meta">
        <div class="screen-caption" id="preview-caption" role="status"><span></span><small></small></div>
        ${viewer.querySelector('.screen-controls').outerHTML}
      </figcaption>`;
    updateScreen(preview);
    const button = preview.querySelector('.screen-preview');
    bindSwipe(button, () => shots.length > 1);
    button.addEventListener('click', () => {
      history.pushState({...history.state, screenViewer: true}, '');
      syncViewer();
    });
    modal.classList.add('has-screens');
    illustration.replaceWith(preview);
    syncViewer();
  });
}

function closeViewer() {
  if (!viewer.open) return;
  viewer.close();
  viewerImage.removeAttribute('src');
  setZoom(false);
  preview?.querySelector('.screen-preview').focus({preventScroll: true});
}

function syncViewer() {
  if (!history.state?.screenViewer) closeViewer();
  else if (preview && !viewer.open) {
    updateScreen(viewer);
    viewer.showModal();
  }
}

function followLink() {
  const item = projects.find(item => location.hash === `#work-${item.id}`);
  if (item !== project) {
    closeViewer();
    if (item) showProject(item);
    else if (modal.open) {
      modal.close();
      const source = modalSource ?? gallery.querySelector(`[data-id="${project.id}"]`);
      (source?.isConnected ? source : search).focus({preventScroll: true});
      modalSource = null;
      project = undefined;
      shots = [];
      preview = null;
      detail.replaceChildren();
    }
  }
  if (item) syncViewer();
}

function dismissProject() {
  if (history.state?.fromGallery) history.back();
  else {
    history.replaceState(null, '', '#projects');
    followLink();
    document.querySelector('#projects').scrollIntoView({behavior: 'instant'});
  }
}

function bindDismiss(dialog, button, dismiss) {
  button.addEventListener('click', dismiss);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    dismiss();
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dismiss();
  });
}

filters.innerHTML = categories.map(tag => `<button type="button">${tag}</button>`).join('');
filters.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  active = button.textContent;
  render();
});
search.addEventListener('input', () => render());
pagination.addEventListener('click', event => {
  const button = event.target.closest('[data-page]');
  if (!button || button.hasAttribute('aria-current')) return;
  render(Number(button.dataset.page));
  gallery.firstElementChild.focus({preventScroll: true});
  document.querySelector('#projects').scrollIntoView({behavior: 'instant'});
});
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
bindDismiss(modal, closeProjectButton, dismissProject);
const viewerCloseButton = viewer.querySelector('.viewer-close');
bindDismiss(viewer, viewerCloseButton, () => history.back());
zoomButton.addEventListener('click', () => setZoom(!viewport.classList.contains('is-zoomed')));
viewerImage.addEventListener('load', resizeZoom);
new ResizeObserver(resizeZoom).observe(viewport);
bindSwipe(viewport, () => shots.length > 1 && !viewport.classList.contains('is-zoomed'));
for (const dialog of [modal, viewer]) {
  dialog.addEventListener('click', event => {
    const button = event.target.closest('[data-step]');
    if (button) stepScreen(Number(button.dataset.step));
  });
  dialog.addEventListener('keydown', event => {
    if (shots.length < 2 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.target === viewport && viewport.classList.contains('is-zoomed')) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    stepScreen(event.key === 'ArrowLeft' ? -1 : 1);
  });
}
window.addEventListener('popstate', followLink);
window.addEventListener('hashchange', followLink);
const linkedIndex = projects.findIndex(item => location.hash === `#work-${item.id}`);
render(linkedIndex < 0 ? 1 : Math.floor(linkedIndex / pageSize) + 1);
followLink();
