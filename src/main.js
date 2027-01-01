import './fonts.css';
import './style.css';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const text = JSON.parse($('#i18n').textContent);
const PHONE = '380935758812';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const spaced = (n) => (n < 10000 ? String(n) : String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0'));
const waLink = (t) => `https://wa.me/${PHONE}?text=${encodeURIComponent(t)}`;
document.documentElement.classList.add('js');

/* Menu */
const burger = $('.burger');
const toggleMenu = (on) => { burger.setAttribute('aria-expanded', on); document.body.classList.toggle('menu-open', on); };
burger.addEventListener('click', () => toggleMenu(burger.getAttribute('aria-expanded') !== 'true'));
$('#nav').addEventListener('click', (e) => e.target.closest('a') && toggleMenu(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { toggleMenu(false); burger.focus(); } });

/* The door */
const stage = $('#door');
const canvas = $('#door3d');
const chapters = $$('[data-chap]');
const tags = Object.fromEntries($$('[data-tag]').map((t) => [t.dataset.tag, t]));
const glassOut = $('#glass');
let door = null;
let progress = 0;
let shown = '';
let chosenFault = '';

function track() {
  const mid = innerHeight / 2;
  const centres = chapters.map((c) => { const r = c.getBoundingClientRect(); return r.top + r.height / 2; });
  let p = 0;
  for (let i = 0; i < centres.length - 1; i++) {
    if (mid >= centres[i + 1]) p = i + 1;
    else if (mid > centres[i]) { p = i + (mid - centres[i]) / (centres[i + 1] - centres[i]); break; }
    else break;
  }
  progress = p;
  door?.setProgress(p);
  stage.classList.toggle('show-tags', p > 0.8 && p < 1.35);
  document.body.classList.toggle('in-stage', stage.getBoundingClientRect().bottom > innerHeight * 0.6 && p > 0.3);
}
addEventListener('scroll', track, { passive: true });
addEventListener('resize', track);
track();

const onWindow = (open) => {
  const pct = Math.round(open * 100);
  const s = pct < 1 ? glassOut.dataset.closed : pct > 99 ? glassOut.dataset.open : `${glassOut.dataset.part} ${pct}%`;
  if (s !== shown) glassOut.textContent = shown = s;
};
const onPart = (k, x, y) => { tags[k].style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };

import('./scene.js').then(({ createDoor, PAINTS }) => {
  door = createDoor(canvas, { onWindow, onPart });
  if (import.meta.env.DEV) window.__door = door;
  door.setProgress(progress);
  new IntersectionObserver(([e]) => (e.isIntersecting ? door.start() : door.stop())).observe($('.stage-view'));
  if (progress < 0.3) door.intro();
  canvas.classList.add('ready');
  $$('[data-paint]').forEach((b) => b.addEventListener('click', () => {
    $$('[data-paint]').forEach((o) => o.setAttribute('aria-pressed', o === b));
    door.setPaint(PAINTS[b.dataset.paint]);
  }));
}).catch((err) => {
  console.warn('3D is unavailable, showing a photo instead', err);
  $('.stage-fallback').hidden = false;
  canvas.hidden = true;
  stage.classList.add('no-3d');
});

$$('[data-rocker] button').forEach((b) => {
  const dir = +b.dataset.dir;
  const on = (e) => { b.classList.add('down'); if (e.pointerId !== undefined) b.setPointerCapture(e.pointerId); door?.press(dir); };
  const off = () => { b.classList.remove('down'); door?.press(0); };
  b.addEventListener('pointerdown', on);
  ['pointerup', 'pointercancel', 'blur'].forEach((n) => b.addEventListener(n, off));
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  b.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); on(e); } });
  b.addEventListener('keyup', off);
});

const partButtons = $$('[data-part]').filter((b) => b.tagName === 'BUTTON');
partButtons.forEach((b) => b.addEventListener('click', () => {
  const on = b.getAttribute('aria-pressed') !== 'true';
  partButtons.forEach((o) => o.setAttribute('aria-pressed', on && o === b));
  Object.entries(tags).forEach(([k, t]) => t.classList.toggle('on', on && k === b.dataset.part));
  door?.highlight(on ? b.dataset.part : null);
}));

const verdict = $('#verdict');
const faultButtons = $$('[data-fault]');
faultButtons.forEach((b) => b.addEventListener('click', () => {
  const [name, cause, detail, work, price] = text.diag.list[b.dataset.fault];
  chosenFault = name;
  faultButtons.forEach((o) => o.setAttribute('aria-pressed', o === b));
  verdict.hidden = false;
  verdict.classList.remove('fixed');
  verdict.closest('.panel').classList.add('has-verdict');
  $('h3', verdict).textContent = cause;
  $('p', verdict).textContent = detail;
  $('.verdict-price span', verdict).textContent = work;
  $('.verdict-price b', verdict).textContent = `${text.diag.from} ${spaced(price)} ${text.diag.cur}`;
  $('#fix').hidden = false;
  partButtons.forEach((o) => o.setAttribute('aria-pressed', false));
  Object.values(tags).forEach((t) => t.classList.remove('on'));
  b.parentElement.scrollTo({ left: b.offsetLeft - b.parentElement.offsetLeft - 16, behavior: reduce ? 'auto' : 'smooth' });
  door?.setFault(b.dataset.fault);
}));
$('#fix').addEventListener('click', () => {
  door?.repair();
  verdict.classList.add('fixed');
  $('h3', verdict).textContent = text.diag.fixed;
  $('#fix').hidden = true;
  $('#fault-order').focus({ preventScroll: true });
});
$('#fault-order').addEventListener('click', () => { $('#f-msg').value = chosenFault; });

/* Price list */
const calc = $('#calc');
const sum = $('#sum');
const plural = (n) => text.prices.count[n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 1 : 2];
const picked = () => $$('input:checked', calc);
function total() {
  const list = picked();
  sum.hidden = !list.length;
  document.body.classList.toggle('has-sum', !!list.length);
  const s = list.reduce((a, i) => a + +i.value, 0);
  $('#sum-count').textContent = `${list.length} ${plural(list.length)}`;
  $('#sum-total').textContent = spaced(s);
  $('#sum-send').href = waLink(`${text.contact.wa}\n${text.contact.worksL}:\n${list.map((i) => `• ${i.dataset.name}`).join('\n')}`);
}
calc.addEventListener('change', total);
$('#sum-clear').addEventListener('click', () => { calc.reset(); total(); calc.querySelector('input').focus({ preventScroll: true }); });
total();

/* Before and after */
$$('.ba').forEach((ba) => {
  const r = $('input', ba);
  const set = () => ba.style.setProperty('--x', `${r.value}%`);
  r.addEventListener('input', set);
  set();
});

/* The parcel moves along the route as the section scrolls by */
const route = $('.route');
const steps = $$('li', route);
const moveParcel = () => {
  const r = route.getBoundingClientRect();
  if (r.bottom < -100 || r.top > innerHeight + 100) return;
  const p = Math.min(1, Math.max(0, (innerHeight * 0.82 - r.top) / (r.height + innerHeight * 0.3)));
  route.style.setProperty('--p', p);
  steps.forEach((s, i) => s.classList.toggle('done', p >= i / (steps.length - 1) - 0.02));
};
addEventListener('scroll', moveParcel, { passive: true });
addEventListener('resize', moveParcel);
moveParcel();

/* Lamps: they light up one after another once, then it is up to the visitor */
const lamps = $$('.lamp');
lamps.forEach((l) => l.addEventListener('click', () => l.setAttribute('aria-pressed', l.getAttribute('aria-pressed') !== 'true')));
const lampWatch = new IntersectionObserver(([e]) => {
  if (!e.isIntersecting) return;
  lampWatch.disconnect();
  lamps.forEach((l, i) => setTimeout(() => l.setAttribute('aria-pressed', true), reduce ? 0 : 350 + i * 420));
}, { threshold: 0.35 });
lampWatch.observe($('.shelf'));

/* Open now, by Kyiv time */
const kyiv = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', weekday: 'short', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
const get = (k) => kyiv.find((p) => p.type === k).value;
const isOpen = get('weekday') !== 'Sun' && +get('hour') >= 12 && +get('hour') < 20;
const status = $('#status');
status.textContent = isOpen ? status.dataset.open : status.dataset.closed;
status.classList.toggle('is-open', isOpen);

/* Booking: builds a WhatsApp message, nothing is stored or sent by the site */
$('#order').addEventListener('submit', (e) => {
  e.preventDefault();
  const car = $('#f-car').value.trim();
  const msg = $('#f-msg');
  const works = picked().map((i) => `• ${i.dataset.name}`);
  const bad = !msg.value.trim() && !works.length;
  $('#f-err').textContent = bad ? text.contact.need : '';
  msg.setAttribute('aria-invalid', bad);
  if (bad) { msg.focus(); return; }
  const lines = [text.contact.wa];
  if (car) lines.push(`${text.contact.carL}: ${car}`);
  if (msg.value.trim()) lines.push(`${text.contact.msgL}: ${msg.value.trim()}`);
  if (works.length) lines.push(`${text.contact.worksL}:`, ...works);
  window.open(waLink(lines.join('\n')), '_blank', 'noopener');
});
