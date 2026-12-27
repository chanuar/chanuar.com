import * as THREE from 'three';
import type { ProjectId } from '../projectIds';
import { release, sheet, slab, stoneMesh, studio } from './models';
import { nextQuality, STILL } from './quality';
import { clamp, lerp, sunAt } from './sky';
import {
  type DeskLabels,
  ROUTE,
  blueprint,
  grain,
  receipt,
  skinCard,
  sleeve,
  taskbar,
  vinyl,
  windowLight,
} from './textures';
import { whileVisible } from './whileVisible';

type ObjectId = ProjectId | 'stone';
type Placement = { x: number; z: number; turn: number; scale: number };
type DeskObject = {
  id: ObjectId;
  group: THREE.Group;
  lift: THREE.Group;
  target: THREE.Vector3;
  raise: number;
  tiltX: number;
  tiltZ: number;
};
type Drag = {
  object: DeskObject;
  isTouch: boolean;
  offsetX: number;
  offsetZ: number;
  startX: number;
  startY: number;
};
type DeskOptions = {
  canvas: HTMLCanvasElement;
  labels: DeskLabels;
  contentBottom: () => number;
  onSelect: (id: ProjectId) => void;
  onHover: (id: ProjectId | null) => void;
  onFrame: (anchorOf: (id: ProjectId) => { x: number; y: number }) => void;
  onLost: () => void;
};

export type Desk = Awaited<ReturnType<typeof createDesk>>;

const HIGHEST_PIXEL_RATIO = 1.75;
const WARM_UP_MS = 800;
const QUALITY_CHECK_MS = 900;
const PAUSE_MS = 1000;
const LONGEST_COMPILE_MS = 1500;
const CLICK_TRAVEL = 6;

const LANDSCAPE: Record<ObjectId, Placement> = {
  sanriogang: { x: 1.4, z: -1.32, turn: 0.09, scale: 1 },
  menubox: { x: 4.35, z: -1.35, turn: -0.1, scale: 1 },
  'refined-windows': { x: 2.62, z: 0.2, turn: 0.05, scale: 1 },
  rtls: { x: 1.7, z: 1.5, turn: 0.05, scale: 1.04 },
  skinfolio: { x: 4.45, z: 1.55, turn: -0.14, scale: 1 },
  stone: { x: 3.22, z: 2.2, turn: 0.4, scale: 1 },
};

const PORTRAIT: Record<ObjectId, Placement> = {
  sanriogang: { x: -1.15, z: 1.75, turn: 0.09, scale: 1.05 },
  menubox: { x: 1.72, z: 2.1, turn: -0.09, scale: 1 },
  'refined-windows': { x: -0.6, z: 3.45, turn: 0.05, scale: 0.98 },
  rtls: { x: -0.72, z: 4.85, turn: 0.05, scale: 0.92 },
  skinfolio: { x: 1.85, z: 4.75, turn: -0.12, scale: 1 },
  stone: { x: 0.8, z: 5.6, turn: 0.4, scale: 0.8 },
};

const LANDSCAPE_LIMITS = { left: -4.6, right: 4.6, back: -2.2, front: 2.6 };
const PORTRAIT_LIMITS = { left: -2.2, right: 2.2, back: -3, front: 6 };

const SLEEVE_REACH = 1.4;

const REACH: Record<ProjectId, number> = {
  sanriogang: 1.42,
  menubox: 1.45,
  'refined-windows': 0.46,
  rtls: 1.08,
  skinfolio: 1,
};

const HEIGHTS: Record<ObjectId, number> = {
  sanriogang: 0.02,
  menubox: 0.015,
  'refined-windows': 0.11,
  rtls: 0.015,
  skinfolio: 0.02,
  stone: 0.24,
};

const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const nextTask = () => wait(0);

export async function createDesk({
  canvas,
  labels,
  contentBottom,
  onSelect,
  onHover,
  onFrame,
  onLost,
}: DeskOptions) {
  await Promise.all([
    document.fonts.load('400 40px "IBM Plex Mono"'),
    document.fonts.load('500 40px "IBM Plex Mono"'),
    document.fonts.load('600 40px "Mona Sans Variable"'),
  ]);
  const [sleeveMap, cardMap] = await Promise.all([sleeve(), skinCard()]);

  const container = canvas.parentElement ?? canvas;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  let quality = 1;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  const environment = studio(renderer);
  scene.environment = environment.texture;
  await nextTask();
  const camera = new THREE.PerspectiveCamera(28, 1, 1, 60);

  const paperGrain = grain();
  const deskGrain = grain();
  deskGrain.repeat.set(22, 22);

  const deskMaterial = new THREE.MeshStandardMaterial({
    roughness: 0.82,
    bumpMap: deskGrain,
    bumpScale: 0.35,
  });
  const top = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), deskMaterial);
  top.rotation.x = -Math.PI / 2;
  top.receiveShadow = true;
  scene.add(top);

  const paper = (map: THREE.Texture | null, options: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({
      map,
      roughness: 0.9,
      bumpMap: paperGrain,
      bumpScale: 0.4,
      side: THREE.DoubleSide,
      ...options,
    });

  const objects = new Map<ObjectId, DeskObject>();
  const add = (id: ObjectId, ...meshes: THREE.Mesh[]) => {
    const group = new THREE.Group();
    const lift = new THREE.Group();
    meshes.forEach((mesh) => {
      mesh.traverse((node) => {
        node.castShadow = node.userData.shadow !== false;
        node.receiveShadow = true;
        node.userData.id = id;
      });
      lift.add(mesh);
    });
    group.add(lift);
    scene.add(group);
    objects.set(id, {
      id,
      group,
      lift,
      target: new THREE.Vector3(),
      raise: 0,
      tiltX: 0,
      tiltZ: 0,
    });
  };

  const jacket = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.035, 2.35), [
    paper(null, { color: '#151515' }),
    paper(null, { color: '#151515' }),
    new THREE.MeshPhysicalMaterial({
      map: sleeveMap,
      roughness: 0.62,
      specularIntensity: 0.12,
    }),
    paper(null, { color: '#151515' }),
    paper(null, { color: '#151515' }),
    paper(null, { color: '#151515' }),
  ]);
  jacket.position.y = 0.02;
  const recordFace = new THREE.MeshPhysicalMaterial({
    map: vinyl(),
    roughness: 0.48,
    specularIntensity: 0.16,
  });
  const recordEdge = new THREE.MeshStandardMaterial({ color: '#0b0b0d', roughness: 0.4 });
  const record = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.018, 96), [
    recordEdge,
    recordFace,
    recordFace,
  ]);
  record.position.set(0.52, 0.012, 0);
  add('sanriogang', record, jacket);

  await nextTask();

  const ticketMaterial = paper(receipt(labels), { alphaTest: 0.5 });
  const ticket = new THREE.Mesh(
    sheet(1.12, 2.4, 4, 80, (u, v) => {
      const end = Math.max(0, v - 0.72) / 0.28;
      const start = Math.max(0, 0.16 - v) / 0.16;
      return end * end * 0.34 + start * start * 0.12 + Math.sin(v * 9) * 0.008;
    }),
    ticketMaterial,
  );
  add('menubox', ticket);

  const planMaterial = paper(blueprint(labels.zones));
  const plan = new THREE.Mesh(
    sheet(3.3, 1.65, 120, 40, (u, v) => {
      const fold = Math.abs(((u * 4) % 2) - 1);
      const cross = Math.abs(((v * 2) % 2) - 1);
      const corner = Math.max(0, u - 0.86) * Math.max(0, 0.3 - v) * 5;
      return (1 - fold) * 0.055 + (1 - cross) * 0.02 + corner;
    }),
    planMaterial,
  );
  const pin = new THREE.Mesh(
    new THREE.SphereGeometry(0.062, 32, 24),
    new THREE.MeshPhysicalMaterial({
      color: '#ffb629',
      roughness: 0.25,
      clearcoat: 1,
      emissive: '#ffb629',
      emissiveIntensity: 0.25,
    }),
  );
  const route = new THREE.CatmullRomCurve3(
    ROUTE.map(([u, v]) => new THREE.Vector3((u - 0.5) * 3.3, 0.11, (v - 0.5) * 1.65)),
    false,
    'catmullrom',
    0.1,
  );
  pin.userData.shadow = false;
  add('rtls', plan, pin);

  const cardBody = new THREE.Mesh(
    slab(1.1, 1.54, 0.022, 0.075, 0),
    new THREE.MeshStandardMaterial({ color: '#c9a35a', metalness: 0.85, roughness: 0.32 }),
  );
  const cardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.54).rotateX(-Math.PI / 2),
    new THREE.MeshPhysicalMaterial({
      map: cardMap,
      transparent: true,
      roughness: 0.3,
      metalness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      iridescence: 1,
      iridescenceIOR: 1.7,
      iridescenceThicknessMinimum: 180,
      iridescenceThicknessMaximum: 520,
    }),
  );
  cardFace.position.y = 0.026;
  cardFace.userData.shadow = false;
  add('skinfolio', cardBody, cardFace);

  await nextTask();

  const glass = new THREE.Mesh(
    slab(2.86, 0.4, 0.05, 0.2, 0.028),
    new THREE.MeshPhysicalMaterial({
      transparent: true,
      opacity: 0.34,
      roughness: 0.14,
      color: '#c9d4ff',
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    }),
  );
  const dock = new THREE.Mesh(
    new THREE.PlaneGeometry(2.86, 0.38).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: taskbar(), transparent: true, toneMapped: false }),
  );
  dock.position.y = 0.084;
  dock.userData.shadow = false;
  add('refined-windows', glass, dock);

  add('stone', stoneMesh());

  const ambient = new THREE.HemisphereLight('#ffffff', '#8f9bb5', 1);
  scene.add(ambient);

  const beam = windowLight();
  const sun = new THREE.SpotLight('#ffffff', 3, 0, 0.34, 0.15, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 6;
  sun.shadow.camera.far = 46;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.012;
  sun.shadow.radius = 2.6;
  sun.shadow.autoUpdate = false;
  sun.map = beam.texture;
  scene.add(sun, sun.target);

  const lamp = new THREE.SpotLight('#ffd6a6', 0, 0, 0.5, 0.95, 0);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.camera.near = 2;
  lamp.shadow.camera.far = 24;
  lamp.shadow.bias = -0.0005;
  lamp.shadow.normalBias = 0.012;
  lamp.shadow.radius = 4;
  lamp.shadow.autoUpdate = false;
  scene.add(lamp, lamp.target);

  const dayDesk = new THREE.Color('#d9e0eb');
  const nightDesk = new THREE.Color('#3b3f4d');
  const highSun = new THREE.Color('#fff6e8');
  const lowSun = new THREE.Color('#ff9f5a');
  const daySky = new THREE.Color('#e8f0ff');
  const nightSky = new THREE.Color('#b4bcd4');
  const moon = new THREE.Color('#7f97ff');

  let layout = LANDSCAPE;
  let limits = LANDSCAPE_LIMITS;
  const center = new THREE.Vector3();
  let animate = false;
  let sky = sunAt(12);
  let day = sky.daylight;

  function applyLight() {
    const altitude = (clamp(sky.altitude, 21, 64) * Math.PI) / 180;
    const azimuth = sky.swing * 1.15;
    sun.target.position.copy(center);
    sun.position
      .set(
        Math.sin(azimuth) * Math.cos(altitude),
        Math.sin(altitude),
        -Math.cos(azimuth) * Math.cos(altitude) * 0.8 - 0.12,
      )
      .normalize()
      .multiplyScalar(24)
      .add(center);
    sun.color
      .copy(highSun)
      .lerp(lowSun, sky.warmth)
      .lerp(moon, 1 - day);
    sun.intensity = lerp(0.9, 3.3, day);
    lamp.intensity = lerp(5.2, 0, day);
    lamp.position.set(center.x + 4.6, 8.2, center.z - 4.2);
    lamp.target.position.set(center.x + 1.9, 0, center.z + 0.2);
    ambient.intensity = lerp(1.05, 1.55, day);
    ambient.color.copy(nightSky).lerp(daySky, day);
    scene.environmentIntensity = lerp(0.16, 0.42, day);
    deskMaterial.color.copy(nightDesk).lerp(dayDesk, day);
    invalidate();
  }

  function light(hour: number) {
    sky = sunAt(hour);
    if (!animate) day = sky.daylight;
    applyLight();
  }

  function updatePixelRatio() {
    const ratio = Math.min(window.devicePixelRatio, HIGHEST_PIXEL_RATIO);
    renderer.setPixelRatio(ratio * (quality === STILL ? 1 : quality));
  }

  function resize() {
    const { width, height } = container.getBoundingClientRect();
    if (!width || !height) return;
    const aspect = width / height;
    const portrait = aspect < 0.95;
    layout = portrait ? PORTRAIT : LANDSCAPE;
    limits = portrait ? PORTRAIT_LIMITS : LANDSCAPE_LIMITS;
    updatePixelRatio();
    renderer.setSize(width, height, false);
    camera.aspect = aspect;
    if (portrait) {
      const distance = 2.95 / (Math.tan((camera.fov * Math.PI) / 360) * aspect);
      const direction = new THREE.Vector3(0, 0.9, 0.44).normalize().multiplyScalar(distance);
      center.set(0, 0, 0.9);
      camera.position.copy(direction).add(center);
      camera.lookAt(center);
    } else {
      const spread = clamp(1.6 / aspect, 0.86, 1.32);
      center.set(0, 0, 0);
      camera.position.set(0, 11.6 * spread, 7.1 * spread);
      camera.lookAt(0, 0, 0.12);
    }
    camera.updateProjectionMatrix();
    basePosition.copy(camera.position);
    objects.forEach((object, id) => {
      const place = layout[id];
      object.target.set(place.x, HEIGHTS[id], place.z);
      object.group.position.copy(object.target);
      object.group.rotation.y = place.turn;
      object.group.scale.setScalar(place.scale);
    });
    applyLight();
    camera.clearViewOffset();
    if (!portrait) return;
    camera.updateMatrixWorld();
    const { x, z, scale } = layout.sanriogang;
    const sleeveTop = (1 - projected.set(x, 0, z - SLEEVE_REACH * scale).project(camera).y) / 2;
    const overlap = contentBottom() - sleeveTop * height;
    if (overlap > 0) camera.setViewOffset(width, height, 0, -overlap, width, height);
  }

  const projected = new THREE.Vector3();
  const basePosition = new THREE.Vector3();
  const pointer = new THREE.Vector2(10, 10);
  const look = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  await nextTask();

  const listeners = new AbortController();
  const { signal } = listeners;
  let hovered: ObjectId | null = null;
  let focused: ObjectId | null = null;
  let drag: Drag | null = null;
  let clicked: ProjectId | null = null;
  let dirty = true;
  let last = performance.now();
  let clock = 0;
  let frameCount = 0;
  let measuredMs = -WARM_UP_MS;

  function invalidate() {
    dirty = true;
  }

  function toPointer(event: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      -((event.clientY - box.top) / box.height) * 2 + 1,
    );
    raycaster.setFromCamera(pointer, camera);
  }

  function pick() {
    const groups = [...objects.values()].map(({ group }) => group);
    const id = raycaster.intersectObjects(groups, true)[0]?.object.userData.id as
      ObjectId | undefined;
    return id ? (objects.get(id) ?? null) : null;
  }

  function setHovered(id: ObjectId | null) {
    if (id === hovered) return;
    hovered = id;
    canvas.style.cursor = id ? 'grab' : '';
    onHover(id === 'stone' ? null : id);
    invalidate();
  }

  canvas.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch') return;
      toPointer(event);
      if (!drag) setHovered(pick()?.id ?? null);
      else if (raycaster.ray.intersectPlane(floor, hit)) {
        drag.object.target.x = clamp(hit.x + drag.offsetX, limits.left, limits.right);
        drag.object.target.z = clamp(hit.z + drag.offsetZ, limits.back, limits.front);
      }
      invalidate();
    },
    { signal },
  );
  canvas.addEventListener(
    'pointerleave',
    () => {
      if (!drag) setHovered(null);
      pointer.set(0, 0);
    },
    { signal },
  );
  canvas.addEventListener(
    'pointerdown',
    (event) => {
      clicked = null;
      if (event.button !== 0) return;
      toPointer(event);
      const object = pick();
      if (!object) return;
      raycaster.ray.intersectPlane(floor, hit);
      const isTouch = event.pointerType === 'touch';
      drag = {
        object,
        isTouch,
        offsetX: object.target.x - hit.x,
        offsetZ: object.target.z - hit.z,
        startX: event.clientX,
        startY: event.clientY,
      };
      if (isTouch) return;
      canvas.setPointerCapture(event.pointerId);
      canvas.style.cursor = 'grabbing';
    },
    { signal },
  );
  canvas.addEventListener(
    'pointerup',
    (event) => {
      if (!drag) return;
      const travelled = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
      if (travelled < CLICK_TRAVEL && drag.object.id !== 'stone') clicked = drag.object.id;
      drag = null;
      canvas.style.cursor = hovered ? 'grab' : '';
      invalidate();
    },
    { signal },
  );
  canvas.addEventListener('pointercancel', () => (drag = null), { signal });
  canvas.addEventListener('click', () => clicked && onSelect(clicked), { signal });

  function adaptQuality(elapsed: number) {
    if (elapsed > PAUSE_MS) return;
    measuredMs += elapsed;
    if (measuredMs <= 0) return;
    frameCount += 1;
    if (measuredMs < QUALITY_CHECK_MS) return;
    const average = measuredMs / frameCount;
    frameCount = 0;
    measuredMs = 0;
    const next = nextQuality(quality, average);
    if (next === quality) return;
    quality = next;
    updatePixelRatio();
    invalidate();
  }

  function frame(now: number) {
    const elapsed = now - last;
    const delta = Math.min(0.05, elapsed / 1000);
    const isAnimated = animate && quality !== STILL;
    last = now;
    if (!isAnimated && !dirty) return;
    if (isAnimated) {
      adaptQuality(elapsed);
      clock += delta;
    }
    const ease = 1 - Math.exp(-delta * 11);
    let settling = false;
    if (Math.abs(sky.daylight - day) > 0.002) {
      day = isAnimated ? lerp(day, sky.daylight, ease) : sky.daylight;
      applyLight();
    }
    objects.forEach((object, id) => {
      const isHeld = drag?.object === object && !drag.isTouch;
      const isActive = id === hovered || id === focused;
      const raise = isHeld ? 0.42 : isActive ? 0.16 : 0;
      const { position } = object.group;
      const before = position.x;
      object.raise = lerp(object.raise, raise, ease);
      position.x = lerp(position.x, object.target.x, ease);
      position.z = lerp(position.z, object.target.z, ease);
      object.lift.position.y = object.raise;
      const speed = clamp((position.x - before) * 1.4, -0.22, 0.22);
      object.tiltZ = lerp(object.tiltZ, isHeld ? -speed : isActive ? -pointer.x * 0.05 : 0, ease);
      object.tiltX = lerp(object.tiltX, isActive ? 0.07 : 0, ease);
      object.lift.rotation.set(object.tiltX, 0, object.tiltZ);
      settling ||=
        Math.abs(object.raise - raise) > 0.001 ||
        Math.abs(position.x - object.target.x) > 0.001 ||
        Math.abs(position.z - object.target.z) > 0.001;
    });
    const isOpen = hovered === 'sanriogang' || focused === 'sanriogang';
    record.position.x = lerp(record.position.x, isOpen ? 1.02 : 0.52, ease * 0.6);
    if (isOpen && isAnimated) record.rotation.y -= delta * 2.4;
    if (isAnimated) {
      beam.draw(clock);
      const travel = (Math.sin(clock * 0.28 - Math.PI / 2) + 1) / 2;
      route.getPointAt(travel, pin.position);
      look.x = lerp(look.x, Math.abs(pointer.x) > 1 ? 0 : pointer.x, ease * 0.25);
      look.y = lerp(look.y, Math.abs(pointer.y) > 1 ? 0 : pointer.y, ease * 0.25);
      camera.position.set(
        basePosition.x + look.x * 0.32,
        basePosition.y,
        basePosition.z - look.y * 0.22,
      );
    }
    if (dirty || settling || drag) {
      sun.shadow.needsUpdate = true;
      lamp.shadow.needsUpdate = true;
    }
    dirty = settling;
    renderer.render(scene, camera);
    onFrame(anchorOf);
  }

  function anchorOf(id: ProjectId) {
    const group = objects.get(id)?.group;
    if (!group) return { x: 0, y: 0 };
    projected.copy(group.position);
    projected.z += REACH[id] * group.scale.z;
    projected.project(camera);
    return { x: (projected.x + 1) / 2, y: (1 - projected.y) / 2 };
  }

  route.getPointAt(0.42, pin.position);
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(container);
  canvas.addEventListener('webglcontextlost', onLost, { signal });
  resize();
  await nextTask();
  await Promise.race([renderer.compileAsync(scene, camera), wait(LONGEST_COMPILE_MS)]);
  const stop = whileVisible(canvas, frame);

  function replaceMap(material: THREE.MeshStandardMaterial, map: THREE.Texture) {
    material.map?.dispose();
    material.map = map;
  }

  return {
    light,
    focus(id: ProjectId | null) {
      focused = id;
      invalidate();
    },
    animate(next: boolean) {
      animate = next;
      invalidate();
    },
    relabel(next: DeskLabels) {
      if (next === labels) return;
      labels = next;
      replaceMap(ticketMaterial, receipt(next));
      replaceMap(planMaterial, blueprint(next.zones));
      invalidate();
    },
    dispose() {
      stop();
      listeners.abort();
      sizeObserver.disconnect();
      scene.traverse((node) => {
        if (node instanceof THREE.Mesh) release(node as THREE.Mesh);
      });
      for (const texture of [paperGrain, deskGrain, beam.texture]) texture.dispose();
      sun.dispose();
      lamp.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
