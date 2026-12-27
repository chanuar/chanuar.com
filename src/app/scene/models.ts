import * as THREE from 'three';

import { lerp } from './sky';

function roundedRect(width: number, height: number, radius: number) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.absarc(x + width - radius, y + radius, radius, -Math.PI / 2, 0, false);
  shape.lineTo(x + width, y + height - radius);
  shape.absarc(x + width - radius, y + height - radius, radius, 0, Math.PI / 2, false);
  shape.lineTo(x + radius, y + height);
  shape.absarc(x + radius, y + height - radius, radius, Math.PI / 2, Math.PI, false);
  shape.lineTo(x, y + radius);
  shape.absarc(x + radius, y + radius, radius, Math.PI, Math.PI * 1.5, false);
  return shape;
}

export function slab(width: number, height: number, depth: number, radius: number, bevel: number) {
  const geometry = new THREE.ExtrudeGeometry(roundedRect(width, height, radius), {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 6,
    curveSegments: 24,
  });
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

export function sheet(
  width: number,
  height: number,
  columns: number,
  rows: number,
  elevation: (u: number, v: number) => number,
) {
  const geometry = new THREE.PlaneGeometry(width, height, columns, rows);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i += 1) {
    const u = position.getX(i) / width + 0.5;
    const v = position.getZ(i) / height + 0.5;
    position.setY(i, elevation(u, v));
  }
  geometry.computeVertexNormals();
  return geometry;
}

function noise3(x: number, y: number, z: number) {
  const hash = (a: number, b: number, c: number) => {
    const value = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
    return value - Math.floor(value);
  };
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fade = (t: number) => t * t * (3 - 2 * t);
  const fx = fade(x - ix);
  const fy = fade(y - iy);
  const fz = fade(z - iz);
  const mix = (dx: number, dy: number) =>
    lerp(hash(ix + dx, iy + dy, iz), hash(ix + dx, iy + dy, iz + 1), fz);
  return lerp(lerp(mix(0, 0), mix(1, 0), fx), lerp(mix(0, 1), mix(1, 1), fx), fy);
}

export function stoneMesh() {
  const geometry = new THREE.IcosahedronGeometry(0.33, 20);
  const position = geometry.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  const color = new THREE.Color();
  const point = new THREE.Vector3();
  for (let i = 0; i < position.count; i += 1) {
    point.fromBufferAttribute(position, i);
    const broad = noise3(point.x * 3.2 + 9, point.y * 3.2, point.z * 3.2);
    const fine = noise3(point.x * 15, point.y * 15 + 4, point.z * 15);
    const pits = noise3(point.x * 26, point.y * 26, point.z * 26 + 7);
    const pit = pits > 0.7 ? (pits - 0.7) * 0.16 : 0;
    point.multiplyScalar(0.74 + broad * 0.5 + fine * 0.035 - pit);
    position.setXYZ(i, point.x * 1.3, point.y * 0.62, point.z * 0.95);
    const vein = noise3(point.x * 7 + 20, point.y * 7, point.z * 7);
    color.set('#5d6068').multiplyScalar(0.55 + fine * 0.35 + vein * 0.45 - pit * 7);
    color.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }),
  );
}

export function studio(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color('#5c6577');
  const panel = (
    width: number,
    height: number,
    color: string,
    intensity: number,
    x: number,
    y: number,
    z: number,
  ) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(intensity),
        side: THREE.DoubleSide,
      }),
    );
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  panel(9, 5, '#ffffff', 7, -5, 7, -6);
  panel(3, 8, '#cfdcff', 4, 8, 5, 1);
  panel(8, 1, '#ffe2bd', 5, 0, 7, 7);
  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.03);
  generator.dispose();
  room.traverse((node) => {
    if (node instanceof THREE.Mesh) release(node as THREE.Mesh);
  });
  return target;
}

export function release(mesh: THREE.Mesh) {
  mesh.geometry.dispose();
  for (const material of [mesh.material].flat()) {
    if ('map' in material && material.map instanceof THREE.Texture) material.map.dispose();
    material.dispose();
  }
}
