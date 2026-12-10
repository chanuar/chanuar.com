import { useRef } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { ContactForm } from './ContactForm';
import { usePortfolioMotion } from './usePortfolioMotion';

type Fact = {
  label: string;
  value: string;
  href?: string;
  translate?: boolean;
};

type Project = {
  id: 'menubox' | 'rtls' | 'sanriogang' | 'skinfolio';
  name: string;
  url: string;
  facts: Fact[];
};

const WORK_CASES = [
  ['backend', 'Spring Modulith · Clean Architecture · CQRS'],
  ['nextjs', 'Next.js · React · TypeScript · Playwright'],
  ['statements', 'SQL · PostgreSQL'],
  ['quality', 'JUnit 5 · Mockito · Testcontainers · Husky'],
] as const;

const HARNESS_STEPS = [
  ['request', 'backlog'],
  ['planning', 'AGENTS.md'],
  ['implementation', 'MCP'],
  ['gates', 'JUnit · CI'],
  ['review', 'review'],
] as const;

const PROJECTS: Project[] = [
  {
    id: 'menubox',
    name: 'MenuBox',
    url: 'https://menubox.chanuar.com',
    facts: [
      { label: 'stack', value: 'React · Python · Supabase' },
      { label: 'scraping', value: 'Playwright' },
      { label: 'source', value: 'GitHub', href: 'https://github.com/chanuar/MenuBox' },
    ],
  },
  {
    id: 'rtls',
    name: 'RTLS',
    url: 'https://github.com/chanuar/rtls-frontend',
    facts: [
      { label: 'stack', value: 'Python · FastAPI · React' },
      { label: 'transport', value: 'MQTT · WebSocket' },
      { label: 'engine', value: 'GitHub', href: 'https://github.com/chanuar/rtls-backend' },
    ],
  },
  {
    id: 'sanriogang',
    name: 'SanrioGang Archive',
    url: 'https://sanriogangarchive.com',
    facts: [
      { label: 'stack', value: 'Astro · TypeScript' },
      { label: 'contribution', value: 'designAndDevelopment', translate: true },
    ],
  },
  {
    id: 'skinfolio',
    name: 'Skinfolio',
    url: 'https://skinfolio.chanuar.com',
    facts: [
      { label: 'stack', value: 'React · Node.js · Supabase' },
      { label: 'data', value: 'CommunityDragon' },
      { label: 'source', value: 'GitHub', href: 'https://github.com/chanuar/skinfolio' },
    ],
  },
];

const STACK = [
  ['Backend', 'Java · Spring · Node.js · Python'],
  ['Frontend', 'React · Next.js · TypeScript · Astro'],
  ['ai', 'LLMs · MCP · Embeddings'],
  ['data', 'PostgreSQL · Supabase · Flyway'],
  ['Testing', 'JUnit 5 · Testcontainers · Playwright'],
] as const;

export function Home() {
  const { t, i18n } = useTranslation();
  const main = useRef<HTMLElement>(null);
  const headline = useRef<HTMLSpanElement>(null);
  usePortfolioMotion(main, headline);

  return (
    <main id="main-content" ref={main} tabIndex={-1}>
      <div className="wrap hero">
        <div>
          <p className="hero-byline" data-enter>
            {t('home.hero.byline')}
          </p>
          <h1 data-enter>
            <span key={i18n.language} ref={headline}>
              {t('home.hero.title')}
            </span>
          </h1>
          <p className="lede" data-enter>
            {t('home.hero.lede')}
          </p>
          <div className="hero-actions" data-enter>
            <a className="button primary" href="#experiencia">
              {t('home.hero.work')}
            </a>
            <a className="button secondary" href="#contacto">
              {t('home.hero.contact')}
            </a>
          </div>
        </div>

        <figure className="desk-figure">
          <div className="desk">
            <ul className="desk-items" aria-label={t('home.desk.label')}>
              <li className="slot-sleeve" data-enter>
                <a className="object sleeve" href="#sanriogang">
                  <img src="/projects/sanriogang.jpg" alt="" width="1440" height="960" />
                  <span className="sr-only">{t('home.desk.sanriogang')}</span>
                </a>
              </li>
              <li className="slot-receipt" data-enter>
                <a className="object receipt" href="#menubox">
                  <span className="sr-only">{t('home.desk.menubox')}</span>
                  <span aria-hidden="true">
                    <b>MENUBOX</b>
                    <span className="line">
                      <span>{t('home.desk.order')} 014</span>
                      <span>ALEX</span>
                    </span>
                    <hr />
                    <span className="line">
                      <span>1 × La clásica</span>
                      <span>8,50</span>
                    </span>
                    <span className="line">
                      <span>1 × {t('home.desk.fries')}</span>
                      <span>3,00</span>
                    </span>
                    <hr />
                    <span className="line total">
                      <span>TOTAL</span>
                      <span>11,50 €</span>
                    </span>
                  </span>
                </a>
              </li>
              <li className="slot-blueprint" data-enter>
                <a className="object blueprint" href="#rtls">
                  <span className="sr-only">{t('home.desk.rtls')}</span>
                  <svg
                    viewBox="0 0 240 170"
                    aria-hidden="true"
                    fontFamily="'IBM Plex Mono', monospace"
                    fontSize="8"
                    fill="#dfe7ff"
                  >
                    <path
                      d="M10 10 H230 V160 H10 Z M10 70 H90 M150 10 V70 M150 110 V160"
                      fill="none"
                      stroke="#dfe7ff"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M40 130 C 70 120, 80 95, 110 92 S 170 60, 196 42"
                      fill="none"
                      stroke="#ffd166"
                      strokeWidth="1.5"
                      strokeDasharray="3 4"
                    />
                    <circle cx="196" cy="42" r="5" fill="#ffd166" />
                    <text x="204" y="45">
                      T0
                    </text>
                    <g fill="none" stroke="#dfe7ff">
                      <rect x="14" y="14" width="8" height="8" />
                      <rect x="218" y="14" width="8" height="8" />
                      <rect x="14" y="148" width="8" height="8" />
                      <rect x="218" y="148" width="8" height="8" />
                    </g>
                    <text x="26" y="22">
                      A0
                    </text>
                    <text x="202" y="22">
                      A1
                    </text>
                    <text x="26" y="155">
                      A2
                    </text>
                    <text x="202" y="155">
                      A3
                    </text>
                  </svg>
                </a>
              </li>
              <li className="slot-card" data-enter>
                <a className="object card" href="#skinfolio">
                  <span className="sr-only">{t('home.desk.skinfolio')}</span>
                  <span className="card-face" aria-hidden="true">
                    <span>
                      Skinfolio<small>Aatrox · 0/12</small>
                    </span>
                  </span>
                </a>
              </li>
            </ul>
          </div>
          <figcaption className="mono">{t('home.desk.caption')}</figcaption>
        </figure>
      </div>

      <section id="experiencia" aria-labelledby="work-title" tabIndex={-1}>
        <div className="wrap work-layout">
          <div className="work-intro" data-reveal>
            <h2 id="work-title">{t('home.work.title')}</h2>
            <p>{t('home.work.introduction')}</p>
            <dl className="ticket mono">
              <div>
                <dt>{t('home.work.role')}</dt>
                <dd>Software Developer</dd>
              </div>
              <div>
                <dt>{t('home.work.since')}</dt>
                <dd>2025</dd>
              </div>
              <div>
                <dt>Backend</dt>
                <dd>Java 21/25 · Spring Boot</dd>
              </div>
              <div>
                <dt>Frontend</dt>
                <dd>React · Next.js · TypeScript</dd>
              </div>
            </dl>
          </div>
          <ul className="cases">
            {WORK_CASES.map(([id, stack]) => (
              <li key={id} data-reveal>
                <h3>{t(`home.work.${id}.title`)}</h3>
                <p>{t(`home.work.${id}.description`)}</p>
                <span className="mono">{stack}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="ia" aria-labelledby="ai-title" tabIndex={-1}>
        <div className="wrap">
          <div className="section-head" data-reveal>
            <h2 id="ai-title">{t('home.ai.title')}</h2>
            <p>{t('home.ai.introduction')}</p>
          </div>
          <div className="ai-layout">
            <figure className="run" data-reveal>
              <figcaption className="run-head mono">
                <strong>{t('home.ai.harness')}</strong>
                <span>Bitbox / IKEA · 2025</span>
              </figcaption>
              <ol className="steps">
                {HARNESS_STEPS.map(([id, tool], index) => (
                  <li key={id}>
                    <span className="step-dot" aria-hidden="true">
                      {index + 1}
                    </span>
                    <span className="step-line" aria-hidden="true" />
                    <div>
                      <strong>{t(`home.ai.${id}.title`)}</strong>
                      <p>{t(`home.ai.${id}.description`)}</p>
                    </div>
                    <span className="mono">{tool}</span>
                  </li>
                ))}
              </ol>
            </figure>
            <div className="ai-notes">
              <div data-reveal>
                <h3>{t('home.ai.helpdesk.title')}</h3>
                <p>{t('home.ai.helpdesk.description')}</p>
                <span className="mono">LLMs · Embeddings · Tool calling</span>
              </div>
              <div data-reveal>
                <h3>{t('home.ai.repositories.title')}</h3>
                <p>
                  <Trans
                    i18nKey="home.ai.repositories.description"
                    components={{ code: <code /> }}
                  />
                </p>
                <a href="https://github.com/chanuar/chanuar.com/blob/main/AGENTS.md">
                  {t('home.ai.repositories.link')}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="proyectos" aria-labelledby="projects-title" tabIndex={-1}>
        <div className="wrap">
          <div className="section-head" data-reveal>
            <h2 id="projects-title">{t('home.projects.title')}</h2>
            <p>{t('home.projects.introduction')}</p>
          </div>
          <div className="projects">
            {PROJECTS.map((project, index) => (
              <article
                key={project.id}
                id={project.id}
                className={index % 2 === 0 ? 'project' : 'project is-right'}
                aria-labelledby={`${project.id}-title`}
                tabIndex={-1}
              >
                <a className="shot" href={project.url} tabIndex={-1} aria-hidden="true">
                  <img
                    src={`/projects/${project.id}.jpg`}
                    alt=""
                    width="1440"
                    height="960"
                    loading="lazy"
                  />
                </a>
                <div className="project-body">
                  <p className="project-index mono" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')} /{' '}
                    {String(PROJECTS.length).padStart(2, '0')}
                  </p>
                  <h3 id={`${project.id}-title`}>
                    <a href={project.url}>{project.name}</a>
                  </h3>
                  <p>{t(`home.projects.${project.id}`)}</p>
                  <dl className="ticket mono">
                    {project.facts.map((fact) => (
                      <div key={fact.label}>
                        <dt>{t(`home.projects.${fact.label}`)}</dt>
                        <dd>
                          {fact.href ? (
                            <a href={fact.href}>{fact.value}</a>
                          ) : fact.translate ? (
                            t(`home.projects.${fact.value}`)
                          ) : (
                            fact.value
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </article>
            ))}
          </div>
          <p className="more" data-reveal>
            <span>{t('home.projects.more')}</span>
            <a href="https://github.com/chanuar">github.com/chanuar</a>
          </p>
        </div>
      </section>

      <section id="sobre-mi" aria-labelledby="about-title" tabIndex={-1}>
        <div className="wrap about-layout">
          <div data-reveal>
            <h2 id="about-title">{t('home.about.title')}</h2>
            <p>{t('home.about.introduction')}</p>
          </div>
          <div data-reveal>
            <h3 id="background-title">{t('home.about.background')}</h3>
            <ul className="ticket mono" aria-labelledby="background-title">
              <li>
                <span className="key">2025 – {t('home.about.present')}</span>
                <span className="value">Software Developer · Bitbox / IKEA</span>
              </li>
              <li>
                <span className="key">{t('home.about.ongoing')}</span>
                <span className="value">{t('home.about.degree')}</span>
              </li>
              <li>
                <span className="key">2023 – 2025</span>
                <span className="value">{t('home.about.diploma')}</span>
              </li>
            </ul>
            <h3 id="stack-title">{t('home.about.stack')}</h3>
            <dl className="ticket mono">
              {STACK.map(([label, value]) => (
                <div key={label}>
                  <dt>{label === 'ai' || label === 'data' ? t(`home.about.${label}`) : label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section id="contacto" className="contact" aria-labelledby="contact-title" tabIndex={-1}>
        <div className="wrap">
          <div className="postcard" data-reveal>
            <div className="postcard-message">
              <h2 id="contact-title">{t('home.contact.title')}</h2>
              <p>{t('home.contact.introduction')}</p>
              <ContactForm />
            </div>
            <address className="postcard-address">
              <a className="mail" href="mailto:carlos@chanuar.com">
                carlos@chanuar.com
              </a>
              <a href="https://www.linkedin.com/in/carlos-chanuar/" rel="me">
                LinkedIn
              </a>
              <a href="https://github.com/chanuar" rel="me">
                GitHub
              </a>
            </address>
            <div className="stamp" aria-hidden="true">
              <span>{t('home.contact.stamp')}</span>
              <svg viewBox="0 0 60 40">
                <path d="M2 34 L20 12 L28 22 L36 8 L58 34 Z" fill="currentColor" />
              </svg>
              <span>0,85 €</span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
