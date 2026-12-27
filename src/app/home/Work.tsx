import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { isStacked, useMotionAllowed } from '../browser';
import { createDots } from '../scene/dots';
import { smooth } from '../scene/sky';
import { whileVisible } from '../scene/whileVisible';
import { Facts } from './Facts';

const CASES = [
  ['backend', 'Spring Modulith · Clean Architecture · CQRS'],
  ['nextjs', 'Next.js · React · TypeScript · Playwright'],
  ['statements', 'SQL · PostgreSQL'],
  ['quality', 'JUnit 5 · Mockito · Testcontainers · Husky'],
] as const;

function readingProgress(cases: Element[]) {
  const line = innerHeight * (isStacked() ? 0.74 : 0.5);
  const centers = cases.map((item) => {
    const box = item.getBoundingClientRect();
    return box.top + box.height / 2;
  });
  const first = centers[0] ?? 0;
  if (line <= first) {
    return smooth(line, first - innerHeight * 0.62, first - innerHeight * 0.06);
  }
  for (let index = 0; index < centers.length - 1; index += 1) {
    const from = centers[index] ?? 0;
    const to = centers[index + 1] ?? 0;
    if (line <= to) return index + 1 + smooth((line - from) / (to - from), 0.22, 0.78);
  }
  return centers.length;
}

export function Work() {
  const { t } = useTranslation();
  const animate = useMotionAllowed();
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tests = t('home.work.tests');
  const format = t('home.work.format');

  useEffect(() => {
    if (!stage.current || !canvas.current) return;
    const cases = [...stage.current.querySelectorAll('.cases li')];
    const dots = createDots(canvas.current, {
      states: ['tangle', 'modules', 'layout', 'pages', 'gates'],
      gateLabels: [tests, format],
      animate,
    });
    let progress = readingProgress(cases);
    let time = 0;
    const stop = whileVisible(stage.current, (_now, elapsed) => {
      const target = readingProgress(cases);
      time += elapsed;
      progress = animate
        ? progress + (target - progress) * (1 - Math.exp(-elapsed * 9))
        : Math.round(target);
      dots.draw(progress, time);
    });
    return () => {
      stop();
      dots.dispose();
    };
  }, [animate, tests, format]);

  return (
    <section id="experiencia" className="work" aria-labelledby="work-title" tabIndex={-1}>
      <div className="wrap work-head">
        <h2 id="work-title">{t('home.work.title')}</h2>
        <p>{t('home.work.introduction')}</p>
        <Facts
          items={[
            [t('home.work.role'), 'Software Developer'],
            [t('home.work.since'), '2025'],
            ['Backend', 'Java 21/25 · Spring Boot'],
            ['Frontend', 'React · Next.js · TypeScript'],
          ]}
        />
      </div>
      <div ref={stage} className="wrap work-stage">
        <div className="work-figure">
          <canvas ref={canvas} role="img" aria-label={t('home.work.figure')} />
        </div>
        <ol className="cases">
          {CASES.map(([id, stack]) => (
            <li key={id}>
              <h3>{t(`home.work.${id}.title`)}</h3>
              <p>{t(`home.work.${id}.description`)}</p>
              <p className="stack">{stack}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
