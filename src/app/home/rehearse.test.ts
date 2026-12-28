import { afterEach, expect, it, vi } from 'vitest';
import { rehearseEffects } from './rehearse';

afterEach(() => vi.useRealTimers());

it('paints inert copies once without repeating ids or loading the project images', () => {
  vi.useFakeTimers();
  document.body.innerHTML = `
    <article id="menubox" class="project menubox">
      <img id="shot" class="menubox-shot" src="/large.webp" srcset="/larger.webp 2x" loading="lazy" alt="" />
    </article>`;

  rehearseEffects(document.body);
  const rehearsal = document.querySelector<HTMLElement>('.rehearsal');
  expect(rehearsal).toHaveAttribute('aria-hidden', 'true');
  expect(rehearsal?.inert).toBe(true);
  expect(rehearsal?.querySelector('.project.menubox > .menubox-shot')).not.toBeNull();
  expect(rehearsal?.querySelector('[id], [srcset], [src*="large"]')).toBeNull();
  expect(document.getElementById('shot')).toHaveAttribute('src', '/large.webp');
  expect(document.getElementById('shot')).toHaveAttribute('loading', 'eager');

  vi.runAllTimers();
  expect(document.querySelector('.rehearsal')).toBeNull();
  rehearseEffects(document.body);
  expect(document.querySelector('.rehearsal')).toBeNull();
});
