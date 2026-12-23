import { createHash } from 'node:crypto';
import { defineConfig } from 'vite';

// GitHub Pages can't set headers, so the content security policy ships as a meta tag.
const csp = {
  name: 'csp',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler(html) {
      const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
        .map(([, code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`);
      const policy = [
        "default-src 'none'",
        `script-src 'self' ${hashes.join(' ')}`,
        "style-src 'self'",
        "font-src 'self'",
        "img-src 'self' data:",
        'connect-src https://api.web3forms.com',
        'form-action https://api.web3forms.com',
        "base-uri 'none'",
      ].join('; ');
      return html.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${policy}">`);
    },
  },
};

export default defineConfig({
  plugins: [csp],
  build: { outDir: 'build', chunkSizeWarningLimit: 800, assetsInlineLimit: 0, modulePreload: { polyfill: false } },
});
