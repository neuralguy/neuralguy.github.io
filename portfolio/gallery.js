const viewer = document.querySelector('dialog');
const fullImage = viewer.querySelector('img');
const caption = viewer.querySelector('.viewer-bar span');
const controls = document.querySelector('#controls');
let active;

function navigation(element, move) {
  element.querySelector('.prev').onclick = () => move(-1);
  element.querySelector('.next').onclick = () => move(1);
  element.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  let start;
  element.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  element.addEventListener('touchend', event => {
    if (!start || event.touches.length || window.visualViewport?.scale > 1) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (Math.abs(dx) > 48 && Math.abs(dx) > 1.5 * Math.abs(end.clientY - start.clientY)) {
      move(dx < 0 ? 1 : -1);
    }
    start = null;
  });
}

for (const project of document.querySelectorAll('article')) {
  const figure = project.querySelector('figure');
  const shot = figure.querySelector('.shot');
  const image = shot.querySelector('img');
  const steps = [...project.querySelectorAll('.steps a')];
  figure.append(controls.content.cloneNode(true));
  const label = figure.querySelector('.count');
  let index = 0;

  function select(next) {
    steps[index].removeAttribute('aria-current');
    index = (next + steps.length) % steps.length;
    const item = steps[index];
    item.setAttribute('aria-current', 'step');
    const title = item.querySelector('b').textContent;
    label.textContent = `${index + 1} / ${steps.length}　${title}`;
    shot.href = item.href;
    image.src = item.href;
    image.alt = item.querySelector('small').textContent;
    shot.setAttribute('aria-label', `Увеличить: ${title}`);
    if (viewer.open) {
      fullImage.src = image.src;
      fullImage.alt = image.alt;
      caption.textContent = label.textContent;
    }
  }

  steps.forEach((item, position) => {
    item.onclick = event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      select(position);
      if (figure.getBoundingClientRect().top < 0 && matchMedia('(max-width: 760px)').matches) {
        figure.scrollIntoView({block: 'start'});
      }
    };
  });
  const move = delta => select(index + delta);
  navigation(project, move);
  shot.onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || !viewer.showModal) return;
    event.preventDefault();
    active = move;
    viewer.showModal();
    select(index);
  };
  select(0);
}

navigation(viewer, delta => active(delta));
viewer.querySelector('.close').onclick = () => viewer.close();
viewer.onclick = event => {
  if (event.target === viewer) viewer.close();
};
