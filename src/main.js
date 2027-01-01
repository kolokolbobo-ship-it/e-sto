import '@fontsource-variable/geologica/wght.css';
import './style.css';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const text = JSON.parse($('#i18n').textContent);
const PHONE = '380935758812';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const spaced = (n) => (n < 10000 ? String(n) : String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0'));
const waLink = (t) => `https://wa.me/${PHONE}?text=${encodeURIComponent(t)}`;

/* Menu */
const burger = $('.burger');
const toggleMenu = (on) => { burger.setAttribute('aria-expanded', on); document.body.classList.toggle('menu-open', on); };
burger.addEventListener('click', () => toggleMenu(burger.getAttribute('aria-expanded') !== 'true'));
$('#nav').addEventListener('click', (e) => e.target.closest('a') && toggleMenu(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { toggleMenu(false); burger.focus(); } });

/* Paint: the page takes the colour of the car. [car, page, text] */
const WORLDS = {
  yellow: ['#f5b400', '#f6b800', '#14110a'], blue: ['#0048d6', '#2b57e8', '#ffffff'], red: ['#b90f12', '#d3201f', '#ffffff'],
  grey: ['#6a7076', '#a4abb0', '#0e1012'], white: ['#f4f4f2', '#dfe1e0', '#0e1012'], black: ['#0b0c0e', '#26282c', '#ffffff'],
};
const root = document.documentElement;
const saved = (() => { try { return localStorage.getItem('paint'); } catch { return null; } })();
let colour = WORLDS[saved] ? saved : 'yellow';
let car = null;
const paints = $$('[data-paint]');
function repaint(name) {
  colour = name;
  const [body, page, ink] = WORLDS[name];
  root.style.setProperty('--world', page);
  root.style.setProperty('--on', ink);
  $('meta[name=theme-color]').content = page;
  paints.forEach((b) => b.setAttribute('aria-pressed', b.dataset.paint === name));
  car?.setPaint(body);
}
paints.forEach((b) => {
  b.style.setProperty('--c', WORLDS[b.dataset.paint][0]);
  b.addEventListener('click', () => { repaint(b.dataset.paint); try { localStorage.setItem('paint', b.dataset.paint); } catch { /* private mode */ } });
});
repaint(colour);

const marks = Object.fromEntries($$('[data-mark]').map((m) => [m.dataset.mark, m]));

/* A page has only the blocks it needs, so each one starts only where it exists */
/* The ride round the car */
if ($('#ride')) {
  const ride = $('#ride');
  const canvas = $('#car');
  const stops = $$('[data-stop]');
  const level = $('#level');
  const spots = Object.fromEntries($$('[data-spot]').map((m) => [m.dataset.spot, m]));
  let progress = 0;
  let shown = '';

  function track() {
    const mid = innerHeight / 2;
    const at = stops.map((c) => { const r = c.getBoundingClientRect(); return r.top + r.height / 2; });
    let p = 0;
    for (let i = 0; i < at.length - 1; i++) {
      if (mid >= at[i + 1]) p = i + 1;
      else if (mid > at[i]) { p = i + (mid - at[i]) / (at[i + 1] - at[i]); break; }
      else break;
    }
    progress = p;
    car?.setProgress(p);
    const near = Math.round(p);
    const shot = Math.abs(p - near) < 0.15 ? text.shots[near] : '';
    ride.classList.toggle('at-hero', shot === 'hero');
    ride.classList.toggle('at-door', shot === 'door');
    document.body.classList.toggle('in-ride', p > 0.3 && ride.getBoundingClientRect().bottom > innerHeight * 0.6);
  }
  addEventListener('scroll', track, { passive: true });
  addEventListener('resize', track);
  track();

  const onGlass = (open) => {
    if (!level) return;
    const n = Math.round(open * 100);
    const s = n < 1 ? level.dataset.closed : n > 99 ? level.dataset.open : `${level.dataset.partly} ${n}%`;
    if (s !== shown) level.textContent = shown = s;
  };
  const put = (el, [x, y]) => { el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };
  const onSpots = (o) => { for (const k in o) { const el = marks[k] || spots[k]; if (el) put(el, o[k]); } };

  import('./car.js').then(({ createCar }) => createCar(canvas, { url: ride.dataset.car, shots: text.shots, paint: WORLDS[colour][0], onGlass, onSpots })).then((c) => {
    car = c;
    car.setPaint(WORLDS[colour][0]);
    car.setProgress(progress);
    new IntersectionObserver(([e]) => (e.isIntersecting ? car.start() : car.stop())).observe($('.view'));
    ride.classList.add('ready');
  }).catch((err) => { console.warn('3D is unavailable, a still is shown instead', err); ride.classList.add('no-3d'); });

  $$('.rocker button').forEach((b) => {
    const dir = +b.dataset.dir;
    const on = (e) => { b.classList.add('down'); if (e.pointerId !== undefined) b.setPointerCapture(e.pointerId); car?.press(dir); };
    const off = () => { b.classList.remove('down'); car?.press(0); };
    b.addEventListener('pointerdown', on);
    ['pointerup', 'pointercancel', 'blur'].forEach((n) => b.addEventListener(n, off));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    b.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); on(e); } });
    b.addEventListener('keyup', off);
  });
}

/* What the glass does, and why */
if ($('#verdict')) {
  const BROKEN = { dead: 'motor', hum: 'cable', jerk: 'rollers', tilt: 'carriage', drop: 'carriage' };
  let fault = '';
  const verdict = $('#verdict');
  const faults = $$('[data-fault]');
  faults.forEach((b) => b.addEventListener('click', () => {
    const key = b.dataset.fault;
    const [name, cause, detail, work, price] = text.diag.list[key];
    fault = name;
    faults.forEach((o) => o.setAttribute('aria-pressed', o === b));
    verdict.hidden = false;
    verdict.closest('.card').classList.add('told');
    $('h3', verdict).textContent = cause;
    $('.why', verdict).textContent = detail;
    $('.cost', verdict).textContent = `${work} ${text.diag.from} ${spaced(price)} ${text.diag.cur}`;
    $('#fix').hidden = false;
    for (const k in marks) marks[k].classList.toggle('on', k === BROKEN[key]);
    b.parentElement.scrollTo({ left: b.offsetLeft - b.parentElement.offsetLeft - 16, behavior: reduce ? 'auto' : 'smooth' });
    car?.setFault(key);
  }));
  $('#fix').addEventListener('click', () => {
    car?.repair();
    for (const k in marks) marks[k].classList.remove('on');
    $('h3', verdict).textContent = text.diag.fixed;
    $('.why', verdict).textContent = '';
    $('#fix').hidden = true;
    $('#fault-order').focus({ preventScroll: true });
  });
  $('#fault-order').addEventListener('click', () => { $('#f-msg').value = fault; });
}

/* Price list */
const calc = $('#calc');
const picked = () => (calc ? $$('input:checked', calc) : []);
if (calc) {
  const sum = $('#sum');
  const plural = (n) => text.prices.count[n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 1 : 2];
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
}

/* Before and after */
if ($('#ba')) {
  const ba = $('#ba');
  const range = $('input', ba);
  const split = () => ba.style.setProperty('--x', `${range.value}%`);
  range.addEventListener('input', split);
  split();
  const cars = $$('.cars button');
  cars.forEach((b) => b.addEventListener('click', async () => {
    cars.forEach((o) => o.setAttribute('aria-pressed', o === b));
    const pair = [['before', b.dataset.before], ['after', b.dataset.after]];
    await Promise.all(pair.map(([, src]) => { const i = new Image(); i.src = src; return i.decode().catch(() => {}); }));
    if (b.getAttribute('aria-pressed') !== 'true') return;
    const name = $('b', b).textContent;
    pair.forEach(([k, src]) => { const i = $(`[data-${k}]`, ba); i.src = src; i.alt = `${name}, ${$(k === 'before' ? '.ba-l' : '.ba-r', ba).textContent.toLowerCase()}`; });
    range.value = 50;
    split();
  }));
}

/* Lamps: they light up one after another once, then it is up to the visitor */
if ($('.lamps')) {
  const lamps = $$('.lamp');
  lamps.forEach((l) => l.addEventListener('click', () => l.setAttribute('aria-pressed', l.getAttribute('aria-pressed') !== 'true')));
  const lampWatch = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    lampWatch.disconnect();
    lamps.forEach((l, i) => setTimeout(() => l.setAttribute('aria-pressed', true), reduce ? 0 : 350 + i * 420));
  }, { threshold: 0.3 });
  lampWatch.observe($('.lamps'));
}

/* Open now, by Kyiv time */
if ($('#status')) {
  const kyiv = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', weekday: 'short', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const get = (k) => kyiv.find((p) => p.type === k).value;
  const isOpen = get('weekday') !== 'Sun' && +get('hour') >= 12 && +get('hour') < 20;
  const status = $('#status');
  status.textContent = isOpen ? status.dataset.open : status.dataset.closed;
}

/* Booking: builds a WhatsApp message, nothing is stored or sent by the site */
$('#order')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const car = $('#f-car')?.value.trim();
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
