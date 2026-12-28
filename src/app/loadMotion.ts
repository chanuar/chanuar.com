import { useEffect, useEffectEvent } from 'react';

type Motion = typeof import('./motion');

export const loadMotion = () => import('./motion');

export function useScrollMotion(build: (motion: Motion) => void) {
  const buildLatest = useEffectEvent(build);

  useEffect(() => {
    let isCurrent = true;
    let media: gsap.MatchMedia | undefined;
    void Promise.all([loadMotion(), document.fonts?.ready]).then(([motion]) => {
      if (!isCurrent) return;
      media = motion.gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => buildLatest(motion));
    });
    return () => {
      isCurrent = false;
      media?.revert();
    };
  }, []);
}
