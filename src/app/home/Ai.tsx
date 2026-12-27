import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Trans, useTranslation } from 'react-i18next';
import { isStacked, useMotionAllowed } from '../browser';
import { createDots } from '../scene/dots';
import { clamp, smooth } from '../scene/sky';
import { whileVisible } from '../scene/whileVisible';
import { guideLines, isExcerpt, type HarnessStep } from './agentGuide';

const STEPS: HarnessStep[] = ['request', 'planning', 'implementation', 'gates', 'review'];
const TOOLS: Partial<Record<HarnessStep, string>> = {
  planning: 'AGENTS.md',
  implementation: 'MCP',
  gates: 'JUnit · CI',
};
const CHOICE_HOLD_MS = 4000;
const GUIDE_URL = 'https://github.com/chanuar/chanuar.com/blob/main/AGENTS.md';

function Harness() {
  const { t } = useTranslation();
  const animate = useMotionAllowed();
  const [active, setActive] = useState<HarnessStep>('request');
  const list = useRef<HTMLOListElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const chosenAt = useRef(-CHOICE_HOLD_MS);

  useEffect(() => {
    if (!list.current) return;
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach(({ isIntersecting, target }) => {
          const isHeld = performance.now() - chosenAt.current < CHOICE_HOLD_MS;
          if (isHeld || list.current?.querySelector(':focus-visible')) return;
          const step = STEPS.find((id) => id === (target as HTMLElement).dataset.step);
          if (isIntersecting && step) setActive(step);
        }),
      {
        rootMargin: isStacked() ? '-66% 0px -30% 0px' : '-48% 0px -48% 0px',
      },
    );
    list.current.querySelectorAll('button').forEach((button) => observer.observe(button));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!view.current || !page.current) return;
    const limit = Math.max(0, page.current.scrollHeight - view.current.clientHeight);
    const firstExcerpt = page.current.querySelector<HTMLElement>('.is-read');
    const lead = isStacked() ? 16 : 72;
    gsap.to(page.current, {
      y: -clamp((firstExcerpt?.offsetTop ?? limit) - lead, 0, limit),
      duration: animate ? 0.6 : 0,
      ease: 'power3.inOut',
      overwrite: true,
    });
  }, [active, animate]);

  return (
    <div className="harness">
      <div>
        <h3 className="harness-title">
          {t('home.ai.harness')} <small>Bitbox / IKEA, 2025</small>
        </h3>
        <ol ref={list} className="steps">
          {STEPS.map((id) => (
            <li key={id}>
              <button
                type="button"
                data-step={id}
                aria-current={active === id ? 'step' : undefined}
                aria-controls="agent-guide"
                onClick={() => {
                  chosenAt.current = performance.now();
                  setActive(id);
                }}
                onFocus={() => setActive(id)}
                onPointerEnter={(event) => event.pointerType === 'mouse' && setActive(id)}
              >
                <strong>{t(`home.ai.${id}.title`)}</strong>
                {TOOLS[id] && <code>{TOOLS[id]}</code>}
                <span>{t(`home.ai.${id}.description`)}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <figure id="agent-guide" className={active === 'review' ? 'document is-human' : 'document'}>
        <figcaption>
          <span>{t('home.ai.readBy')}</span>
          <a href={GUIDE_URL}>AGENTS.md</a>
        </figcaption>
        <div ref={view} className="document-view" data-nosnippet>
          <div ref={page} className="document-page" lang="en">
            {guideLines.map(({ source, isHeading, parts }) => (
              <p
                key={source}
                className={
                  isExcerpt(source, active) ? 'is-read' : isHeading ? 'document-heading' : undefined
                }
              >
                {parts.map((part, index) =>
                  index % 2 ? <code key={index}>{part}</code> : <span key={index}>{part}</span>,
                )}
              </p>
            ))}
          </div>
        </div>
        <p className="document-human">{t('home.ai.human')}</p>
      </figure>
    </div>
  );
}

function TicketClusters() {
  const { t } = useTranslation();
  const animate = useMotionAllowed();
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const dots = createDots(element, { states: ['scatter', 'groups'], fill: true, animate });
    let time = 0;
    const stop = whileVisible(element, (_now, elapsed) => {
      time += elapsed;
      const entered = (innerHeight - element.getBoundingClientRect().top) / innerHeight;
      dots.draw(animate ? smooth(entered, 0.3, 0.8) : 1, time);
    });
    return () => {
      stop();
      dots.dispose();
    };
  }, [animate]);

  return (
    <canvas ref={canvas} className="ticket-dots" role="img" aria-label={t('home.ai.clusters')} />
  );
}

export function Ai() {
  const { t } = useTranslation();

  return (
    <section id="ia" className="ai" aria-labelledby="ai-title" tabIndex={-1}>
      <div className="wrap">
        <div className="ai-head">
          <h2 id="ai-title">{t('home.ai.title')}</h2>
          <p>{t('home.ai.introduction')}</p>
        </div>
        <Harness />
        <div className="ai-more">
          <div>
            <TicketClusters />
            <h3>{t('home.ai.helpdesk.title')}</h3>
            <p>{t('home.ai.helpdesk.description')}</p>
            <p className="stack">LLMs · Embeddings · Tool calling</p>
          </div>
          <div className="repositories">
            <h3>{t('home.ai.repositories.title')}</h3>
            <p>
              <Trans i18nKey="home.ai.repositories.description" components={{ code: <code /> }} />
            </p>
            <a href={GUIDE_URL}>{t('home.ai.repositories.link')}</a>
          </div>
        </div>
      </div>
    </section>
  );
}
