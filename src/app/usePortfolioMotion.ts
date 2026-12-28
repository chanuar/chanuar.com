import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { loadMotion, useScrollMotion } from './loadMotion';

type Gsap = typeof gsap;

function scrubScenes(gsap: Gsap) {
  gsap.utils.toArray<SVGPathElement>('.ridge').forEach((ridge, index) => {
    gsap.from(ridge, {
      y: 30 + index * 34,
      ease: 'none',
      scrollTrigger: {
        trigger: '#refined-windows',
        start: 'top bottom',
        end: 'bottom bottom',
        scrub: 0.4,
      },
    });
  });
  gsap.fromTo(
    '#menubox .menubox-shot',
    { y: 90, rotation: 3 },
    {
      y: -30,
      rotation: -1.5,
      ease: 'none',
      scrollTrigger: { trigger: '#menubox', start: 'top bottom', end: 'bottom top', scrub: 0.5 },
    },
  );
  gsap.fromTo(
    '.sanrio-picture img',
    { yPercent: -7, scale: 1.14 },
    {
      yPercent: 7,
      scale: 1.04,
      ease: 'none',
      scrollTrigger: { trigger: '.sanrio', start: 'top bottom', end: 'bottom top', scrub: true },
    },
  );
  gsap.from('#skinfolio .skin', {
    y: (index: number) => (1 - index) * 120,
    rotation: 0,
    ease: 'none',
    scrollTrigger: { trigger: '#skinfolio', start: 'top 85%', end: 'top 20%', scrub: 0.5 },
  });
  gsap.from('#contacto .postcard', {
    y: 120,
    rotation: -7,
    ease: 'none',
    scrollTrigger: { trigger: '#contacto', start: 'top bottom', end: 'top 25%', scrub: 0.6 },
  });
}

function stampPostcard(gsap: Gsap) {
  gsap
    .timeline({ scrollTrigger: { trigger: '#contacto .stamp', start: 'top 70%' } })
    .from('#contacto .stamp', { scale: 1.5, opacity: 0, duration: 0.4, ease: 'power3.out' })
    .from(
      '#contacto .postmark',
      { scale: 1.3, opacity: 0, duration: 0.3, ease: 'power4.out' },
      0.45,
    );
}

export function usePortfolioMotion() {
  const { i18n } = useTranslation();

  useScrollMotion(({ gsap }) => {
    scrubScenes(gsap);
    stampPostcard(gsap);
  });

  useEffect(() => {
    void loadMotion().then(({ ScrollTrigger }) => {
      if (ScrollTrigger.getAll().length > 0) ScrollTrigger.refresh();
    });
  }, [i18n.language]);
}
