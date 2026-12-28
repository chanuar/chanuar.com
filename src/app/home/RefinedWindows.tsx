import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentMinute, useMotionAllowed } from '../browser';
import { loadMotion } from '../loadMotion';
import { canaryHour, CANARY_TIME_ZONE, formatHour } from '../scene/sky';
import { Facts } from './Facts';

type Panel = 'volume' | 'calendar';

const REPOSITORY = 'https://github.com/chanuar/refined-windows';
const DAY_IN_MS = 86_400_000;
const APP_REACH = 62;

const VOLCANO =
  'M330 640 C560 610 720 520 850 392 C878 364 900 330 922 312 L946 318 L962 306 L986 322 C1016 352 1040 392 1090 432 C1220 540 1400 610 1600 634 L1600 900 L330 900 Z';

function ridge(base: number, height: number, scale: number, seed: number) {
  const points = Array.from({ length: 101 }, (_, index) => {
    const x = index * 16;
    const wave =
      Math.sin(x * scale + seed) * 0.5 +
      Math.sin(x * scale * 2.7 + seed * 2) * 0.24 +
      Math.sin(x * scale * 7.1 + seed * 3) * 0.09;
    return `L${x} ${Math.round(base - height * (0.5 + wave))}`;
  });
  return `M0 900 ${points.join(' ')} L1600 900 Z`;
}

const RIDGES = [
  VOLCANO,
  ridge(690, 130, 0.0042, 2),
  ridge(770, 120, 0.0056, 5),
  ridge(860, 100, 0.0071, 1),
];

const APPS = [
  { tone: '#7fa7ff', icon: 'M4 7h6l2 2h8v9H4z' },
  {
    tone: '#7ee2b8',
    icon: 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0h16M12 4c5 5 5 11 0 16M12 4c-5 5-5 11 0 16',
  },
  { tone: '#3a415c', icon: 'M5 8l4 4-4 4M12 16h7', stroke: '#ffffff' },
  { tone: '#ffd166', icon: 'M4 7h16v11H4zM4 7l8 6 8-6' },
  {
    tone: '#ff9ecf',
    icon: 'M9 17V6l10-2v11M4 17a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M14 15a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
  },
];

function Calendar({ now }: { now: Date }) {
  const { i18n } = useTranslation();
  const [year = 0, month = 1, today = 1] = new Intl.DateTimeFormat('en-CA', {
    timeZone: CANARY_TIME_ZONE,
  })
    .format(now)
    .split('-')
    .map(Number);
  const first = Date.UTC(year, month - 1, 1);
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const monday = Date.UTC(2024, 0, 1);
  const format = (options: Intl.DateTimeFormatOptions, date: number) =>
    new Intl.DateTimeFormat(i18n.language, { ...options, timeZone: 'UTC' }).format(date);

  return (
    <>
      <strong>{format({ month: 'long', year: 'numeric' }, first)}</strong>
      <div className="calendar-grid">
        {Array.from({ length: 7 }, (_, index) => (
          <span key={`weekday-${index}`} className="weekday">
            {format({ weekday: 'narrow' }, monday + index * DAY_IN_MS)}
          </span>
        ))}
        {Array.from({ length: days }, (_, index) => (
          <span
            key={index}
            className={index + 1 === today ? 'today' : undefined}
            aria-current={index + 1 === today ? 'date' : undefined}
            style={
              index === 0
                ? { gridColumnStart: ((new Date(first).getUTCDay() + 6) % 7) + 1 }
                : undefined
            }
          >
            {index + 1}
          </span>
        ))}
      </div>
    </>
  );
}

function Taskbar() {
  const { t, i18n } = useTranslation();
  const animate = useMotionAllowed();
  const now = useCurrentMinute();
  const dock = useRef<HTMLDivElement>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [volume, setVolume] = useState(60);

  useEffect(() => {
    if (!panel) return;
    const listeners = new AbortController();
    const { signal } = listeners;
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Escape') return;
        setPanel(null);
        dock.current?.querySelector<HTMLElement>(`[aria-controls="panel-${panel}"]`)?.focus();
      },
      { signal },
    );
    document.addEventListener(
      'pointerdown',
      (event) => {
        if (!dock.current?.contains(event.target as Node)) setPanel(null);
      },
      { signal },
    );
    return () => listeners.abort();
  }, [panel]);

  async function followPointer(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse') return;
    const bar = event.currentTarget;
    const { clientX } = event;
    const { left } = bar.getBoundingClientRect();
    bar.style.setProperty('--glow-x', `${clientX - left}px`);
    bar.style.setProperty('--glow', '1');
    if (!animate) return;
    const { gsap } = await loadMotion();
    bar.querySelectorAll<HTMLElement>('.apps i').forEach((app) => {
      const center = left + app.offsetLeft + app.offsetWidth / 2;
      const nearness = Math.exp(-(((clientX - center) / APP_REACH) ** 2));
      gsap.to(app, {
        y: -9 * nearness,
        scale: 1 + nearness * 0.26,
        duration: 0.25,
        ease: 'power3.out',
        overwrite: true,
      });
    });
  }

  async function release(event: PointerEvent<HTMLDivElement>) {
    const bar = event.currentTarget;
    bar.style.setProperty('--glow', '0');
    const { gsap } = await loadMotion();
    gsap.to(bar.querySelectorAll('.apps i'), {
      y: 0,
      scale: 1,
      duration: 0.4,
      ease: 'power3.out',
      overwrite: true,
    });
  }

  const toggle = (id: Panel) => ({
    'aria-expanded': panel === id,
    'aria-controls': `panel-${id}`,
    onClick: () => setPanel(panel === id ? null : id),
  });

  return (
    <div className="dock-stage">
      <p className="dock-note">{t('home.taskbar.note')}</p>
      <div
        ref={dock}
        className="dock"
        onPointerMove={(event) => void followPointer(event)}
        onPointerLeave={(event) => void release(event)}
        onBlur={({ currentTarget, relatedTarget }) => {
          if (relatedTarget && !currentTarget.contains(relatedTarget)) setPanel(null);
        }}
      >
        <div className="pills" aria-hidden="true">
          <span className="pill">
            <i className="bars">
              {[40, 80, 55, 100, 70].map((height) => (
                <b key={height} style={{ height: `${height}%` }} />
              ))}
            </i>
            GitHub
          </span>
          <span className="pill">
            <i className="ring" style={{ '--value': 42 } as CSSProperties} />
            42%
          </span>
          <span className="pill">
            <i className="ring warm" style={{ '--value': 68 } as CSSProperties} />
            68%
          </span>
        </div>
        <div className="apps" aria-hidden="true">
          {APPS.map(({ tone, icon, stroke }) => (
            <i key={tone} style={{ background: tone, color: stroke }}>
              <svg viewBox="0 0 24 24">
                <path d={icon} />
              </svg>
            </i>
          ))}
        </div>
        <div className="status">
          <button type="button" className="pill" {...toggle('volume')}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 10v4h4l5 4V6L8 10zM16 9c2 2 2 4 0 6M18.5 6.5c4 4 4 7 0 11" />
            </svg>
            <span className="sr-only">{t('home.taskbar.volume')}</span> {volume}
          </button>
          <div className="panel" id="panel-volume" hidden={panel !== 'volume'}>
            <label htmlFor="volume">{t('home.taskbar.volume')}</label>
            <input
              id="volume"
              type="range"
              min="0"
              max="100"
              value={volume}
              onChange={(event) => setVolume(Number(event.target.value))}
            />
          </div>
          <button type="button" className="pill" {...toggle('calendar')}>
            <span className="sr-only">{t('home.taskbar.calendar')}</span>{' '}
            <time>{now ? formatHour(canaryHour(now), i18n.language) : '18:42'}</time>
          </button>
          <div className="panel" id="panel-calendar" hidden={panel !== 'calendar'}>
            {now && <Calendar now={now} />}
          </div>
        </div>
      </div>
    </div>
  );
}

export function RefinedWindows() {
  const { t } = useTranslation();

  return (
    <article
      id="refined-windows"
      className="project windows"
      aria-labelledby="refined-windows-title"
      tabIndex={-1}
    >
      <svg
        className="wallpaper"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        {RIDGES.map((path, index) => (
          <path key={path} className={`ridge ridge-${index + 1}`} d={path} />
        ))}
      </svg>
      <div className="wrap project-copy">
        <h3 id="refined-windows-title">Refined Windows</h3>
        <p>{t('home.projects.refined-windows')}</p>
        <Facts
          items={[
            [t('home.projects.stack'), 'Rust · windows-rs · Direct2D'],
            [t('home.projects.memory'), t('home.projects.memoryValue')],
            [t('home.projects.accessibility'), t('home.projects.accessibilityValue')],
            [t('home.projects.license'), 'GPL-3.0'],
          ]}
        />
        <a className="button light" href={REPOSITORY}>
          {t('home.projects.onGitHub', { name: 'Refined Windows' })}
        </a>
      </div>
      <Taskbar />
    </article>
  );
}
