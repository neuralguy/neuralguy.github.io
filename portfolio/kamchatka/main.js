const menu = document.getElementById('menu');
const toggle = document.querySelector('.menu-toggle');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');

function showMenu(open) {
  menu.classList.toggle('visible', open);
  toggle.setAttribute('aria-expanded', open);
  toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
}

toggle.addEventListener('click', () => {
  const open = !menu.classList.contains('visible');
  showMenu(open);
  if (open) menu.querySelector('a').focus();
});
document.addEventListener('click', event => {
  if (menu.classList.contains('visible') && !toggle.contains(event.target)) showMenu(false);
});
document.addEventListener('focusin', event => {
  if (menu.classList.contains('visible') && !menu.contains(event.target) && !toggle.contains(event.target)) showMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('visible')) {
    showMenu(false);
    toggle.focus();
  }
});

const hero = document.querySelector('.hero');
const rider = document.querySelector('.action-shot');
const headline = document.querySelector('.headline');
function depth() {
  const offset = Math.min(window.scrollY, hero.offsetHeight);
  rider.style.transform = `translateY(${-offset * .09}px) rotate(${-offset * .006}deg)`;
  headline.style.transform = `translateY(${Math.min(16, offset * .1)}px)`;
}
function setMotion() {
  if (motion.matches) {
    window.addEventListener('scroll', depth, {passive: true});
    depth();
  } else {
    window.removeEventListener('scroll', depth);
    rider.style.transform = headline.style.transform = '';
  }
}
motion.addEventListener('change', setMotion);
setMotion();

const photos = Array.from(document.querySelectorAll('.filmstrip img'));
const dayPhoto = document.querySelector('.day-photo img');
const days = document.querySelectorAll('.days details');
for (const day of days) {
  day.addEventListener('toggle', async () => {
    if (!day.open) return;
    const photo = photos.find(image => image.src.endsWith(`/${day.dataset.scene}.webp`));
    if (dayPhoto.src === photo.src) return;
    const next = new Image();
    next.src = photo.src;
    await next.decode();
    if (!day.open) return;
    dayPhoto.alt = photo.alt;
    dayPhoto.src = next.src;
    if (motion.matches) dayPhoto.animate([{opacity: .3, transform: 'scale(1.04)'}, {opacity: 1, transform: 'scale(1)'}], {duration: 400, easing: 'ease-out'});
  });
}

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
}

const viewer = document.getElementById('viewer');
const frame = viewer.querySelector('.frame img');
const strip = document.querySelector('.filmstrip');
let current = 0;
function viewPhoto(index) {
  current = (index + photos.length) % photos.length;
  const photo = photos[current];
  frame.alt = photo.alt;
  frame.src = photo.src;
  viewer.querySelector('p').textContent = `0${current + 1} / 0${photos.length}`;
  if (motion.matches) frame.animate([{opacity: .5, transform: 'scale(.98)'}, {opacity: 1, transform: 'none'}], {duration: 320, easing: 'ease-out'});
}
for (const button of document.querySelectorAll('[data-photo]')) {
  button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', () => {
    viewPhoto(Number(button.dataset.photo));
    viewer.showModal();
  });
}
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') viewPhoto(current - 1);
  if (event.key === 'ArrowRight') viewPhoto(current + 1);
});
let startX;
frame.addEventListener('touchmove', event => {
  if (event.touches.length === 1 && event.cancelable) event.preventDefault();
}, {passive: false});
frame.addEventListener('pointerdown', event => {startX = event.clientX});
frame.addEventListener('pointerup', event => {
  if (Math.abs(event.clientX - startX) > 48) viewPhoto(current + Math.sign(startX - event.clientX));
  startX = undefined;
});
frame.draggable = false;

function steps(section, callback) {
  section.querySelectorAll('[data-step]').forEach(button => button.addEventListener('click', () => callback(Number(button.dataset.step))));
}
steps(viewer, direction => viewPhoto(current + direction));
steps(document.getElementById('gallery'), direction => {
  const limit = strip.scrollWidth - strip.clientWidth;
  const position = strip.scrollLeft;
  const offsets = photos.map(img => Math.min(limit, img.parentElement.offsetLeft - photos[0].parentElement.offsetLeft));
  const target = direction > 0 ? offsets.find(x => x > position + 3) ?? 0 : offsets.reverse().find(x => x < position - 3) ?? limit;
  strip.scrollTo({left: target, behavior: motion.matches ? 'smooth' : 'instant'});
});

const trip = document.getElementById('trip');
const save = document.getElementById('save');
const count = document.getElementById('count');
const price = document.getElementById('sum');
const money = new Intl.NumberFormat('ru-RU');
let start;
let people;

function calendar() {
  const date = new Date(start);
  const from = start.replaceAll('-', '');
  date.setUTCDate(date.getUTCDate() + 7);
  const until = date.toISOString().slice(0, 10).replaceAll('-', '');
  const now = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
  const route = Array.from(days, day => day.querySelector('summary').innerText.trim().replace(/\s+/g,' ')).join('\\n');
  const description = `DESCRIPTION:Участников: ${people}\\nСтоимость: ${price.value}\\n${route}`;
  const folded = description.match(/.{1,35}/gu).join('\r\n ');
  const event = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//SNEG//Kamchatka//RU','BEGIN:VEVENT',`UID:kamchatka-${from}@sneg.example`,`DTSTAMP:${now}`,`DTSTART;VALUE=DATE:${from}`,`DTEND;VALUE=DATE:${until}`,'SUMMARY:Камчатка — фрирайд с SNEG','LOCATION:Камчатка\\, Елизово',folded,'END:VEVENT','END:VCALENDAR',''].join('\r\n');
  save.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(event);
  save.download = `sneg-${start}.ics`;
}
function setPeople(value) {
  people = Math.max(1, Math.min(8, value));
  count.value = people;
  price.value = `${money.format(158000 * people)} ₽`;
  trip.querySelector('[data-step="-1"]').disabled = people === 1;
  trip.querySelector('[data-step="1"]').disabled = people === 8;
  calendar();
}
steps(trip, direction => setPeople(people + direction));
document.querySelectorAll('[data-date]').forEach(button => {
  button.addEventListener('click', () => {
    start = button.dataset.date;
    document.getElementById('chosen-date').textContent = button.textContent.trim() + ' 2027';
    setPeople(1);
    trip.showModal();
  });
});
