import { clamp } from './sky';

type Point = { x: number; y: number };

export const ROOM = { width: 13.95, depth: 5.86 };
export const ANCHORS: Point[] = [
  { x: 0.5, y: 0.5 },
  { x: 13.45, y: 0.5 },
  { x: 0.5, y: 5.36 },
  { x: 13.45, y: 5.36 },
];
export const START: Point = { x: 4.6, y: 3.4 };

const WALK: Point[] = [
  { x: 2.2, y: 4.4 },
  { x: 3.8, y: 2.2 },
  { x: 6.4, y: 1.6 },
  { x: 8.2, y: 3.6 },
  { x: 11, y: 4.2 },
  { x: 12, y: 2.2 },
  { x: 8.6, y: 2.4 },
  { x: 5, y: 4 },
];
const NOISE_IN_METRES = 0.11;
const SAMPLE_EVERY_MS = 90;
const TRAIL_LENGTH = 46;
const WALL_MARGIN = 0.25;

function gaussian() {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
}

export function trilaterate(distances: number[], guess: Point): Point {
  let { x, y } = guess;
  for (let step = 0; step < 8; step += 1) {
    let [a, b, c, u, v] = [0, 0, 0, 0, 0];
    ANCHORS.forEach((anchor, index) => {
      const dx = x - anchor.x;
      const dy = y - anchor.y;
      const range = Math.hypot(dx, dy) || 0.001;
      const residual = (distances[index] ?? range) - range;
      const jx = dx / range;
      const jy = dy / range;
      a += jx * jx;
      b += jx * jy;
      c += jy * jy;
      u += jx * residual;
      v += jy * residual;
    });
    const determinant = a * c - b * b;
    if (Math.abs(determinant) < 1e-9) break;
    x += (c * u - b * v) / determinant;
    y += (a * v - b * u) / determinant;
  }
  return { x, y };
}

export function startRtls(root: HTMLElement) {
  const all = <T extends Element>(selector: string) => [...root.querySelectorAll<T>(selector)];
  const [plan] = all<SVGSVGElement>('.plan svg');
  const [handle] = all<HTMLElement>('.tag-handle');
  const circles = all('.range');
  const rays = all('.ray');
  const marks = all('.estimate, .estimate-halo');
  const [trail] = all('.trail');
  const distanceOutputs = all('[data-anchor]');
  const [estimateOutput] = all('[data-estimate]');
  const [errorOutput] = all('[data-error]');
  if (!plan || !handle) throw new Error('Missing RTLS floor plan');

  const listeners = new AbortController();
  const { signal } = listeners;
  const tag = { ...START };
  let estimate = { ...START };
  let distances: number[] = [];
  let history: string[] = [];
  let isAnimated = false;
  let isManual = false;
  let isDragging = false;
  let walked = 0;
  let sampledAt = 0;
  let format = (value: number) => value.toFixed(2);

  function placeHandle() {
    if (!handle) return;
    handle.style.left = `${(tag.x / ROOM.width) * 100}%`;
    handle.style.top = `${(tag.y / ROOM.depth) * 100}%`;
    handle.setAttribute('aria-valuetext', `${format(tag.x)} m, ${format(tag.y)} m`);
    handle.setAttribute('aria-valuenow', tag.x.toFixed(2));
  }

  function sample() {
    distances = ANCHORS.map((anchor, index) => {
      const measured =
        Math.hypot(tag.x - anchor.x, tag.y - anchor.y) + gaussian() * NOISE_IN_METRES;
      const last = distances[index] ?? measured;
      return last + (measured - last) * 0.55;
    });
    const solution = trilaterate(distances, estimate);
    estimate = {
      x: estimate.x + (solution.x - estimate.x) * 0.6,
      y: estimate.y + (solution.y - estimate.y) * 0.6,
    };
    const x = estimate.x.toFixed(3);
    const y = estimate.y.toFixed(3);
    history = [...history.slice(-TRAIL_LENGTH), `${x},${y}`];
    trail?.setAttribute('points', history.join(' '));
    distances.forEach((distance, index) => {
      circles[index]?.setAttribute('r', distance.toFixed(3));
      const output = distanceOutputs[index];
      if (output) output.textContent = `${format(distance)} m`;
    });
    rays.forEach((ray) => {
      ray.setAttribute('x2', x);
      ray.setAttribute('y2', y);
    });
    marks.forEach((mark) => {
      mark.setAttribute('cx', x);
      mark.setAttribute('cy', y);
    });
    const error = Math.hypot(estimate.x - tag.x, estimate.y - tag.y);
    if (estimateOutput)
      estimateOutput.textContent = `${format(estimate.x)} · ${format(estimate.y)} m`;
    if (errorOutput) errorOutput.textContent = `${Math.round(error * 100)} cm`;
  }

  function settle() {
    for (let i = 0; i < 12; i += 1) sample();
    history = history.slice(-1);
  }

  function moveTo(x: number, y: number) {
    tag.x = clamp(x, WALL_MARGIN, ROOM.width - WALL_MARGIN);
    tag.y = clamp(y, WALL_MARGIN, ROOM.depth - WALL_MARGIN);
    placeHandle();
    if (!isAnimated) settle();
  }

  function moveToPointer({ clientX, clientY }: MouseEvent) {
    if (!plan) return;
    const box = plan.getBoundingClientRect();
    moveTo(
      ((clientX - box.left) / box.width) * ROOM.width,
      ((clientY - box.top) / box.height) * ROOM.depth,
    );
  }

  handle.addEventListener(
    'pointerdown',
    (event) => {
      isManual = true;
      isDragging = true;
      handle.setPointerCapture(event.pointerId);
    },
    { signal },
  );
  handle.addEventListener(
    'pointermove',
    (event) => {
      if (!isDragging) return;
      moveToPointer(event);
    },
    { signal },
  );
  plan.addEventListener(
    'click',
    (event) => {
      isManual = true;
      moveToPointer(event);
    },
    { signal },
  );
  handle.addEventListener('focus', () => (isManual = true), { signal });
  for (const name of ['pointerup', 'pointercancel'] as const) {
    handle.addEventListener(name, () => (isDragging = false), { signal });
  }
  handle.addEventListener(
    'keydown',
    (event) => {
      const step = event.shiftKey ? 1 : 0.3;
      const change = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
        Home: [-ROOM.width, 0],
        End: [ROOM.width, 0],
      }[event.key];
      if (!change) return;
      event.preventDefault();
      isManual = true;
      moveTo(tag.x + (change[0] ?? 0), tag.y + (change[1] ?? 0));
    },
    { signal },
  );

  placeHandle();
  settle();

  return {
    animate(next: boolean) {
      isAnimated = next;
      if (!next) settle();
    },
    formatWith(next: typeof format) {
      format = next;
      placeHandle();
      sample();
    },
    tick(now: number, secondsElapsed: number) {
      if (!isManual) {
        walked = (walked + secondsElapsed * 0.16) % WALK.length;
        const index = Math.floor(walked);
        const amount = walked - index;
        const eased = amount * amount * (3 - 2 * amount);
        const from = WALK[index] ?? START;
        const to = WALK[(index + 1) % WALK.length] ?? START;
        tag.x = from.x + (to.x - from.x) * eased;
        tag.y = from.y + (to.y - from.y) * eased;
        placeHandle();
      }
      if (now - sampledAt > SAMPLE_EVERY_MS) {
        sampledAt = now;
        sample();
      }
    },
    dispose: () => listeners.abort(),
  };
}
