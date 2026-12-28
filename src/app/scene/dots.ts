import { clamp, lerp, smooth } from './sky';

type DotState = 'tangle' | 'modules' | 'layout' | 'pages' | 'gates' | 'scatter' | 'groups';

type Dot = { x: number; y: number; size: number; tone: number; alpha: number; page: number };
type Seed = [number, number, number, number];
type Box = { x: number; y: number; w: number; h: number };
type Colors = { text: string; accent: string; danger: string };
type Place = (index: number, seed: Seed, time: number) => Dot;

const COUNT = 840;
const STILL_TIME = 3.2;
const ALPHA_STEPS = 20;
const GATES = [0.36, 0.64] as const;
const LANES = 13;
const GROUP_COLORS = ['#9aa8ff', '#7ee2b8', '#ffd166', '#ff9ecf', '#8fd3ff'];
const TONE = { text: 0, accent: 1, danger: 2, group: 3 };

function seededRandom(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

const next = seededRandom(41);
const seeds = Array.from({ length: COUNT }, (): Seed => [next(), next(), next(), next()]);

function pointInTangle([a, b, c]: Seed) {
  const radius = 0.4 * Math.sqrt(a) * (0.72 + c * 0.4);
  const angle = b * Math.PI * 2;
  return { x: 0.5 + Math.cos(angle) * radius, y: 0.5 + Math.sin(angle) * radius * 0.92 };
}

const strands = Array.from({ length: 120 }, () => {
  const pick = () => seeds[Math.floor(next() * COUNT)] ?? [0, 0, 0, 0];
  return { from: pointInTangle(pick()), to: pointInTangle(pick()), bend: next() };
});

const modules = Array.from({ length: 6 }, (_, index): Box => ({
  x: 0.06 + (index % 3) * 0.315,
  y: 0.18 + Math.floor(index / 3) * 0.36,
  w: 0.25,
  h: 0.26,
}));
const events = (
  [
    [0, 1],
    [1, 2],
    [0, 3],
    [4, 1],
    [4, 5],
  ] as const
).flatMap(([from, to]) => {
  const source = modules[from];
  const target = modules[to];
  if (!source || !target) return [];
  const isVertical = Math.abs(source.x - target.x) < 0.01;
  const isForward = isVertical ? source.y < target.y : source.x < target.x;
  const [start, end] = isForward ? [source, target] : [target, source];
  return {
    isForward,
    x1: isVertical ? start.x + start.w / 2 : start.x + start.w,
    y1: isVertical ? start.y + start.h : start.y + start.h / 2,
    x2: isVertical ? end.x + end.w / 2 : end.x,
    y2: isVertical ? end.y : end.y + end.h / 2,
  };
});

const interfaceBlocks: [x: number, y: number, w: number, h: number, tone: number][] = [
  [0.1, 0.2, 0.09, 0.02, TONE.accent],
  [0.62, 0.2, 0.28, 0.02, TONE.text],
  [0.1, 0.31, 0.13, 0.02, TONE.text],
  [0.1, 0.37, 0.13, 0.02, TONE.accent],
  [0.1, 0.43, 0.13, 0.02, TONE.text],
  [0.1, 0.49, 0.13, 0.02, TONE.text],
  [0.31, 0.31, 0.36, 0.04, TONE.text],
  [0.76, 0.31, 0.14, 0.04, TONE.accent],
  [0.31, 0.42, 0.17, 0.14, TONE.text],
  [0.52, 0.42, 0.17, 0.14, TONE.text],
  [0.73, 0.42, 0.17, 0.14, TONE.text],
  [0.31, 0.63, 0.59, 0.02, TONE.text],
  [0.31, 0.69, 0.59, 0.02, TONE.text],
  [0.31, 0.75, 0.42, 0.02, TONE.text],
];
const interfacePoints = interfaceBlocks.flatMap(([x, y, w, h, tone]) => {
  const points: { x: number; y: number; tone: number }[] = [];
  const step = 0.0172;
  for (let py = y; py <= y + h + 0.001; py += step) {
    for (let px = x; px <= x + w + 0.001; px += step) points.push({ x: px, y: py, tone });
  }
  return points;
});

const groupCenters = [
  { x: 0.22, y: 0.3 },
  { x: 0.52, y: 0.2 },
  { x: 0.8, y: 0.34 },
  { x: 0.32, y: 0.72 },
  { x: 0.7, y: 0.74 },
];

const places: Record<DotState, Place> = {
  tangle: (_, seed, time) => {
    const { x, y } = pointInTangle(seed);
    return {
      x: x + Math.sin(time * 0.6 + seed[3] * 20) * 0.006,
      y: y + Math.cos(time * 0.5 + seed[2] * 20) * 0.006,
      size: 0.6 + seed[3] * 0.7,
      tone: TONE.text,
      alpha: 0.75,
      page: 0,
    };
  },
  modules: (index) => {
    const box = modules[index % modules.length] ?? { x: 0, y: 0, w: 0, h: 0 };
    const slot = Math.floor(index / modules.length);
    return {
      x: box.x + 0.028 + (slot % 14) * ((box.w - 0.056) / 13),
      y: box.y + 0.036 + Math.floor(slot / 14) * ((box.h - 0.072) / 9),
      size: 0.8,
      tone: TONE.text,
      alpha: 0.85,
      page: 0,
    };
  },
  layout: (index) => {
    const point = interfacePoints[Math.floor((index * interfacePoints.length) / COUNT)];
    return { x: 0, y: 0, tone: TONE.text, ...point, size: 1, alpha: 0.9, page: 0 };
  },
  pages: (index, seed, time) => {
    const x = 0.08 + (index % 30) * (0.84 / 29);
    const y = 0.1 + Math.floor(index / 30) * (0.8 / 27);
    const wave = (time * 0.16 + 0.15) % 1.5;
    const distance = wave - (x * 0.8 + y * 0.2 + seed[0] * 0.08);
    const sent = smooth(distance, 0, 0.1);
    const crest = Math.exp(-((distance - 0.05) ** 2) / 0.003);
    return {
      x,
      y: y - crest * 0.02,
      size: 0.95 + crest * 0.7,
      tone: sent * (1 - smooth(wave, 1.32, 1.5)) > 0.5 ? TONE.accent : TONE.text,
      alpha: 0.55 + sent * 0.45,
      page: 1,
    };
  },
  gates: (index, seed, time) => {
    const phase = (seed[0] + time * 0.045 * (0.8 + seed[2] * 0.4)) % 1;
    const gate = index % 11 === 0 ? (index % 2 ? GATES[1] : GATES[0]) : 2;
    const isStopped = phase > gate - 0.02;
    const presence = isStopped ? 1 - smooth(phase, gate + 0.12, gate + 0.3) : 0.8;
    return {
      x: 0.04 + Math.min(phase, gate - 0.02) * 0.92,
      y: 0.17 + Math.floor(seed[1] * LANES) * (0.66 / (LANES - 1)),
      size: isStopped ? 1.5 : 0.85,
      tone: isStopped ? TONE.danger : phase > GATES[1] ? TONE.accent : TONE.text,
      alpha: presence * smooth(phase, 0, 0.05) * smooth(1 - phase, 0, 0.05),
      page: 0,
    };
  },
  scatter: (_, seed, time) => ({
    x: 0.05 + seed[0] * 0.9 + Math.sin(time * 0.3 + seed[3] * 20) * 0.006,
    y: 0.06 + seed[1] * 0.88 + Math.cos(time * 0.3 + seed[3] * 20) * 0.006,
    size: 0.85,
    tone: TONE.text,
    alpha: 0.6,
    page: 0,
  }),
  groups: (_, seed, time) => {
    const group = Math.floor(seed[2] * groupCenters.length);
    const center = groupCenters[group] ?? { x: 0.5, y: 0.5 };
    const radius = Math.sqrt(seed[0]) * (0.09 + (group % 3) * 0.025);
    const angle = seed[1] * Math.PI * 2 + time * 0.05;
    return {
      x: center.x + Math.cos(angle) * radius * 0.9,
      y: center.y + Math.sin(angle) * radius * 1.25 + Math.sin(time * 0.4 + seed[3] * 9) * 0.004,
      size: 0.95,
      tone: TONE.group + group,
      alpha: 0.95,
      page: 0,
    };
  },
};

function toneColor(tone: number, colors: Colors) {
  if (tone >= TONE.group) return GROUP_COLORS[tone - TONE.group] ?? colors.text;
  if (tone === TONE.danger) return colors.danger;
  return tone === TONE.accent ? colors.accent : colors.text;
}

export function createDots(
  canvas: HTMLCanvasElement,
  {
    states,
    gateLabels = [],
    fill = false,
    animate,
  }: { states: DotState[]; gateLabels?: string[]; fill?: boolean; animate: boolean },
) {
  const context = canvas.getContext('2d');
  if (!context) return { draw: () => {}, dispose: () => {} };
  const pen = context;
  const style = getComputedStyle(canvas);
  let width = 0;
  let height = 0;
  let side = 0;
  let lastStill = '';

  function resize() {
    const box = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio, 2);
    width = box.width;
    height = box.height;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    side = fill ? width : Math.min(width, height);
  }

  const px = (x: number) => (width - side) / 2 + x * side;
  const py = (y: number) => (fill ? y * height : (height - side) / 2 + y * side);

  const outlines: Partial<
    Record<DotState, (weight: number, time: number, colors: Colors) => void>
  > = {
    tangle(weight, _time, colors) {
      pen.lineWidth = 1;
      pen.globalAlpha = 0.34 * weight;
      pen.strokeStyle = colors.text;
      pen.beginPath();
      strands.forEach(({ from, to, bend }) => {
        pen.moveTo(px(from.x), py(from.y));
        pen.quadraticCurveTo(
          px((from.x + to.x) / 2 + (bend - 0.5) * 0.5),
          py((from.y + to.y) / 2 + (0.5 - bend) * 0.5),
          px(to.x),
          py(to.y),
        );
      });
      pen.stroke();
    },
    modules(weight, time, colors) {
      pen.lineWidth = 1;
      pen.globalAlpha = weight * 0.6;
      pen.strokeStyle = colors.text;
      modules.forEach(({ x, y, w, h }) => {
        pen.beginPath();
        pen.roundRect(px(x), py(y), w * side, h * side, side * 0.022);
        pen.stroke();
      });
      pen.lineWidth = 1.5;
      pen.globalAlpha = weight;
      pen.strokeStyle = colors.accent;
      pen.fillStyle = colors.accent;
      events.forEach(({ x1, y1, x2, y2, isForward }, index) => {
        pen.beginPath();
        pen.moveTo(px(x1), py(y1));
        pen.lineTo(px(x2), py(y2));
        pen.stroke();
        const step = (time * 0.7 + index * 0.31) % 1;
        const travel = isForward ? step : 1 - step;
        pen.beginPath();
        pen.arc(px(lerp(x1, x2, travel)), py(lerp(y1, y2, travel)), side * 0.008, 0, Math.PI * 2);
        pen.fill();
      });
    },
    layout(weight, _time, colors) {
      pen.lineWidth = 1;
      pen.globalAlpha = weight * 0.6;
      pen.strokeStyle = colors.text;
      pen.beginPath();
      pen.roundRect(px(0.05), py(0.13), side * 0.9, side * 0.7, side * 0.022);
      pen.moveTo(px(0.05), py(0.265));
      pen.lineTo(px(0.95), py(0.265));
      pen.moveTo(px(0.27), py(0.265));
      pen.lineTo(px(0.27), py(0.83));
      pen.stroke();
    },
    gates(weight, _time, colors) {
      pen.globalAlpha = weight;
      pen.fillStyle = colors.text;
      pen.strokeStyle = colors.text;
      pen.lineWidth = 2;
      pen.font = `500 ${Math.max(13, side * 0.026)}px "Mona Sans Variable", sans-serif`;
      pen.textAlign = 'center';
      GATES.forEach((gate, index) => {
        const x = px(0.04 + gate * 0.92);
        pen.beginPath();
        pen.moveTo(x, py(0.11));
        pen.lineTo(x, py(0.89));
        pen.stroke();
        pen.fillText(gateLabels[index] ?? '', x, py(0.075));
      });
      pen.fillText('main', px(0.9), py(0.075));
    },
  };

  function draw(progress: number, time: number) {
    const colors = {
      text: style.getPropertyValue('--figure'),
      accent: style.getPropertyValue('--accent'),
      danger: style.getPropertyValue('--danger'),
    };
    const still = [progress, width, height, colors.text].join();
    if (!animate && still === lastStill) return;
    lastStill = still;
    const index = clamp(Math.floor(progress), 0, states.length - 2);
    const amount = clamp(progress - index, 0, 1);
    const first = states[index] ?? 'tangle';
    const second = states[index + 1] ?? first;
    const drawTime = animate ? time : STILL_TIME;
    const unit = Math.max(1.25, Math.min(side, 760) * 0.0046);
    const fading = 1 - smooth(amount, 0, 0.45);
    const rising = smooth(amount, 0.6, 1);

    pen.clearRect(0, 0, width, height);
    if (fading > 0.01) outlines[first]?.(fading, drawTime, colors);
    if (rising > 0.01) outlines[second]?.(rising, drawTime, colors);

    const batches = new Map<string, { alpha: number; color: string; path: Path2D }>();
    seeds.forEach((seed, dot) => {
      const from = places[first](dot, seed, drawTime);
      const to = places[second](dot, seed, drawTime);
      const delay = seed[2] * 0.4;
      const local = smooth(amount, delay, delay + 0.6);
      const swirl = Math.sin(local * Math.PI) * (seed[1] - 0.5) * 0.16;
      const x = px(lerp(from.x, to.x, local) + swirl);
      const y = py(lerp(from.y, to.y, local) - swirl * 0.6);
      const size = lerp(from.size, to.size, local) * unit;
      const alpha = Math.round(lerp(from.alpha, to.alpha, local) * ALPHA_STEPS) / ALPHA_STEPS;
      const color = toneColor((local < 0.5 ? from : to).tone, colors);
      const key = `${color} ${alpha}`;
      const batch = batches.get(key) ?? { alpha, color, path: new Path2D() };
      batches.set(key, batch);
      if (lerp(from.page, to.page, local) > 0.5) {
        batch.path.rect(x - size, y - size * 1.3, size * 2, size * 2.6);
      } else {
        batch.path.moveTo(x + size, y);
        batch.path.arc(x, y, size, 0, Math.PI * 2);
      }
    });
    batches.forEach(({ alpha, color, path }) => {
      pen.globalAlpha = alpha;
      pen.fillStyle = color;
      pen.fill(path);
    });
    pen.globalAlpha = 1;
  }

  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  return { draw, dispose: () => observer.disconnect() };
}
