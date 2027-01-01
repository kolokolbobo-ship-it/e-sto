import { T, PRICES, BRANDS, PHONE, PHONE_TEXT } from './content.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const num = (n) => (n < 10000 ? String(n) : String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0'));
const wa = (t) => `https://wa.me/${PHONE.slice(1)}?text=${encodeURIComponent(t)}`;
const ext = 'target="_blank" rel="noopener"';
const rows = (list) => `<dl class="rows">${list.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;

export function render(lang) {
  const t = T[lang];
  const img = (n) => `${t.base}img/${n}.webp`;
  const i = lang === 'uk' ? 1 : 2;
  const ld = {
    '@context': 'https://schema.org', '@type': 'AutoRepair', name: 'E-STO', url: 'https://e-sto.com.ua/', telephone: PHONE, description: t.desc,
    address: { '@type': 'PostalAddress', streetAddress: 'вул. Вінстона Черчилля, 42В', addressLocality: 'Київ', addressCountry: 'UA' },
    openingHours: 'Mo-Sa 12:00-20:00', priceRange: '₴₴',
  };
  const head = `<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.desc)}">
<meta property="og:title" content="${esc(t.title)}"><meta property="og:description" content="${esc(t.desc)}"><meta property="og:type" content="website">
<link rel="icon" href="${t.base}favicon.png">
<link rel="preload" href="${t.base}car.glb" as="fetch" crossorigin>
<script type="application/ld+json">${JSON.stringify(ld)}</script>`;

  const body = `
<a class="skip" href="#main">${t.skip}</a>
<header class="top">
  <a class="logo" href="#main" aria-label="E-STO"></a>
  <nav id="nav" aria-label="${t.menu}">${t.nav.map(([h, l]) => `<a href="${h}">${l}</a>`).join('')}</nav>
  <div class="top-end">
    <a class="lang" href="${t.other.href}" hreflang="${t.other.lang}" lang="${t.other.lang}" title="${t.other.title}">${t.other.label}</a>
    <a class="tel" href="tel:${PHONE}">${PHONE_TEXT}</a>
    <button class="burger" type="button" aria-expanded="false" aria-controls="nav" aria-label="${t.menu}"><i></i><i></i></button>
  </div>
</header>

<main id="main">
<div class="ride" id="ride" data-car="${t.base}car.glb">
  <div class="rail"><div class="view">
    <img class="still" src="${img('car')}" alt="">
    <canvas id="car" role="img" aria-label="${t.hero.canvas}"></canvas>
    <div class="marks" aria-hidden="true">${Object.entries(t.parts).map(([k, n]) => `<span data-mark="${k}">${n}</span>`).join('')}</div>
  </div></div>

  <section class="stop stop-hero" data-stop>
    <h1>${t.hero.h1.map((l) => `<span>${l}</span>`).join(' ')}</h1>
    <div class="spots">${Object.entries(t.hero.spots).map(([k, n]) => `<a data-spot="${k}" href="#${k === 'glass' ? 'glass' : k === 'wheel' ? 'wheel' : 'paint'}">${n}</a>`).join('')}</div>
    <div class="hero-foot"><p>${t.hero.p}</p><div class="acts"><a class="btn" href="#diagnose">${t.hero.cta}</a><a class="btn btn-line" href="#contact">${t.hero.alt}</a></div></div>
  </section>

  <section class="stop" data-stop id="glass"><div class="card card-top">
    <h2>${t.glass.h}</h2><p>${t.glass.p}</p>
    <div class="switch"><div class="rocker">
      <button type="button" data-dir="1" aria-label="${t.glass.up}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15l7-7 7 7"/></svg></button>
      <button type="button" data-dir="-1" aria-label="${t.glass.down}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg></button>
    </div><output id="level" data-closed="${t.glass.closed}" data-open="${t.glass.open}" data-partly="${t.glass.part}">${t.glass.closed}</output></div>
  </div></section>

  <section class="stop" data-stop id="diagnose"><div class="card">
    <h2>${t.diag.h}</h2><p class="intro">${t.diag.p}</p>
    <div class="faults">${Object.entries(t.diag.list).map(([k, [n]]) => `<button type="button" aria-pressed="false" data-fault="${k}">${n}</button>`).join('')}</div>
    <div class="verdict" id="verdict" aria-live="polite" hidden>
      <h3></h3><p class="why"></p><p class="cost"></p>
      <div class="acts"><button type="button" class="btn" id="fix">${t.diag.fix}</button><a class="btn btn-line" id="fault-order" href="#contact">${t.hero.alt}</a></div>
    </div>
    <p class="small">${t.diag.note}</p>
  </div></section>

  <section class="stop" data-stop id="paint"><div class="card">
    <h2>${t.paint.h}</h2><p>${t.paint.p}</p>
    <div class="paints" role="group" aria-label="${t.paint.group}">${Object.entries(t.paint.colors).map(([k, n], x) => `<button type="button" aria-pressed="${!x}" data-paint="${k}" aria-label="${n}" title="${n}"></button>`).join('')}</div>
    ${rows(t.paint.rows)}
  </div></section>

  <section class="stop" data-stop id="wheel"><div class="card">
    <h2>${t.wheel.h}</h2><p>${t.wheel.p}</p>${rows(t.wheel.rows)}
  </div></section>
</div>

<section class="crash" id="crash">
  <div class="ba" id="ba" style="--x:50%">
    <img data-after src="${img('x5-after')}" alt="BMW X5, ${t.crash.after.toLowerCase()}" width="900" height="1200">
    <img data-before class="ba-before" src="${img('x5-before')}" alt="BMW X5, ${t.crash.before.toLowerCase()}" width="900" height="1200">
    <span class="ba-l">${t.crash.before}</span><span class="ba-r">${t.crash.after}</span>
    <input type="range" min="0" max="100" value="50" aria-label="${t.crash.slider}"><i aria-hidden="true"></i>
  </div>
  <div class="crash-text">
    <h2>${t.crash.h}</h2><p>${t.crash.p}</p>
    <div class="cars">${t.crash.cars.map(([k, n, d], x) => `<button type="button" aria-pressed="${!x}" data-car="${k}" data-before="${img(k + '-before')}" data-after="${img(k + '-after')}"><img src="${img(k + '-after')}" alt="" loading="lazy"><span><b>${n}</b>${d}</span></button>`).join('')}</div>
    <div class="acts"><a class="btn" href="${wa(t.contact.photo)}" ${ext}>${t.crash.cta}</a></div>
    <p class="small">${t.crash.us}</p>
  </div>
</section>

<section class="does"><div class="wrap"><dl>${t.crash.list.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div></section>

<section class="parcel" id="parcel"><div class="wrap">
  <div class="parcel-top"><div><h2>${t.parcel.h}</h2><p class="lead">${t.parcel.p}</p><a class="btn" href="${wa(t.contact.post)}" ${ext}>${t.parcel.cta}</a></div><img src="${img('regulator')}" alt="" loading="lazy" width="893" height="892"></div>
  <ol>${t.parcel.steps.map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join('')}</ol>
</div></section>

<section class="prices" id="prices">
  <div class="wrap">
    <div class="head"><h2>${t.prices.h}</h2><p class="lead">${t.prices.p}</p></div>
    <form id="calc">${PRICES.map((g) => `
      <fieldset><legend>${t.prices.groups[g.id]}</legend><div>${g.items.map((p) => `<label><input type="checkbox" name="${p[0]}" value="${p[3]}" data-name="${esc(p[i])}"><span>${p[i]}</span><b>${t.prices.from} ${num(p[3])} ${t.prices.cur}</b></label>`).join('')}</div></fieldset>`).join('')}
    </form>
  </div>
  <div class="sum" id="sum" aria-live="polite" hidden>
    <p><b>${t.prices.total} <span id="sum-total"></span> ${t.prices.cur}</b><span id="sum-count"></span></p>
    <button type="button" id="sum-clear">${t.prices.clear}</button>
    <a class="btn" id="sum-send" href="${wa(t.contact.wa)}" ${ext}>${t.prices.send}</a>
  </div>
</section>

<section class="lamps" id="lamps">
  <div class="lamps-text"><h2>${t.lamps.h}</h2><p class="lead">${t.lamps.p}</p><a class="btn" href="${wa(t.contact.lamp)}" ${ext}>${t.lamps.cta}</a></div>
  ${t.lamps.items.slice(0, 3).map(([k, n]) => `<button type="button" class="lamp ${k}" aria-pressed="false"><img src="${img(k)}" alt="" loading="lazy"><span>${n}</span></button>`).join('')}
  <figure class="clock"><img src="${img('clock')}" alt="" loading="lazy" width="576" height="620"><figcaption>${t.lamps.clock[0]}</figcaption></figure>
</section>

<section class="trust"><div class="wrap">
  <h2>${t.trust.h}</h2>
  <div class="quotes">${t.trust.reviews.map(([q, n, c]) => `<figure><blockquote>${q}</blockquote><figcaption>${n}, ${c}</figcaption></figure>`).join('')}</div>
  <h3>${t.trust.brands}</h3>
  <ul class="brands">${BRANDS.map((b) => `<li><img src="${t.base}brands/${b}.svg" alt="${b === 'rolls' ? 'Rolls-Royce' : b.replace('-', ' ')}" loading="lazy"></li>`).join('')}</ul>
</div></section>

<section class="more"><div class="wrap">
  <div><h2>${t.faq.h}</h2>${t.faq.list.map(([q, a]) => `<details name="faq"><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
  <div><h2>${t.read.h}</h2><ul>${t.read.list.map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul>
    <a class="kit" href="${t.read.kit[5]}"><img src="${img('kit')}" alt="" loading="lazy" width="300" height="300"><span><b>${t.read.kit[0]}</b><small>${t.read.kit[1]}</small><strong>${t.read.kit[2]} <s aria-label="${t.read.kit[6]}">${t.read.kit[3]}</s></strong></span></a>
  </div>
</div></section>

<section class="contact" id="contact"><div class="wrap">
  <form id="order" novalidate>
    <h2>${t.contact.h}</h2><p>${t.contact.p}</p>
    <label for="f-car">${t.contact.car}</label><input id="f-car" name="car" autocomplete="off" placeholder="${t.contact.carPh}">
    <label for="f-msg">${t.contact.msg}</label><textarea id="f-msg" name="msg" rows="3" placeholder="${t.contact.msgPh}" aria-describedby="f-err"></textarea>
    <p class="err" id="f-err" role="alert"></p>
    <button class="btn" type="submit">${t.contact.send}</button>
  </form>
  <div class="where">
    <a class="big-tel" href="tel:${PHONE}">${PHONE_TEXT}</a>
    <p><b id="status" data-open="${t.contact.open}" data-closed="${t.contact.closed}"></b><br>${t.contact.hours}</p>
    <p>${t.contact.addr}<br><a href="https://www.google.com/maps/dir/?api=1&amp;destination=50.4574835,30.6413565" ${ext}>${t.contact.route}</a></p>
    <p class="social"><a href="https://t.me/Anubis_u" ${ext}>Telegram</a><a href="https://wa.me/${PHONE.slice(1)}" ${ext}>WhatsApp</a><a href="https://www.instagram.com/1igorero1" ${ext}>Instagram</a><a href="https://www.tiktok.com/@_igorero_" ${ext}>TikTok</a></p>
    <figure><img src="${img('gate')}" alt="${t.contact.gate}" loading="lazy" width="1280" height="576"><figcaption>${t.contact.gateCap}</figcaption></figure>
  </div>
</div></section>
</main>

<footer><div class="wrap"><p>${t.foot}</p><p>${t.credit} <a href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept">Car Concept</a>, DGG, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, ${lang === 'uk' ? 'адаптовано' : 'адаптировано'}</p><p><a href="https://e-sto.com.ua/privacy-policy">${t.privacy}</a></p></div></footer>
<div class="dock"><a class="btn" href="tel:${PHONE}">${t.call}</a><a class="btn btn-line" href="${wa(t.contact.wa)}" ${ext}>WhatsApp</a></div>
<script type="application/json" id="i18n">${JSON.stringify({ diag: t.diag, contact: t.contact, prices: { count: t.prices.count } }).replace(/</g, '\\u003c')}</script>`;
  const nb = (s) => s.replace(/(\d) (грн|років|лет)/g, '$1\u00a0$2');
  return { head, body: nb(body) };
}
