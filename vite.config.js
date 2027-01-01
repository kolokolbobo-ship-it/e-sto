import { defineConfig } from 'vite';
import { render } from './src/template.js';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'render-pages',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const { head, body } = render(ctx.path.startsWith('/ru/') ? 'ru' : 'uk');
        return html.replace('<!--head-->', () => head).replace('<!--body-->', () => body);
      },
    },
  }],
  build: { rollupOptions: { input: { main: 'index.html', ru: 'ru/index.html' } }, chunkSizeWarningLimit: 800 },
});
