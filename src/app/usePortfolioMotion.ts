import { useEffect, type RefObject } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useTranslation } from 'react-i18next';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

const EASE = 'power4.out';

function fontsReady() {
  return 'fonts' in document ? document.fonts.ready : Promise.resolve();
}

function playEntrance(headline: HTMLElement) {
  gsap.set('[data-enter]', { visibility: 'visible' });
  const split = SplitText.create(headline, {
    type: 'lines',
    tag: 'span',
    linesClass: 'split-line',
  });
  gsap
    .timeline({ defaults: { ease: EASE, duration: 0.5 }, onComplete: () => split.revert() })
    .from('.hero-byline', { opacity: 0, y: 8 })
    .from(split.lines, { opacity: 0, y: 12, stagger: 0.06 }, '<0.05')
    .from('.hero .lede, .hero-actions', { opacity: 0, y: 8, stagger: 0.06 }, '-=0.3')
    .from('.desk-items > li', { opacity: 0, y: 12, stagger: 0.05 }, '<0.1');
}

function revealOnScroll() {
  const elements = gsap.utils.toArray<HTMLElement>('[data-reveal]');
  gsap.set(elements, { opacity: 0, y: 8 });
  ScrollTrigger.batch(elements, {
    start: 'top 90%',
    once: true,
    onEnter: (batch) =>
      gsap.to(batch, { opacity: 1, y: 0, duration: 0.45, ease: EASE, stagger: 0.05 }),
  });
}

function scrubHarness() {
  const steps = gsap.utils.toArray<HTMLElement>('.steps li');
  const run = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '.steps', start: 'top 70%', end: 'bottom 45%', scrub: 0.4 },
  });
  steps.forEach((step, index) => {
    run
      .from(step.querySelector('.step-dot'), { '--on': 0, duration: 0.15 }, index)
      .from(step.querySelectorAll('strong, p, .mono'), { opacity: 0.35, duration: 0.15 }, index);
    if (index < steps.length - 1) {
      run.from(step.querySelector('.step-line'), { scaleY: 0, duration: 1 }, index);
    }
  });
}

function revealProjects() {
  gsap.utils.toArray<HTMLElement>('.project').forEach((card) => {
    const fromRight = card.classList.contains('is-right');
    gsap
      .timeline({
        defaults: { ease: EASE },
        scrollTrigger: { trigger: card, start: 'top 85%', toggleActions: 'play none none none' },
      })
      .from(card, { opacity: 0, x: fromRight ? 48 : -48, duration: 0.7 })
      .fromTo(
        card.querySelector('.shot'),
        {
          clipPath: fromRight
            ? 'inset(0% 0% 0% 100% round 12px)'
            : 'inset(0% 100% 0% 0% round 12px)',
        },
        { clipPath: 'inset(0% 0% 0% 0% round 12px)', duration: 0.8, ease: 'power3.inOut' },
        0.1,
      )
      .from(
        card.querySelectorAll('.project-body > *'),
        { opacity: 0, y: 12, duration: 0.5, stagger: 0.06 },
        0.3,
      );
  });
}

function scrubShots() {
  gsap.utils.toArray<HTMLImageElement>('.shot img').forEach((image) => {
    gsap.fromTo(
      image,
      { scale: 1.08 },
      {
        scale: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: image.parentElement,
          start: 'top bottom',
          end: 'top 35%',
          scrub: 0.4,
        },
      },
    );
  });
}

export function usePortfolioMotion(
  scope: RefObject<HTMLElement | null>,
  headline: RefObject<HTMLElement | null>,
) {
  const { i18n } = useTranslation();

  useGSAP(
    () => {
      gsap.matchMedia(scope).add('(prefers-reduced-motion: no-preference)', (context) => {
        let active = true;
        void fontsReady().then(() => {
          if (!active || !headline.current) return;
          const target = headline.current;
          context.add(() => {
            playEntrance(target);
            revealOnScroll();
            scrubHarness();
            revealProjects();
            scrubShots();
          });
        });
        return () => {
          active = false;
        };
      });
    },
    { scope },
  );

  useEffect(() => {
    if (ScrollTrigger.getAll().length > 0) ScrollTrigger.refresh();
  }, [i18n.language]);
}
