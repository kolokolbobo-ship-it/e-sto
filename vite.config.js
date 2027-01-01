import { defineConfig } from 'vite';
import { render, path } from './src/template.js';
import { PAGES, MOVED, ORIGIN, langs } from './src/pages.js';

// index.html is the shell. Every page in src/pages.js is rendered into it, in both languages.
const all = PAGES.flatMap((page) => langs(page).map((lang) => ({ page, lang, at: path(page, lang) })));
const lost = { id: '404', slug: { uk: '', ru: '' }, kind: 'lost', uk: { name: '404', title: '404 | E-STO', desc: '' } };
const fill = (shell, lang, { head, body }) => shell.replace('lang="uk"', `lang="${lang}"`).replace('<!--head-->', () => head).replace('<!--body-->', () => body);

const pages = {
  name: 'pages',
  enforce: 'post',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const at = decodeURI(req.url.split('?')[0]).slice(1);
      const hit = all.find((p) => p.at === at);
      if (!hit) return next();
      const { readFile } = await import('node:fs/promises');
      const shell = await server.transformIndexHtml(req.url, await readFile('index.html', 'utf8'));
      res.setHeader('content-type', 'text/html; charset=utf-8');
      res.end(fill(shell, hit.lang, render(hit.page, hit.lang)));
    });
  },
  generateBundle(_, bundle) {
    const shell = String(bundle['index.html'].source);
    delete bundle['index.html'];
    const emit = (fileName, source) => this.emitFile({ type: 'asset', fileName, source });
    for (const { page, lang, at } of all) {
      const up = '../'.repeat(at.split('/').length - 1) || './';
      emit(`${at}index.html`, fill(shell.replaceAll('"./assets/', `"${up}assets/`), lang, render(page, lang)));
    }
    // served for any unknown address, so its links are absolute
    emit('404.html', fill(shell.replaceAll('"./assets/', `"${ORIGIN}assets/`), 'uk', render(lost, 'uk', ORIGIN)));
    // old addresses forward to the page that replaced them
    for (const [from, [id, lang]] of Object.entries(MOVED)) {
      const url = ORIGIN + encodeURI(path(PAGES.find((p) => p.id === id), lang));
      emit(`${from}/index.html`, `<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>E-STO</title><link rel="canonical" href="${url}"><meta http-equiv="refresh" content="0; url=${url}"><a href="${url}">E-STO</a></html>`);
    }
    const alt = (page) => (langs(page).length < 2 ? '' : langs(page).map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${ORIGIN}${encodeURI(path(page, l))}"/>`).join(''));
    emit('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${all.map(({ page, at }) => `<url><loc>${ORIGIN}${encodeURI(at)}</loc>${alt(page)}</url>`).join('\n')}
</urlset>
`);
    emit('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}sitemap.xml\n`);
  },
};

export default defineConfig({ base: './', plugins: [pages], build: { chunkSizeWarningLimit: 800 } });
