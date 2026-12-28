import { useEffect, type RefObject } from 'react';
import { loadMotion, useScrollMotion } from '../loadMotion';
import { clamp } from '../scene/sky';

const PRINTED_LINES = 16;
const REST_ANGLE = 1.6;
const WIDEST_SWING = 13;
const LONGEST_PULL = 26;

export function usePrintedTicket(ticket: RefObject<HTMLElement | null>, animate: boolean) {
  useScrollMotion(({ gsap }) => {
    gsap
      .timeline()
      .set(ticket.current, { visibility: 'visible', yPercent: -101, rotation: 0 })
      .to(ticket.current, {
        yPercent: 0,
        duration: 1.5,
        delay: 0.25,
        ease: `steps(${PRINTED_LINES})`,
      })
      .to(ticket.current, {
        rotation: REST_ANGLE,
        duration: 1.4,
        ease: 'elastic.out(1.4, 0.35)',
      });
  });

  useEffect(() => {
    const paper = ticket.current;
    if (!paper || !animate) return;
    const listeners = new AbortController();
    const { signal } = listeners;
    let grabbed: { x: number; y: number } | null = null;

    async function turn(to: gsap.TweenVars) {
      const { gsap } = await loadMotion();
      gsap.to(paper, { ...to, overwrite: true });
    }

    paper.addEventListener(
      'pointerdown',
      (event) => {
        if (event.button !== 0 || (event.target as Element).closest('a')) return;
        grabbed = { x: event.clientX, y: event.clientY };
        paper.setPointerCapture(event.pointerId);
      },
      { signal },
    );
    paper.addEventListener(
      'pointermove',
      (event) => {
        if (!grabbed) return;
        const swing = (grabbed.x - event.clientX) / 16;
        const pull = (event.clientY - grabbed.y) / 6;
        void turn({
          rotation: clamp(REST_ANGLE + swing, -WIDEST_SWING, WIDEST_SWING),
          y: clamp(pull, 0, LONGEST_PULL),
          duration: 0.25,
          ease: 'power3.out',
        });
      },
      { signal },
    );
    for (const name of ['pointerup', 'pointercancel'] as const) {
      paper.addEventListener(
        name,
        () => {
          if (!grabbed) return;
          grabbed = null;
          void turn({
            rotation: REST_ANGLE,
            y: 0,
            duration: 1.8,
            ease: 'elastic.out(1.2, 0.25)',
          });
        },
        { signal },
      );
    }
    return () => listeners.abort();
  }, [ticket, animate]);
}
