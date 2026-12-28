import { readdir, readFile, writeFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

const PORTRAIT = ['(max-width: 900px)', '(min-width: 901px) and (max-aspect-ratio: 19/20)'];
const LANDSCAPE = ['(min-width: 901px) and (min-aspect-ratio: 19/20)'];
const inScheme = (scheme, sizes) =>
  sizes.map((size) => `(prefers-color-scheme: ${scheme}) and ${size}`).join(', ');
const POSTERS = [
  ['day', inScheme('light', LANDSCAPE)],
  ['night', inScheme('dark', LANDSCAPE)],
  ['day-portrait', inScheme('light', PORTRAIT)],
  ['night-portrait', inScheme('dark', PORTRAIT)],
];

const vite = await createServer({
  mode: 'production',
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: 'custom',
});

try {
  const { renderDocument } = await vite.ssrLoadModule('/src/app/prerender.tsx');
  const headlineFont = (await readdir('dist/assets')).find((name) =>
    /^mona-sans-latin-wdth-normal-.+\.woff2$/.test(name),
  );
  if (!headlineFont) throw new Error('The headline font is missing from the build');

  for (const [file, path] of [
    ['index.html', '/'],
    ['en.html', '/en'],
    ['404.html', '/404.html'],
  ]) {
    const template = new JSDOM(await readFile(`dist/${file}`, 'utf8'));
    const rendered = new JSDOM(await renderDocument(path));
    // Cloudflare must preserve React's HTML, including the public contact email.
    rendered.window.document.body.prepend(rendered.window.document.createComment('email_off'));
    rendered.window.document.body.append(rendered.window.document.createComment('/email_off'));
    const preload = rendered.window.document.createElement('link');
    for (const [name, value] of [
      ['rel', 'preload'],
      ['as', 'font'],
      ['type', 'font/woff2'],
      ['crossorigin', ''],
      ['href', `/assets/${headlineFont}`],
    ]) {
      preload.setAttribute(name, value);
    }
    rendered.window.document.head.appendChild(preload);
    for (const [name, media] of file === '404.html' ? [] : POSTERS) {
      const poster = rendered.window.document.createElement('link');
      poster.setAttribute('rel', 'preload');
      poster.setAttribute('as', 'image');
      poster.setAttribute('media', media);
      poster.setAttribute('href', `/desk/${name}${path === '/en' ? '-en' : ''}.webp`);
      rendered.window.document.head.appendChild(poster);
    }
    for (const asset of template.window.document.querySelectorAll(
      'script[src], link[rel="stylesheet"], link[rel="modulepreload"]',
    )) {
      if (asset.matches('script')) asset.setAttribute('fetchpriority', 'low');
      rendered.window.document.head.appendChild(asset);
    }
    await writeFile(`dist/${file}`, rendered.serialize());
    template.window.close();
    rendered.window.close();
  }
} finally {
  await vite.close();
}
