import { clamp, lerp } from './sky';

type Point = { x: number; y: number };
type Reading = { position: Point; ranges: number[] };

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
const WRITE_EVERY_MS = 200;
const TRACE_EVERY_MS = 45;
const TRAIL_LENGTH = 90;
const FOLLOW_SPEED = 9;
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

function createPlanView(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d');
  let scale = 1;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio, 2);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    scale = canvas.width / ROOM.width;
  }

  function circle(point: Point, radius: number) {
    context?.beginPath();
    context?.arc(point.x, point.y, Math.max(0, radius), 0, Math.PI * 2);
  }

  function draw({ position, ranges, trail }: Reading & { trail: Point[] }) {
    if (!context) return;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.scale(scale, scale);

    context.lineWidth = 0.02;
    context.strokeStyle = 'rgb(242 245 255 / 0.34)';
    ANCHORS.forEach((anchor, index) => {
      circle(anchor, ranges[index] ?? 0);
      context.stroke();
    });

    context.strokeStyle = 'rgb(242 245 255 / 0.6)';
    context.setLineDash([0.1, 0.1]);
    context.beginPath();
    ANCHORS.forEach((anchor) => {
      context.moveTo(anchor.x, anchor.y);
      context.lineTo(position.x, position.y);
    });
    context.stroke();
    context.setLineDash([]);

    context.strokeStyle = '#ffd166';
    context.lineWidth = 0.05;
    context.lineCap = 'round';
    const path = [...trail, position];
    path.slice(1).forEach((point, index) => {
      const from = path[index] ?? point;
      context.globalAlpha = (index + 1) / path.length;
      context.beginPath();
      context.moveTo(from.x, from.y);
      context.lineTo(point.x, point.y);
      context.stroke();
    });
    context.globalAlpha = 1;

    context.fillStyle = 'rgb(255 209 102 / 0.24)';
    circle(position, 0.34);
    context.fill();
    context.fillStyle = '#ffd166';
    circle(position, 0.13);
    context.fill();
  }

  return { resize, draw };
}

export function startRtls(root: HTMLElement) {
  const all = <T extends Element>(selector: string) => [...root.querySelectorAll<T>(selector)];
  const [plan] = all<SVGSVGElement>('.plan svg');
  const [canvas] = all<HTMLCanvasElement>('.plan canvas');
  const [handle] = all<HTMLElement>('.tag-handle');
  const distanceOutputs = all('[data-anchor]');
  const [estimateOutput] = all('[data-estimate]');
  const [errorOutput] = all('[data-error]');
  if (!plan || !canvas || !handle) throw new Error('Missing RTLS floor plan');

  const view = createPlanView(canvas);
  const listeners = new AbortController();
  const { signal } = listeners;
  const tag = { ...START };
  let measured: Reading = { position: { ...START }, ranges: [] };
  let shown = measured;
  let trail: Point[] = [];
  let isAnimated = false;
  let isManual = false;
  let isDragging = false;
  let walked = 0;
  let sampledAt = 0;
  let writtenAt = 0;
  let tracedAt = 0;
  let format = (value: number) => value.toFixed(2);

  function placeHandle() {
    if (!handle || !canvas) return;
    const scale = canvas.clientWidth / ROOM.width;
    handle.style.transform = `translate(${tag.x * scale}px, ${tag.y * scale}px)`;
  }

  function describeHandle() {
    handle?.setAttribute('aria-valuetext', `${format(tag.x)} m, ${format(tag.y)} m`);
    handle?.setAttribute('aria-valuenow', tag.x.toFixed(2));
  }

  function sample() {
    const ranges = ANCHORS.map((anchor, index) => {
      const range = Math.hypot(tag.x - anchor.x, tag.y - anchor.y) + gaussian() * NOISE_IN_METRES;
      return lerp(measured.ranges[index] ?? range, range, 0.55);
    });
    const { position } = measured;
    const solution = trilaterate(ranges, position);
    measured = {
      ranges,
      position: { x: lerp(position.x, solution.x, 0.6), y: lerp(position.y, solution.y, 0.6) },
    };
  }

  function write() {
    const { position, ranges } = measured;
    distanceOutputs.forEach((output, index) => {
      output.textContent = `${format(ranges[index] ?? 0)} m`;
    });
    if (estimateOutput)
      estimateOutput.textContent = `${format(position.x)} · ${format(position.y)} m`;
    if (errorOutput) {
      const error = Math.hypot(position.x - tag.x, position.y - tag.y);
      errorOutput.textContent = `${Math.round(error * 100)} cm`;
    }
    describeHandle();
  }

  function settle() {
    for (let i = 0; i < 12; i += 1) sample();
    shown = measured;
    trail = [];
    write();
    view.draw({ ...shown, trail });
  }

  function moveTo(x: number, y: number) {
    tag.x = clamp(x, WALL_MARGIN, ROOM.width - WALL_MARGIN);
    tag.y = clamp(y, WALL_MARGIN, ROOM.depth - WALL_MARGIN);
    placeHandle();
    describeHandle();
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

  const sizeObserver = new ResizeObserver(() => {
    view.resize();
    placeHandle();
    view.draw({ ...shown, trail });
  });
  sizeObserver.observe(canvas);
  view.resize();
  placeHandle();
  settle();

  return {
    animate(next: boolean) {
      isAnimated = next;
      if (!next) settle();
    },
    formatWith(next: typeof format) {
      format = next;
      write();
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
      const follow = 1 - Math.exp(-secondsElapsed * FOLLOW_SPEED);
      const { position, ranges } = measured;
      shown = {
        position: {
          x: lerp(shown.position.x, position.x, follow),
          y: lerp(shown.position.y, position.y, follow),
        },
        ranges: ranges.map((range, index) => lerp(shown.ranges[index] ?? range, range, follow)),
      };
      if (now - tracedAt > TRACE_EVERY_MS) {
        tracedAt = now;
        trail = [...trail.slice(1 - TRAIL_LENGTH), shown.position];
      }
      if (now - writtenAt > WRITE_EVERY_MS) {
        writtenAt = now;
        write();
      }
      view.draw({ ...shown, trail });
    },
    dispose() {
      sizeObserver.disconnect();
      listeners.abort();
    },
  };
}
