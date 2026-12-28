# chanuar.com

The portfolio of Carlos Chanuar: a prerendered Vite app (React 19, React Router 7 Data Mode, strict TypeScript) on Cloudflare Pages. The products it links to live in their own repositories.

## Commands

- Before handoff: `npm run lint && npm run format:check && npm test && npm run build`. ESLint fails on warnings.
- One test file: `npx vitest run src/app/Home.test.tsx`.
- `npm run build` prerenders `dist/`. Check hydration with `npm run preview`, because the dev server starts from an empty page.
- Husky runs lint-staged before commits, and type checks and tests before pushes. Do not bypass it.
- Cloudflare deploys every push to `main`.

## Content

- Every text exists in `src/app/locales/es.json` and `en.json`. Change both; a test compares their keys.
- Copy is neutral and factual. Check a project claim against that project's repository before writing it.
- The work section describes private systems. Never add internal names, data or screenshots.
- The AI section shows this file and highlights the lines listed in `src/app/home/agentGuide.ts`. Update that list when you edit this file; a test checks it.

## Routes and metadata

- The URL decides the language: `/` is Spanish and `/en` is English, without a trailing slash.
- Page metadata exists twice: in `index.html` and `en.html`, and in `src/app/RouteEnvironment.tsx`. Tests compare them.
- A new route also needs a Vite input, an entry in `prerender.mjs`, hreflang links and `public/sitemap.xml`.
- Unknown paths return `404.html` with a real 404 status and `noindex`.

## Rendering

- `router.tsx` and everything it imports must load without a DOM, because the build renders it in Node.
- Read the clock, media queries and hydration state through `src/app/browser.ts`. Reading them during render breaks hydration.
- Only `desk.ts`, `models.ts` and `textures.ts` in `src/app/scene/` may import three.js. `Hero.tsx` loads them after the first paint.
- GSAP loads after the first paint through `src/app/loadMotion.ts`; only `motion.ts` may import it. The hero text enters with CSS, so it never waits for JavaScript.
- The hero paints an image from `public/desk/` at once, and the 3D desk replaces it in place. Without WebGL or JavaScript the image stays.
- `framing.ts` and the `.poster` rules must frame the desk alike. When either or the desk changes, capture the images again in both languages at 11:00 and 22:00: 2500 x 1535 joined from 1240 x 1023 at 1.5x and 2500 x 1000, and 390 x 1300 at 2x.
- `src/app/home/rehearse.ts` paints costly effects once, unseen, so the first scroll does not stall. Add new shadows, masks and gradients to its list, and avoid rounded `overflow: hidden` around long text.
- Each function in `src/app/scene/` that adds listeners or observers returns a way to stop them, because StrictMode mounts twice.

## Design and accessibility

- Colors are `light-dark()` pairs at the top of `portfolio.css`. The hour slider sets `data-theme` on `<html>`.
- Motion that starts by itself must follow `useMotionAllowed`, which covers `prefers-reduced-motion` and the pause button. Loops stop off screen with `whileVisible`.
- Every route has one `<main id="main-content" tabIndex={-1}>`. Keep the skip link and the focus change after navigation.
- What a canvas shows must also exist as text, links or controls.

## Never commit

`.env` files, build output or personal data.
