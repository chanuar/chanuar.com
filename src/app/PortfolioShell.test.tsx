import { StrictMode } from 'react';
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { loadMotion } from './loadMotion';
import { PortfolioShell } from './PortfolioShell';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it.each([false, true])(
  'ties the reading progress to reduced motion starting as %s',
  async (reduced) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    let reducedMotion = reduced;
    const preference = new EventTarget();
    const matchMedia = window.matchMedia.bind(window);
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => {
      const media = matchMedia(query);
      if (!query.startsWith('(prefers-reduced-motion:')) return media;
      const isReducedQuery = query === '(prefers-reduced-motion: reduce)';
      return Object.assign(isReducedQuery ? media : preference, {
        matches: isReducedQuery ? reducedMotion : !reducedMotion,
        media: query,
        onchange: null,
      }) as MediaQueryList;
    });

    const { unmount } = render(
      <StrictMode>
        <MemoryRouter>
          <PortfolioShell />
        </MemoryRouter>
      </StrictMode>,
    );
    const expectProgress = (active: boolean) =>
      expect(ScrollTrigger.getAll()).toHaveLength(active ? 1 : 0);

    await act(loadMotion);
    expectProgress(!reduced);
    for (const next of [!reduced, reduced]) {
      reducedMotion = next;
      vi.advanceTimersByTime(10);
      act(() => {
        preference.dispatchEvent(new Event('change'));
      });
      expectProgress(!next);
    }

    unmount();
    expectProgress(false);
  },
);
