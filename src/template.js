import { readFileSync } from 'node:fs';
import { T, PRICES, BRANDS, PHONE, PHONE_TEXT, KIT, num, price, item } from './content.js';
import { PAGES, NAV, SERVICES, ARTICLES, ORIGIN, langs } from './pages.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const wa = (t) => `https://wa.me/${PHONE.slice(1)}?text=${encodeURIComponent(t)}`;
const ext = 'target="_blank" rel="noopener"';
const byId = (id) => PAGES.find((p) => p.id === id);
// Address of a page inside the site: "", "ru/", "farbuvannya-avto/", "ru/pokraska-avto/"
export const path = (page, lang) => (lang === 'ru' ? 'ru/' : '') + (page.slug[lang] ? `${page.slug[lang]}/` : '');

export function render(page, lang, root) {
  const t = T[lang];
  const c = page[lang];
  const here = path(page, lang);
  const base = root || '../'.repeat(here.split('/').length - 1) || './';
  const img = (n) => `${base}img/${n}.webp`;
  const at = (p, l) => encodeURI(path(p, langs(p).includes(l) ? l : 'uk'));
  const to = (id) => `${base}${at(byId(id), lang)}`;
  const P = (id) => byId(id)[lang];
  const i = lang === 'uk' ? 1 : 2;
  const rows = (ids) => `<dl class="rows">${ids.map((id) => `<div><dt>${item(id)[i]}</dt><dd>${t.ui.from} ${price(id)}</dd></div>`).join('')}</dl>`;
  const hello = c.order ? `${c.order}: ${c.wa}.` : c.wa && c.wa !== P('prices').wa ? `${t.contact.wa}\n${t.ui.topic}: ${c.wa}` : t.contact.wa;
  const form = { ...t.contact, ...(['window', 'mail', 'article', 'articles'].some((x) => x === page.id || x === page.kind) ? {} : { msgPh: t.ui.ph }), ...c.form };
  const has3d = !!page.shots;

  /* Head: every page names itself, its other language and its place in the site */
  const url = ORIGIN + encodeURI(here);
  const shop = {
    '@type': 'AutoRepair', '@id': `${ORIGIN}#shop`, name: 'E-STO', url: ORIGIN, telephone: PHONE, image: `${ORIGIN}img/gate.webp`,
    address: { '@type': 'PostalAddress', streetAddress: 'вул. Вінстона Черчилля, 42В', addressLocality: 'Київ', addressCountry: 'UA' },
    geo: { '@type': 'GeoCoordinates', latitude: 50.4574835, longitude: 30.6413565 },
    openingHours: 'Mo-Sa 12:00-20:00', priceRange: '₴₴', sameAs: ['https://www.instagram.com/1igorero1', 'https://www.tiktok.com/@_igorero_', 'https://t.me/Anubis_u'],
  };
  const graph = [shop];
  if (page.from) graph.push({ '@type': 'Service', name: c.h1, description: c.desc, url, provider: { '@id': shop['@id'] }, areaServed: page.id === 'mail' ? 'UA' : lang === 'uk' ? 'Київ' : 'Киев', offers: { '@type': 'Offer', priceSpecification: { '@type': 'PriceSpecification', minPrice: item(page.from)[3], priceCurrency: 'UAH' } } });
  if (page.date) graph.push({ '@type': 'Article', headline: c.h1, description: c.desc, url, inLanguage: lang, datePublished: page.date, image: `${ORIGIN}img/regulator.webp`, author: { '@id': shop['@id'] }, publisher: { '@id': shop['@id'] } });
  if (page.id === 'kit') graph.push({ '@type': 'Product', name: c.h1, description: c.desc, image: [`${ORIGIN}img/kit-1.webp`, `${ORIGIN}img/kit-2.webp`], sku: 'T5-DOOR-001', offers: { '@type': 'Offer', url, price: KIT.now, priceCurrency: 'UAH', availability: 'https://schema.org/InStock', seller: { '@id': shop['@id'] } } });
  if (page.id !== 'home') graph.push({ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'E-STO', item: ORIGIN + path(byId('home'), lang) }, { '@type': 'ListItem', position: 2, name: c.name, item: url }] });
  const head = `<title>${esc(c.title)}</title>
<meta name="description" content="${esc(c.desc)}">
${root ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">
${langs(page).length < 2 ? '' : [['uk', 'uk'], ['ru', 'ru'], ['x-default', 'uk']].map(([k, l]) => `<link rel="alternate" hreflang="${k}" href="${ORIGIN}${at(page, l)}">`).join('\n')}`}
<meta property="og:title" content="${esc(c.title)}"><meta property="og:description" content="${esc(c.desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${url}"><meta property="og:image" content="${ORIGIN}img/share.jpg"><meta property="og:locale" content="${lang === 'uk' ? 'uk_UA' : 'ru_UA'}">
<link rel="icon" href="${base}favicon.png">${has3d ? `
<link rel="preload" href="${base}car.glb" as="fetch" crossorigin>` : ''}
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;

  /* Pieces */
  const rocker = () => `<div class="switch"><div class="rocker">
      <button type="button" data-dir="1" aria-label="${t.glass.up}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15l7-7 7 7"/></svg></button>
      <button type="button" data-dir="-1" aria-label="${t.glass.down}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg></button>
    </div><output id="level" data-closed="${t.glass.closed}" data-open="${t.glass.open}" data-partly="${t.glass.part}">${t.glass.closed}</output></div>`;
  const swatches = () => `<div class="paints" role="group" aria-label="${t.paint.group}">${Object.entries(t.paint.colors).map(([k, n], x) => `<button type="button" aria-pressed="${!x}" data-paint="${k}" aria-label="${n}" title="${n}"></button>`).join('')}</div>`;
  const stop = (shot, inner, { id = '', cls = '', card = '' } = {}) => `
  <section class="stop ${cls}" data-stop data-shot="${shot}"${id && ` id="${id}"`}><div class="card ${card}">${inner}</div></section>`;
  const diagnose = () => `
  <section class="stop" data-stop data-shot="door" id="diagnose"><div class="card">
    <h2>${t.diag.h}</h2><p class="intro">${t.diag.p}</p>
    <div class="faults">${Object.entries(t.diag.list).map(([k, [n]]) => `<button type="button" aria-pressed="false" data-fault="${k}">${n}</button>`).join('')}</div>
    <div class="verdict" id="verdict" aria-live="polite" hidden>
      <h3></h3><p class="why"></p><p class="cost"></p>
      <div class="acts"><button type="button" class="btn" id="fix">${t.diag.fix}</button><a class="btn btn-line" id="fault-order" href="#contact">${t.ui.book}</a></div>
    </div>
    <p class="small">${t.diag.note}</p>
  </div></section>`;
  const ride = (stops, cls = '') => `
<div class="ride ${cls}" id="ride" data-car="${base}car.glb">
  <div class="rail"><div class="view">
    <img class="still" src="${img('car')}" alt="">
    <canvas id="car" role="img" aria-label="${t.hero.canvas}"></canvas>
    <div class="marks" aria-hidden="true">${Object.entries(t.parts).map(([k, n]) => `<span data-mark="${k}">${n}</span>`).join('')}</div>
  </div></div>${stops}
</div>`;
  const compare = (list) => `  <div class="ba" id="ba" style="--x:50%">
    <img data-after src="${img(list[0][0] + '-after')}" alt="${list[0][1]}, ${t.crash.after.toLowerCase()}" width="900" height="1200">
    <img data-before class="ba-before" src="${img(list[0][0] + '-before')}" alt="${list[0][1]}, ${t.crash.before.toLowerCase()}" width="900" height="1200">
    <span class="ba-l">${t.crash.before}</span><span class="ba-r">${t.crash.after}</span>
    <input type="range" min="0" max="100" value="50" aria-label="${t.crash.slider}"><i aria-hidden="true"></i>
  </div>`;
  const cars = () => `<div class="cars">${t.crash.cars.map(([k, n, d], x) => `<button type="button" aria-pressed="${!x}" data-car="${k}" data-before="${img(k + '-before')}" data-after="${img(k + '-after')}"><img src="${img(k + '-after')}" alt="" loading="lazy"><span><b>${n}</b>${d}</span></button>`).join('')}</div>`;
  const does = () => `<section class="does"><div class="wrap"><h2>${c.h}</h2><p class="lead">${c.text}</p><dl>${t.crash.list.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div></section>`;
  const facts = () => `
<section class="facts"><div class="wrap">
  <div><h2>${c.h}</h2><p class="lead">${c.text}</p></div>
  <dl>${c.list.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
</div></section>`;
  const calc = (groups, tag) => `<section class="prices" id="prices">
  <div class="wrap">
    <div class="head">${tag === 'h1' ? `<h1>${c.h1}</h1>` : `<h2>${t.ui.priceH}</h2>`}<p class="lead">${t.prices.p}</p></div>
    <form id="calc">${PRICES.filter((g) => groups.includes(g.id)).map((g) => `
      <fieldset><legend>${tag === 'h1' ? `<a href="${to(g.id)}">${t.prices.groups[g.id]}</a>` : t.prices.groups[g.id]}</legend><div>${g.items.map((p) => `<label><input type="checkbox" name="${p[0]}" value="${p[3]}" data-name="${esc(p[i])}"><span>${p[i]}</span><b>${t.prices.from} ${num(p[3])} ${t.prices.cur}</b></label>`).join('')}</div></fieldset>`).join('')}
    </form>${tag === 'h1' ? '' : `<p class="all-prices"><a href="${to('prices')}">${t.ui.full}</a></p>`}
  </div>
  <div class="sum" id="sum" aria-live="polite" hidden>
    <p><b>${t.prices.total} <span id="sum-total"></span> ${t.prices.cur}</b><span id="sum-count"></span></p>
    <button type="button" id="sum-clear">${t.prices.clear}</button>
    <a class="btn" id="sum-send" href="${wa(hello)}" ${ext}>${t.prices.send}</a>
  </div>
</section>`;
  const trust = (reviews, brands) => `
<section class="trust"><div class="wrap">${reviews.length ? `
  <h2>${t.trust.h}</h2>
  <div class="quotes">${reviews.map(([q, n, w]) => `<figure><blockquote>${q}</blockquote><figcaption>${n}, ${w}</figcaption></figure>`).join('')}</div>` : ''}${brands ? `
  <h3>${t.trust.brands}</h3>
  <ul class="brands">${BRANDS.map((b) => `<li><img src="${base}brands/${b}.svg" alt="${b === 'rolls' ? 'Rolls-Royce' : b.replace('-', ' ')}" loading="lazy"></li>`).join('')}</ul>` : ''}
</div></section>`;
  const links = (ids) => `<ul class="links">${ids.map((id) => `<li><a href="${to(id)}"><b>${P(id).name}</b>${byId(id).from ? `<span>${t.ui.from} ${price(byId(id).from)}</span>` : ''}</a></li>`).join('')}</ul>`;
  const questions = () => c.faq.map(([q, a]) => `<details name="faq"><summary>${q}</summary><p>${a}</p></details>`).join('');
  const faq = () => `
<section class="more"><div class="wrap">
  <div><h2>${t.faq.h}</h2>${page.near ? questions() : ''}</div>
  <div>${page.near ? `<h2>${t.ui.near}</h2>${links(page.near)}` : questions()}</div>
</div></section>`;
  const cost = `${num(KIT.now)} грн <s aria-label="${t.ui.old}: ${num(KIT.before)} грн">${num(KIT.before)} грн</s>`;
  const titles = (ids) => `<ul>${ids.map((id) => `<li><a href="${to(id)}">${P(id).name}</a></li>`).join('')}</ul>`;
  const read = () => `
<section class="read"><div class="wrap">
  <h2>${t.read.h}</h2>${titles(ARTICLES)}
  <a class="kit" href="${to('kit')}"><img src="${img('kit-1')}" alt="" loading="lazy" width="300" height="300"><span><b>${P('kit').name}</b><small>Multivan, Transporter, Caravelle</small><strong>${cost}</strong></span></a>
</div></section>`;
  const contact = (tag) => `
<section class="contact${tag === 'h1' ? ' first' : ''}" id="contact"><div class="wrap">
  <form id="order" novalidate>
    ${tag === 'h1' ? `<h1>${c.h1}</h1>` : `<h2>${form.h}</h2>`}<p>${form.p}</p>
    ${c.form ? '' : `<label for="f-car">${t.contact.car}</label><input id="f-car" name="car" autocomplete="off" placeholder="${t.contact.carPh}">`}
    <label for="f-msg">${form.msg}</label><textarea id="f-msg" name="msg" rows="3" placeholder="${form.msgPh}" aria-describedby="f-err"></textarea>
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
</div></section>`;
  const services = () => `
<section class="services" id="services"><div class="wrap">
  <div class="head"><h2>${t.ui.all}</h2><p class="lead">${t.ui.allP}</p></div>${links(SERVICES)}
</div></section>`;
  const acts = (first) => `<div class="acts">${first || `<a class="btn" href="#contact">${t.ui.book}</a>`}<a class="btn btn-line" href="${to('prices')}">${P('prices').nav}</a></div>`;
  const photoBtn = `<a class="btn" href="${wa(`${hello}\n${lang === 'uk' ? 'Зараз надішлю фото.' : 'Сейчас отправлю фото.'}`)}" ${ext}>${t.ui.photo}</a>`;
  const card = (h, text, rest) => `<h2>${h}</h2><p>${text}</p>${rest}`;
  const go = (id, label) => `<a class="btn" href="${to(id)}">${label}</a>`;
  const shots = page.shots || [];

  const single = (k) => t.crash.cars.filter((x) => x[0] === k);
  const photo = () => (page.pairs ? `
<section class="crash">${compare(single(page.pairs[0]))}
  <div class="crash-text"><h2>${c.baH}</h2><p>${c.baP}</p><div class="acts">${photoBtn}</div></div>
</section>` : '');

  /* Pages */
  const bodies = {
    home: () => ride(`
  <section class="stop stop-hero" data-stop data-shot="hero">
    <h1>${Array.isArray(c.h1) ? c.h1.map((l) => `<span>${l}</span>`).join(' ') : ''}</h1>
    <div class="spots">${[['glass', 'window'], ['wheel', 'chassis'], ['paint', 'paint']].map(([k, id]) => `<a data-spot="${k}" href="${to(id)}">${P(id).name}</a>`).join('')}</div>
    <div class="hero-foot"><p>${c.p}</p><div class="acts"><a class="btn" href="#services">${t.ui.all}</a><a class="btn btn-line" href="#contact">${t.ui.book}</a></div></div>
  </section>`
      + stop('glass', card(t.glass.h, t.glass.p, rocker()), { id: 'glass', card: 'card-top' })
      + stop('door', card(t.ui.door[0], t.ui.door[1], `<a class="btn" href="${to('window')}#diagnose">${t.ui.door[2]}</a>`))
      + stop('paint', card(t.paint.h, t.paint.p, swatches() + rows(['p-local', 'p-full', 'p-polish']) + go('paint', t.ui.paint)), { id: 'paint' })
      + stop('wheel', card(t.wheel.h, t.wheel.p, rows(['c-diag', 'c-shock', 't-set']) + go('chassis', t.ui.chassis)), { id: 'wheel' }))
      + services()
      + `
<section class="crash">${compare(t.crash.cars.slice(0, 1))}
  <div class="crash-text"><h2>${t.crash.h}</h2><p>${t.crash.cars[0][1]}: ${t.crash.cars[0][2][0].toLowerCase()}${t.crash.cars[0][2].slice(1)}</p><div class="acts">${go('crash', t.ui.crash)}</div></div>
</section>` + trust([], true) + faq(),
    car: () => {
      const lead = `<h1>${c.h1}</h1><p>${c.p}</p>${page.id === 'window' ? rocker() : ''}${page.swatches ? swatches() : ''}${acts(page.id === 'window' ? `<a class="btn" href="#diagnose">${t.ui.door[2]}</a>` : '')}`;
      return ride(stop(shots[0], lead, { cls: 'stop-lead', card: page.id === 'window' ? 'card-top' : '' })
        + (page.id === 'window' ? diagnose() : c.peek ? stop(shots[1], card(c.peek[0], c.peek[1], rows(['c-diag', 'c-shock', 'c-ball']))) : ''), shots.length > 1 ? '' : 'ride-one')
        + facts() + photo() + calc(page.calc, 'h2')
        + (page.extra ? trust(t.trust.reviews, true) : '') + faq() + (page.extra ? read() : '');
    },
    crash: () => `
<section class="crash first" id="crash">${compare(t.crash.cars)}
  <div class="crash-text">
    <h1>${c.h1}</h1><p>${t.crash.p}</p>
    ${cars()}
    <div class="acts">${photoBtn}</div>
    <p class="small">${t.crash.us}</p>
  </div>
</section>` + does() + calc(page.calc, 'h2') + faq(),
    mail: () => `
<section class="parcel" id="parcel"><div class="wrap">
  <div class="parcel-top"><div><h1>${c.h1}</h1><p class="lead">${t.parcel.p}</p><a class="btn" href="${wa(hello)}" ${ext}>${t.parcel.cta}</a></div><img src="${img('regulator')}" alt="" loading="lazy" width="893" height="892"></div>
  <ol>${t.parcel.steps.map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join('')}</ol>
</div></section>` + faq(),
    prices: () => calc(PRICES.map((g) => g.id), 'h1'),
    lamps: () => `
<section class="lamps" id="lamps">
  <div class="lamps-text"><h1>${c.h1}</h1><p class="lead">${t.lamps.p}</p><a class="btn" href="${wa(hello)}" ${ext}>${t.lamps.cta}</a></div>
  ${t.lamps.items.slice(0, 3).map(([k, n]) => `<button type="button" class="lamp ${k}" aria-pressed="false"><img src="${img(k)}" alt="" loading="lazy"><span>${n}</span></button>`).join('')}
  <figure class="clock"><img src="${img('clock')}" alt="" loading="lazy" width="576" height="620"><figcaption>${t.lamps.clock[0]}</figcaption></figure>
</section>` + trust(c.reviews, false) + faq(),
    contact: () => contact('h1') + services(),
    article: () => {
      const text = readFileSync(new URL(`./articles/${page.id}.${lang}.html`, import.meta.url), 'utf8')
        .replace(/href="@([\w-]+)"/g, (_, id) => `href="${to(id)}"`).replace(/\{\{([\w-]+)\}\}/g, (_, id) => price(id))
        .replaceAll('<table>', '<div class="scroll"><table>').replaceAll('</table>', '</table></div>');
      const n = ARTICLES.indexOf(page.id);
      const next = [1, 2, 3, 4].map((k) => ARTICLES[(n + k) % ARTICLES.length]);
      return `
<article class="post"><header><div class="wrap"><h1>${c.h1}</h1></div></header>
  <div class="wrap post-body"><div class="prose">${text}</div>
  <aside><img src="${img('regulator')}" alt="" loading="lazy" width="893" height="892"><h2>${t.ui.help[0]}</h2><p>${t.ui.help[1]}</p><a class="btn" href="${to('window')}#diagnose">${t.ui.door[2]}</a><a href="#contact">${t.ui.book}</a></aside></div>
</article>
<section class="read"><div class="wrap"><h2>${t.ui.other}</h2>${titles(next)}<p class="all-read"><a href="${to('articles')}">${t.ui.all_read}</a></p></div></section>`;
    },
    articles: () => `
<section class="post"><header><div class="wrap"><h1>${c.h1}</h1><p class="lead">${c.p}</p></div></header>
  <div class="wrap"><ul class="posts">${ARTICLES.map((id) => `<li><a href="${to(id)}"><h2>${P(id).name}</h2><p>${P(id).desc}</p></a></li>`).join('')}</ul></div>
</section>`,
    kit: () => `
<section class="product"><div class="wrap">
  <div class="shots"><img src="${img('kit-1')}" alt="${c.h1}" width="1080" height="1056"><img src="${img('kit-2')}" alt="" width="970" height="803" loading="lazy"></div>
  <div class="about"><h1>${c.h1}</h1><p class="lead">${c.p}</p><p class="cost-now">${cost}</p>
    <div class="acts"><a class="btn" href="${wa(hello)}" ${ext}>${t.ui.buy}</a><a class="btn btn-line" href="tel:${PHONE}">${t.call}</a></div>
    <p>${c.send}</p>
    ${[['fits', c.fits], ['helps', c.helps], ['has', c.has]].map(([k, list]) => `<h2>${t.ui[k]}</h2><ul>${list.map((x) => `<li>${x}</li>`).join('')}</ul>`).join('')}
  </div>
</div></section>`,
    privacy: () => `
<article class="post"><header><div class="wrap"><h1>${c.h1}</h1></div></header>
  <div class="wrap"><div class="prose">${readFileSync(new URL('./articles/privacy.uk.html', import.meta.url), 'utf8')}</div></div></article>`,
    lost: () => `
<section class="lost"><div class="wrap"><h1>${t.ui.lost[0]}</h1><p class="lead">${t.ui.lost[1]}</p>${links(SERVICES)}</div></section>`,
  };

  const body = `
<a class="skip" href="#main">${t.skip}</a>
<header class="top">
  <a class="logo" href="${to('home')}" aria-label="E-STO"></a>
  <nav id="nav" aria-label="${t.menu}">${NAV.map((id) => `<a href="${to(id)}"${id === page.id ? ' aria-current="page"' : ''}>${P(id).nav || P(id).name}</a>`).join('')}</nav>
  <div class="top-end">
    <a class="lang" href="${base}${encodeURI(path(langs(page).includes(t.other.lang) ? page : byId('home'), t.other.lang))}" hreflang="${t.other.lang}" lang="${t.other.lang}" title="${t.other.title}">${t.other.label}</a>
    <a class="tel" href="tel:${PHONE}">${PHONE_TEXT}</a>
    <button class="burger" type="button" aria-expanded="false" aria-controls="nav" aria-label="${t.menu}"><i></i><i></i></button>
  </div>
</header>


<main id="main" class="page-${page.kind}">${bodies[page.kind]()}${['contact', 'privacy'].includes(page.kind) ? '' : contact('h2')}</main>

<footer><div class="wrap">
  <nav aria-label="${t.ui.all}">${[...SERVICES, 'kit', 'articles', 'prices', 'contact'].map((id) => `<a href="${to(id)}">${P(id).name}</a>`).join('')}</nav>
  <div class="fine"><p>${t.foot}</p><p>${t.credit} <a href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept">Car Concept</a>, DGG, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, ${lang === 'uk' ? 'адаптовано' : 'адаптировано'}</p><p><a href="${to('privacy')}">${t.privacy}</a></p></div>
</div></footer>
<div class="dock"><a class="btn" href="tel:${PHONE}">${t.call}</a><a class="btn btn-line" href="${wa(hello)}" ${ext}>WhatsApp</a></div>
<script type="application/json" id="i18n">${JSON.stringify({ diag: t.diag, contact: { ...form, wa: hello }, shots, prices: { count: t.prices.count } }).replace(/</g, '\\u003c')}</script>`;
  const nb = (s) => s.replace(/(\d) (грн|років|лет)/g, '$1\u00a0$2');
  return { head, body: nb(body) };
}
