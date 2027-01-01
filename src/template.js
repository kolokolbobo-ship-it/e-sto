import { T, PRICES, BRANDS, PHONE, PHONE_TEXT } from './content.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const num = (n) => (n < 10000 ? String(n) : String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0'));
const wa = (t) => `https://wa.me/${PHONE.slice(1)}?text=${encodeURIComponent(t)}`;
const ext = 'target="_blank" rel="noopener"';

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
<script type="application/ld+json">${JSON.stringify(ld)}</script>`;

  const body = `
<a class="skip" href="#main">${t.skip}</a>
<header class="top" id="top">
  <a class="logo" href="#main" aria-label="E-STO"><span></span></a>
  <nav class="nav" id="nav" aria-label="${t.menu}">${t.nav.map(([h, l]) => `<a href="${h}">${l}</a>`).join('')}</nav>
  <div class="top-end">
    <a class="lang" href="${t.other.href}" hreflang="${t.other.lang}" lang="${t.other.lang}" title="${t.other.title}">${t.other.label}</a>
    <a class="tel" href="tel:${PHONE}">${PHONE_TEXT}</a>
    <button class="burger" type="button" aria-expanded="false" aria-controls="nav" aria-label="${t.menu}"><i></i><i></i></button>
  </div>
</header>

<main id="main">
<div class="stage" id="door">
  <div class="stage-view">
    <canvas id="door3d" role="img" aria-label="${t.hero.canvas}"></canvas>
    <img class="stage-fallback" src="${img('panel')}" alt="" hidden>
    <div class="tags" aria-hidden="true">${Object.entries(t.parts.list).map(([k, [n]]) => `<span data-tag="${k}"><b>${n}</b></span>`).join('')}</div>
  </div>

  <section class="chap chap-hero" data-chap="0">
    <div class="panel">
      <h1>${t.hero.h1.map((l) => `<span>${l}</span>`).join(' ')}</h1>
      <p class="lead">${t.hero.p}</p>
      <div class="rocker-row">
        <div class="rocker" data-rocker>
          <button type="button" data-dir="1" aria-label="${t.hero.up}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16l8-8 8 8"/></svg></button>
          <button type="button" data-dir="-1" aria-label="${t.hero.down}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8l8 8 8-8"/></svg></button>
        </div>
        <p class="rocker-text"><output id="glass" data-closed="${t.hero.closed}" data-open="${t.hero.open}" data-part="${t.hero.part}">${t.hero.closed}</output><small>${t.hero.hint}</small></p>
      </div>
      <a class="btn" href="#diagnose">${t.hero.cta}</a>
    </div>
  </section>

  <section class="chap" data-chap="1">
    <div class="panel">
      <h2>${t.parts.h}</h2>
      <p>${t.parts.p}</p>
      <div class="parts">${Object.entries(t.parts.list).map(([k, [n, d]]) => `<button type="button" aria-pressed="false" data-part="${k}"><b>${n}</b><span>${d}</span></button>`).join('')}</div>
    </div>
  </section>

  <section class="chap" data-chap="2" id="diagnose">
    <div class="panel">
      <h2>${t.diag.h}</h2>
      <p>${t.diag.p}</p>
      <div class="faults">${Object.entries(t.diag.list).map(([k, [n]]) => `<button type="button" aria-pressed="false" data-fault="${k}">${n}</button>`).join('')}</div>
      <div class="verdict" id="verdict" aria-live="polite" hidden>
        <h3></h3><p></p>
        <p class="verdict-price"><span></span> <b></b></p>
        <div class="row"><button type="button" class="btn" id="fix">${t.diag.fix}</button><a class="link" id="fault-order" href="#contact">${t.diag.order}</a></div>
      </div>
      <p class="note">${t.diag.note}</p>
    </div>
  </section>

  <section class="chap" data-chap="3">
    <div class="panel">
      <h2>${t.paint.h}</h2>
      <p>${t.paint.p}</p>
      <div class="paints" role="group" aria-label="${t.paint.group}">${Object.entries(t.paint.colors).map(([k, n], x) => `<button type="button" aria-pressed="${!x}" data-paint="${k}" class="p-${k}"><i></i>${n}</button>`).join('')}</div>
      <p><b>${t.paint.price}.</b> <a class="link" href="#prices">${t.paint.link}</a></p>
    </div>
  </section>
</div>

<section class="prices" id="prices">
  <div class="wrap">
    <div class="head"><h2>${t.prices.h}</h2><p>${t.prices.p}</p></div>
    <form class="price-grid" id="calc">${PRICES.map((g) => `
      <fieldset class="pg pg-${g.id}">
        <legend>${t.prices.groups[g.id]}</legend>
        <img src="${img(g.img)}" alt="" loading="lazy">
        ${g.items.map((p) => `<label><input type="checkbox" name="${p[0]}" value="${p[3]}" data-name="${esc(p[i])}"><span>${p[i]}</span><b>${t.prices.from} ${num(p[3])} ${t.prices.cur}</b></label>`).join('')}
      </fieldset>`).join('')}
    </form>
  </div>
  <div class="sum" id="sum" aria-live="polite" hidden>
    <p><span id="sum-count"></span><b>${t.prices.total} <span id="sum-total"></span> ${t.prices.cur}</b></p>
    <button type="button" class="link" id="sum-clear">${t.prices.clear}</button>
    <a class="btn" id="sum-send" href="${wa(t.contact.wa)}" ${ext}>${t.prices.send}</a>
  </div>
</section>

<section class="crash" id="crash">
  <div class="wrap">
    <div class="head"><h2>${t.crash.h}</h2><p>${t.crash.p}</p></div>
    <div class="cars">${t.crash.cars.map(([k, n, d]) => `
      <figure>
        <div class="ba" style="--x:50%">
          <img src="${img(k + '-after')}" alt="${n}, ${t.crash.after.toLowerCase()}" loading="lazy" width="900" height="1200">
          <img class="ba-before" src="${img(k + '-before')}" alt="${n}, ${t.crash.before.toLowerCase()}" loading="lazy" width="900" height="1200">
          <span class="ba-l">${t.crash.before}</span><span class="ba-r">${t.crash.after}</span>
          <input type="range" min="0" max="100" value="50" aria-label="${t.crash.slider}: ${n}"><i aria-hidden="true"></i>
        </div>
        <figcaption><b>${n}</b> ${d}</figcaption>
      </figure>`).join('')}
    </div>
    <dl class="crash-list">${t.crash.list.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
    <p class="crash-end"><span>${t.crash.us}</span><a class="btn" href="${wa(t.contact.photo)}" ${ext}>${t.crash.cta}</a></p>
  </div>
</section>

<section class="parcel" id="parcel">
  <div class="wrap">
    <div class="head"><h2>${t.parcel.h}</h2><p>${t.parcel.p}</p></div>
    <ol class="route">${t.parcel.steps.map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join('')}</ol>
    <a class="btn btn-dark" href="${wa(t.contact.post)}" ${ext}>${t.parcel.cta}</a>
  </div>
</section>

<section class="lamps" id="lamps">
  <div class="wrap">
    <div class="head"><h2>${t.lamps.h}</h2><p>${t.lamps.p}</p></div>
    <div class="shelf">${t.lamps.items.map(([k, n]) => `
      <button type="button" class="lamp ${k}" aria-pressed="false"><img src="${img(k)}" alt="" loading="lazy"><span>${n}</span></button>`).join('')}
    </div>
    <div class="clock"><img src="${img('clock')}" alt="${t.lamps.clock[0]}" loading="lazy" width="576" height="620"><div><h3>${t.lamps.clock[0]}</h3><p>${t.lamps.clock[1]}</p><a class="btn" href="${wa(t.contact.lamp)}" ${ext}>${t.lamps.cta}</a></div></div>
  </div>
</section>

<section class="trust">
  <div class="wrap">
    <h2>${t.trust.h}</h2>
    <div class="reviews">${t.trust.reviews.map(([q, n, c]) => `<figure><blockquote>${q}</blockquote><figcaption>${n}, ${c}</figcaption></figure>`).join('')}</div>
    <p class="brands-h">${t.trust.brands}</p>
    <ul class="brands">${BRANDS.map((b) => `<li><img src="${t.base}brands/${b}.svg" alt="${b === 'rolls' ? 'Rolls-Royce' : b.replace('-', ' ')}" loading="lazy"></li>`).join('')}</ul>
  </div>
</section>

<section class="more">
  <div class="wrap more-grid">
    <div><h2>${t.faq.h}</h2>${t.faq.list.map(([q, a]) => `<details name="faq"><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
    <div><h2>${t.read.h}</h2><p>${t.read.p}</p>
      <ul class="articles">${t.read.list.map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul>
      <a class="kit" href="${t.read.kit[5]}"><img src="${img('kit')}" alt="" loading="lazy" width="300" height="300"><span><b>${t.read.kit[0]}</b><small>${t.read.kit[1]}</small><span class="kit-price">${t.read.kit[2]} <s aria-label="${t.read.kit[6]}">${t.read.kit[3]}</s></span><u>${t.read.kit[4]}</u></span></a>
    </div>
  </div>
</section>

<section class="contact" id="contact">
  <div class="wrap contact-grid">
    <form id="order" novalidate>
      <h2>${t.contact.h}</h2><p>${t.contact.p}</p>
      <label for="f-car">${t.contact.car}</label><input id="f-car" name="car" autocomplete="off" placeholder="${t.contact.carPh}">
      <label for="f-msg">${t.contact.msg}</label><textarea id="f-msg" name="msg" rows="4" placeholder="${t.contact.msgPh}" aria-describedby="f-err"></textarea>
      <p class="err" id="f-err" role="alert"></p>
      <button class="btn" type="submit">${t.contact.send}</button>
    </form>
    <div class="where">
      <a class="big-tel" href="tel:${PHONE}">${PHONE_TEXT}</a>
      <p class="status" id="status" data-open="${t.contact.open}" data-closed="${t.contact.closed}"></p>
      <p>${t.contact.hours}</p>
      <p>${t.contact.addr}<br><a class="link" href="https://www.google.com/maps/dir/?api=1&amp;destination=50.4574835,30.6413565" ${ext}>${t.contact.route}</a></p>
      <p>${t.contact.or} <a class="link" href="https://t.me/Anubis_u" ${ext}>Telegram</a>, <a class="link" href="https://wa.me/${PHONE.slice(1)}" ${ext}>WhatsApp</a>, <a class="link" href="https://www.instagram.com/1igorero1" ${ext}>Instagram</a>, <a class="link" href="https://www.tiktok.com/@_igorero_" ${ext}>TikTok</a></p>
      <figure><img src="${img('gate')}" alt="${t.contact.gate}" loading="lazy" width="1280" height="576"><figcaption>${t.contact.gateCap}</figcaption></figure>
    </div>
  </div>
</section>
</main>

<footer class="foot"><div class="wrap"><span class="logo"><span></span></span><p>${t.foot}<br>${t.credit}</p><p><a href="https://e-sto.com.ua/privacy-policy">${t.privacy}</a></p></div></footer>
<div class="dock"><a class="btn" href="tel:${PHONE}">${t.call}</a><a class="btn btn-dark" href="${wa(t.contact.wa)}" ${ext}>WhatsApp</a></div>
<script type="application/json" id="i18n">${JSON.stringify({ diag: t.diag, contact: t.contact, prices: { count: t.prices.count } }).replace(/</g, '\\u003c')}</script>`;
  return { head, body };
}
