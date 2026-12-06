# chanuar.com

Portfolio built with Vite, React 19, React Router 7 Data Mode and strict TypeScript. Skinfolio and MenuBox live in their own repositories ([chanuar/skinfolio](https://github.com/chanuar/skinfolio), [chanuar/MenuBox](https://github.com/chanuar/MenuBox)); product work for them does not belong here.

## Structure

- `src/app/` owns startup, routing, metadata, body environments, the home page and the portfolio-styled 404.
- `prerender.mjs` and `src/app/prerender.tsx` generate the public HTML at build time from the shared router. Keep `router.tsx` importable without a DOM; `main.tsx` hydrates the generated content.
- Keep the identity in `src/app/Home.tsx`, root metadata and the root `ProfilePage` JSON-LD in sync.
- Every route surface has one `<main id="main-content" tabIndex={-1}>`. Preserve the skip link and route-change focus restoration.

## Routes and languages

- Public routes are `/` (Spanish) and `/en` (English). The URL decides the language; keep `lang` and metadata aligned with it.
- Keep `src/app/locales/es.json` and `src/app/locales/en.json` in sync.
- Changing `/`, `/en` or the 404 means updating the router tree, `index.html` / `en.html`, Vite build inputs, route metadata, hreflang links and `sitemap.xml` together.
- Canonical URLs use `https://chanuar.com` without trailing slashes except `/`. Preserve the `/en/` to `/en` redirect.
- Unknown routes render the portfolio 404 with `noindex`, and `404.html` plus Cloudflare Pages must return a real 404 status.

## Setup and checks

- Node 24.21.0 (`.node-version`). Copy `.env.example` to `.env` for the EmailJS contact form.
- Before handoff run `npm run lint`, `npm run format:check`, `npm test` and `npm run build`. Husky runs them on commit and push; don't bypass it.
- `npm run build` prerenders the site; deploy `dist/`.
