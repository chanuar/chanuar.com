import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHydrated, useMotionAllowed } from '../browser';
import { loadMotion } from '../loadMotion';
import { PROJECT_IDS, type ProjectId } from '../projectIds';
import type { Desk } from '../scene/desk';
import { dropBelow } from '../scene/framing';
import { canaryHour, formatHour, startHour, sunAt } from '../scene/sky';
import { rehearseEffects } from './rehearse';

const POSTER_HOUR = 11;
const SPACE_BELOW_COPY = 24;

function openGraphics(canvas: HTMLCanvasElement) {
  const connection = (navigator as { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return null;
  return canvas.getContext('webgl2', { antialias: true, failIfMajorPerformanceCaveat: true });
}

async function sweepHour(
  from: number,
  to: number,
  duration: number,
  show: (hour: number) => void,
  signal: AbortSignal,
) {
  const { gsap } = await loadMotion();
  if (signal.aborted) return;
  const light = { hour: from };
  const tween = gsap.to(light, {
    hour: to,
    duration,
    ease: 'power3.inOut',
    onUpdate: () => show(light.hour),
  });
  signal.addEventListener('abort', () => void tween.kill());
}

const bottomOf = (copy: HTMLElement) => copy.offsetTop + copy.offsetHeight + SPACE_BELOW_COPY;

function whenIdle() {
  return new Promise<void>((resolve) => {
    if ('requestIdleCallback' in window) requestIdleCallback(() => resolve(), { timeout: 800 });
    else setTimeout(resolve, 200);
  });
}

export function Hero() {
  const { t, i18n } = useTranslation();
  const animate = useMotionAllowed();
  const isHydrated = useHydrated();
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const links = useRef(new Map<ProjectId, HTMLAnchorElement>());
  const sweep = useRef<AbortController>(null);
  const hasOpened = useRef(false);
  const [desk, setDesk] = useState<Desk | null>(null);
  const [isFlat, setIsFlat] = useState(false);
  const [nearby, setNearby] = useState<ProjectId | null>(null);
  const [chosenHour, setChosenHour] = useState<number | null>(null);
  const openingHour = useMemo(
    () => (isHydrated ? startHour(matchMedia('(prefers-color-scheme: dark)').matches) : null),
    [isHydrated],
  );
  const hour = chosenHour ?? openingHour;
  const status = desk ? 'is-live' : isFlat ? 'is-flat' : 'is-loading';

  const labels = useMemo(
    () => ({
      order: t('home.desk.order'),
      fries: t('home.desk.fries'),
      zones: [
        t('home.desk.zones.front'),
        t('home.desk.zones.back'),
        t('home.desk.zones.office'),
        t('home.desk.zones.storage'),
      ] satisfies [string, string, string, string],
    }),
    [t],
  );
  const currentLabels = useEffectEvent(() => labels);

  function sweepTo(from: number, to: number, duration: number, show: (hour: number) => void) {
    sweep.current?.abort();
    if (!animate) {
      show(to);
      return;
    }
    sweep.current = new AbortController();
    void sweepHour(from, to, duration, show, sweep.current.signal);
  }
  const openWith = useEffectEvent(sweepTo);

  useEffect(() => {
    const surface = stage.current;
    const content = copy.current;
    if (!surface || !content) return;
    const observer = new ResizeObserver(() => {
      const drop = dropBelow(bottomOf(content), surface.clientWidth, surface.clientHeight);
      surface.style.setProperty('--drop', `${drop}px`);
    });
    observer.observe(surface);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const surface = canvas.current;
    const content = copy.current;
    if (!surface || !content) return;
    const anchors = links.current;
    let isCurrent = true;
    let created: Desk | undefined;

    function stop() {
      isCurrent = false;
      created?.dispose();
      created = undefined;
      anchors.forEach((link) => link.style.removeProperty('transform'));
    }

    async function start(element: HTMLCanvasElement, text: HTMLElement) {
      await whenIdle();
      if (!isCurrent) return;
      rehearseEffects(document.body);
      const context = openGraphics(element);
      if (!context) {
        setIsFlat(true);
        return;
      }
      const { createDesk } = await import('../scene/desk');
      if (!isCurrent) return;
      const scene = await createDesk({
        canvas: element,
        context,
        labels: currentLabels(),
        contentBottom: () => bottomOf(text),
        onSelect: (id) =>
          anchors
            .get(id)
            ?.dispatchEvent(
              new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }),
            ),
        onHover: setNearby,
        onFrame: (anchorOf) => {
          const { clientWidth, clientHeight } = element;
          anchors.forEach((link, id) => {
            const { x, y } = anchorOf(id);
            const left = `clamp(12px, ${x * clientWidth}px - 50%, ${clientWidth - 12}px - 100%)`;
            link.style.transform = `translate(${left}, calc(${y * clientHeight}px - 50%))`;
          });
        },
        onLost: () => {
          stop();
          setDesk(null);
          setIsFlat(true);
        },
      });
      if (!isCurrent) {
        scene.dispose();
        return;
      }
      created = scene;
      setDesk(scene);
    }

    start(surface, content).catch(() => isCurrent && setIsFlat(true));
    return stop;
  }, []);

  useEffect(() => desk?.relabel(labels), [desk, labels]);

  useEffect(() => {
    if (hour === null) return;
    document.documentElement.dataset.theme = sunAt(hour).isDay ? 'light' : 'dark';
    desk?.light(hour);
  }, [desk, hour]);

  useEffect(() => desk?.animate(animate), [desk, animate]);

  useEffect(
    () => () => {
      delete document.documentElement.dataset.theme;
    },
    [],
  );

  useEffect(() => {
    if (!desk || !animate || hasOpened.current || openingHour === null) return;
    hasOpened.current = true;
    if (!sunAt(openingHour).isDay || openingHour === POSTER_HOUR) return;
    desk.light(POSTER_HOUR);
    openWith(POSTER_HOUR, openingHour, 2.4, desk.light);
    return () => sweep.current?.abort();
  }, [desk, animate, openingHour]);

  const hourLabel = hour === null ? '' : formatHour(hour, i18n.language);

  return (
    <section className={`hero ${status}`} aria-labelledby="hero-title">
      <div ref={stage} className="desk-stage" aria-hidden="true">
        <div className="poster" />
        <canvas ref={canvas} className="desk" />
      </div>
      <div ref={copy} className="hero-copy">
        <h1 id="hero-title" data-enter>
          {t('home.hero.title')}
        </h1>
        <p className="lede" data-enter>
          {t('home.hero.lede')}
        </p>
        <div className="actions" data-enter>
          <a className="button primary" href="#experiencia">
            {t('home.hero.work')}
          </a>
          <a className="button" href="#contacto">
            {t('home.hero.contact')}
          </a>
        </div>
      </div>
      <ul className="desk-links" aria-label={t('home.desk.label')}>
        {PROJECT_IDS.map((id) => (
          <li key={id}>
            <a
              ref={(link) => {
                if (link) links.current.set(id, link);
                return () => void links.current.delete(id);
              }}
              className={nearby === id ? 'is-near' : undefined}
              href={`#${id}`}
              onFocus={() => desk?.focus(id)}
              onBlur={() => desk?.focus(null)}
            >
              {t(`home.desk.${id}`)}
            </a>
          </li>
        ))}
      </ul>
      <div className="daylight" data-enter>
        <label htmlFor="hour">
          {t('home.hero.light')} <output htmlFor="hour">{hourLabel}</output>
        </label>
        <input
          id="hour"
          type="range"
          min="0"
          max="23.75"
          step="0.25"
          value={hour ?? 12}
          aria-valuetext={hourLabel || undefined}
          disabled={!isHydrated}
          onChange={(event) => {
            sweep.current?.abort();
            setChosenHour(Number(event.target.value));
          }}
        />
        <button
          type="button"
          disabled={!isHydrated}
          onClick={() => sweepTo(hour ?? 12, canaryHour(), 1.4, setChosenHour)}
        >
          {t('home.hero.now')}
        </button>
      </div>
    </section>
  );
}
