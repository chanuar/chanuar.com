import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useMotionAllowed } from '../browser';
import { ANCHORS, ROOM, START, startRtls } from '../scene/rtls';
import { whileVisible } from '../scene/whileVisible';
import { Facts } from './Facts';

const FRONTEND = 'https://github.com/chanuar/rtls-frontend';
const BACKEND = 'https://github.com/chanuar/rtls-backend';
const ANCHOR_SIZE = 0.28;

export function Rtls() {
  const { t, i18n } = useTranslation();
  const animate = useMotionAllowed();
  const live = useRef<HTMLDivElement>(null);
  const simulation = useRef<ReturnType<typeof startRtls>>(null);

  useEffect(() => {
    if (!live.current) return;
    const rtls = startRtls(live.current);
    simulation.current = rtls;
    return () => rtls.dispose();
  }, []);

  useEffect(() => {
    const rtls = simulation.current;
    if (!live.current || !rtls) return;
    rtls.animate(animate);
    if (animate) return whileVisible(live.current, (now, elapsed) => rtls.tick(now, elapsed));
  }, [animate]);

  useEffect(() => {
    const number = new Intl.NumberFormat(i18n.language, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    simulation.current?.formatWith((value) => number.format(value));
  }, [i18n.language]);

  return (
    <article id="rtls" className="project rtls" aria-labelledby="rtls-title" tabIndex={-1}>
      <div className="wrap">
        <div className="project-copy">
          <h3 id="rtls-title">RTLS</h3>
          <p>{t('home.projects.rtls')}</p>
        </div>
        <div ref={live} className="rtls-live">
          <div>
            <div className="plan">
              <svg viewBox={`0 0 ${ROOM.width} ${ROOM.depth}`} aria-hidden="true">
                {ANCHORS.map(({ x, y }, index) => (
                  <circle key={index} className="range" cx={x} cy={y} />
                ))}
                {ANCHORS.map(({ x, y }, index) => (
                  <line key={index} className="ray" x1={x} y1={y} x2={START.x} y2={START.y} />
                ))}
                <polyline className="trail" />
                {ANCHORS.map(({ x, y }, index) => {
                  const isLeft = x < ROOM.width / 2;
                  return (
                    <g key={index}>
                      <rect
                        className="anchor"
                        x={x - ANCHOR_SIZE / 2}
                        y={y - ANCHOR_SIZE / 2}
                        width={ANCHOR_SIZE}
                        height={ANCHOR_SIZE}
                        transform={`rotate(45 ${x} ${y})`}
                      />
                      <text
                        x={isLeft ? x + 0.36 : x - 0.36}
                        y={y + 0.13}
                        textAnchor={isLeft ? 'start' : 'end'}
                      >
                        A{index}
                      </text>
                    </g>
                  );
                })}
                <circle className="estimate-halo" cx={START.x} cy={START.y} r="0.34" />
                <circle className="estimate" cx={START.x} cy={START.y} r="0.13" />
              </svg>
              <span
                className="tag-handle"
                role="slider"
                tabIndex={0}
                aria-label={t('home.rtls.tag')}
                aria-valuemin={0}
                aria-valuemax={ROOM.width}
                aria-valuenow={START.x}
                aria-describedby="rtls-hint"
              />
            </div>
            <p className="plan-hint" id="rtls-hint">
              {t('home.rtls.hint')}
            </p>
          </div>
          <dl className="readout">
            {ANCHORS.map((_, index) => (
              <div key={index}>
                <dt>
                  {t('home.rtls.anchor')} A{index}
                </dt>
                <dd data-anchor />
              </div>
            ))}
            <div>
              <dt>{t('home.rtls.estimate')}</dt>
              <dd data-estimate />
            </div>
            <div>
              <dt>{t('home.rtls.error')}</dt>
              <dd data-error />
            </div>
          </dl>
        </div>
        <div className="rtls-foot">
          <img
            src="/projects/rtls.jpg"
            width="1440"
            height="960"
            alt={t('home.projects.alt.rtls')}
            loading="lazy"
          />
          <div>
            <Facts
              items={[
                [t('home.projects.stack'), 'Python · FastAPI · React'],
                [t('home.projects.transport'), 'MQTT · WebSocket'],
                [
                  t('home.projects.engine'),
                  <a key="engine" href={BACKEND}>
                    rtls-backend
                  </a>,
                ],
              ]}
            />
            <a className="button light" href={FRONTEND}>
              {t('home.projects.onGitHub', { name: 'RTLS' })}
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
