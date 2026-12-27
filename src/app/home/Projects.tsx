import type { CSSProperties, PointerEvent } from 'react';
import gsap from 'gsap';
import { useTranslation } from 'react-i18next';
import { useMotionAllowed } from '../browser';
import { clamp } from '../scene/sky';
import { Facts } from './Facts';
import { RefinedWindows } from './RefinedWindows';
import { Rtls } from './Rtls';

function MenuBox() {
  const { t } = useTranslation();

  return (
    <article id="menubox" className="project menubox" aria-labelledby="menubox-title" tabIndex={-1}>
      <div className="wrap">
        <div className="project-copy">
          <h3 id="menubox-title">MenuBox</h3>
          <p>{t('home.projects.menubox')}</p>
          <Facts
            items={[
              [t('home.projects.stack'), 'React · Python · Supabase'],
              [t('home.projects.scraping'), 'Playwright'],
              [
                t('home.projects.source'),
                <a key="source" href="https://github.com/chanuar/MenuBox">
                  chanuar/MenuBox
                </a>,
              ],
            ]}
          />
          <a className="button primary" href="https://menubox.chanuar.com">
            {t('home.projects.visit', { name: 'MenuBox' })}
          </a>
        </div>
        <img
          className="menubox-shot"
          src="/projects/menubox.jpg"
          width="1440"
          height="960"
          alt={t('home.projects.alt.menubox')}
          loading="lazy"
        />
      </div>
    </article>
  );
}

function SanrioGang() {
  const { t } = useTranslation();

  return (
    <article
      id="sanriogang"
      className="project sanrio"
      aria-labelledby="sanriogang-title"
      tabIndex={-1}
    >
      <div className="sanrio-picture">
        <img
          src="/projects/sanriogang.jpg"
          width="1440"
          height="960"
          alt={t('home.projects.alt.sanriogang')}
          loading="lazy"
        />
      </div>
      <div className="wrap project-copy">
        <h3 id="sanriogang-title">SanrioGang Archive</h3>
        <p>{t('home.projects.sanriogang')}</p>
        <Facts
          items={[
            [t('home.projects.stack'), 'Astro · TypeScript'],
            [t('home.projects.contribution'), t('home.projects.designAndDevelopment')],
          ]}
        />
        <a className="button" href="https://sanriogangarchive.com">
          {t('home.projects.visit', { name: 'SanrioGang Archive' })}
        </a>
      </div>
    </article>
  );
}

function SkinCard({ position }: { position: number }) {
  const animate = useMotionAllowed();

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (!animate || event.pointerType !== 'mouse') return;
    const card = event.currentTarget;
    const stack = card.parentElement?.getBoundingClientRect();
    if (!stack) return;
    const x = clamp((event.clientX - stack.left - card.offsetLeft) / card.offsetWidth, 0, 1);
    const y = clamp((event.clientY - stack.top - card.offsetTop) / card.offsetHeight, 0, 1);
    gsap.to(card.firstElementChild, {
      rotationY: (x - 0.5) * 26,
      rotationX: (0.5 - y) * 20,
      '--shine-x': `${x * 100}%`,
      '--shine-y': `${y * 100}%`,
      '--shine': 1,
      duration: 0.35,
      ease: 'power3.out',
      overwrite: true,
    });
  }

  function rest(event: PointerEvent<HTMLDivElement>) {
    if (!animate) return;
    gsap.to(event.currentTarget.firstElementChild, {
      rotationX: 0,
      rotationY: 0,
      '--shine': 0,
      duration: 0.6,
      ease: 'power3.out',
      overwrite: true,
    });
  }

  return (
    <div
      className="skin"
      style={{ '--position': position } as CSSProperties}
      onPointerMove={tilt}
      onPointerLeave={rest}
    >
      <span />
    </div>
  );
}

function Skinfolio() {
  const { t } = useTranslation();

  return (
    <article
      id="skinfolio"
      className="project skins"
      aria-labelledby="skinfolio-title"
      tabIndex={-1}
    >
      <div className="wrap">
        <div className="skin-cards" aria-hidden="true">
          {[0, 1, 2].map((position) => (
            <SkinCard key={position} position={position} />
          ))}
        </div>
        <div className="project-copy">
          <h3 id="skinfolio-title">Skinfolio</h3>
          <p>{t('home.projects.skinfolio')}</p>
          <Facts
            items={[
              [t('home.projects.stack'), 'React · Node.js · Supabase'],
              [t('home.projects.data'), 'CommunityDragon'],
              [
                t('home.projects.source'),
                <a key="source" href="https://github.com/chanuar/skinfolio">
                  chanuar/skinfolio
                </a>,
              ],
            ]}
          />
          <a className="button" href="https://skinfolio.chanuar.com">
            {t('home.projects.visit', { name: 'Skinfolio' })}
          </a>
        </div>
      </div>
    </article>
  );
}

export function Projects() {
  const { t } = useTranslation();

  return (
    <section id="proyectos" aria-labelledby="projects-title" tabIndex={-1}>
      <div className="wrap projects-head">
        <h2 id="projects-title">{t('home.projects.title')}</h2>
        <p>{t('home.projects.introduction')}</p>
      </div>
      <RefinedWindows />
      <Rtls />
      <MenuBox />
      <SanrioGang />
      <Skinfolio />
      <p className="wrap more">
        <span>{t('home.projects.more')}</span>
        <a href="https://github.com/chanuar">github.com/chanuar</a>
      </p>
    </section>
  );
}
