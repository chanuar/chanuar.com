import * as THREE from 'three';

type Paint = (context: CanvasRenderingContext2D, width: number, height: number) => void;

export type DeskLabels = {
  order: string;
  fries: string;
  zones: [string, string, string, string];
};

const MONO = '"IBM Plex Mono", monospace';
const SANS = '"Mona Sans Variable", sans-serif';

function blankSurface(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D is not available');
  return { canvas, context };
}

function surface(width: number, height: number, paint: Paint) {
  const { canvas, context } = blankSurface(width, height);
  paint(context, width, height);
  return canvas;
}

function toTexture(canvas: HTMLCanvasElement) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

async function loadImage(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

function speckle(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  amount: number,
  alpha: number,
) {
  for (let i = 0; i < amount; i += 1) {
    const tone = Math.random() > 0.5 ? 255 : 0;
    context.fillStyle = `rgb(${tone} ${tone} ${tone} / ${Math.random() * alpha})`;
    context.fillRect(Math.random() * width, Math.random() * height, 1.5, 1.5);
  }
}

export function grain() {
  const texture = new THREE.CanvasTexture(
    surface(512, 512, (context, width, height) => {
      const pixels = context.createImageData(width, height);
      for (let i = 0; i < pixels.data.length; i += 4) {
        const tone = 118 + Math.random() * 40;
        pixels.data.set([tone, tone, tone, 255], i);
      }
      context.putImageData(pixels, 0, 0);
    }),
  );
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

export async function sleeve() {
  const image = await loadImage('/projects/sanriogang.jpg');
  return toTexture(
    surface(1024, 1024, (context, width, height) => {
      context.drawImage(image, 344, 66, 540, 540, 0, 0, width, height);
      const edge = context.createLinearGradient(0, 0, 26, 0);
      edge.addColorStop(0, 'rgb(255 255 255 / 0.22)');
      edge.addColorStop(1, 'rgb(255 255 255 / 0)');
      context.fillStyle = edge;
      context.fillRect(0, 0, 26, height);
    }),
  );
}

export function vinyl() {
  return toTexture(
    surface(1024, 1024, (context, width) => {
      const center = width / 2;
      context.fillStyle = '#0c0c0e';
      context.fillRect(0, 0, width, width);
      for (let radius = 180; radius < 500; radius += 2.5) {
        context.strokeStyle = `rgb(255 255 255 / ${0.03 + Math.random() * 0.07})`;
        context.lineWidth = 1;
        context.beginPath();
        context.arc(center, center, radius, 0, Math.PI * 2);
        context.stroke();
      }
      context.fillStyle = '#f052c8';
      context.beginPath();
      context.arc(center, center, 168, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#19070f';
      context.font = `700 34px ${SANS}`;
      context.textAlign = 'center';
      context.fillText('SANRIOGANG', center, center - 66);
      context.font = `400 22px ${MONO}`;
      context.fillText('ARCHIVE', center, center + 92);
      context.beginPath();
      context.arc(center, center, 14, 0, Math.PI * 2);
      context.fill();
    }),
  );
}

export function receipt(labels: Pick<DeskLabels, 'order' | 'fries'>) {
  return toTexture(
    surface(560, 1200, (context, width, height) => {
      const teeth = 18;
      context.fillStyle = '#fffdf7';
      context.beginPath();
      context.moveTo(0, 0);
      context.lineTo(width, 0);
      context.lineTo(width, height - 24);
      for (let i = teeth; i >= 0; i -= 1) {
        context.lineTo((width * i) / teeth, height - (i % 2 ? 0 : 24));
      }
      context.closePath();
      context.fill();
      context.save();
      context.clip();
      speckle(context, width, height, 5000, 0.05);
      context.restore();
      context.fillStyle = '#26231f';
      const line = (y: number, left: string, right: string, weight = 400) => {
        context.font = `${weight} 34px ${MONO}`;
        context.textAlign = 'left';
        context.fillText(left, 48, y);
        context.textAlign = 'right';
        context.fillText(right, width - 48, y);
      };
      const rule = (y: number) => {
        context.setLineDash([10, 9]);
        context.strokeStyle = '#8f887c';
        context.lineWidth = 2.5;
        context.beginPath();
        context.moveTo(48, y);
        context.lineTo(width - 48, y);
        context.stroke();
      };
      context.font = `500 54px ${MONO}`;
      context.textAlign = 'center';
      context.fillText('MENUBOX', width / 2, 150);
      line(230, `${labels.order} 014`, 'ALEX');
      rule(284);
      line(360, '1 × La clásica', '8,50');
      line(420, `1 × ${labels.fries}`, '3,00');
      rule(474);
      line(552, 'TOTAL', '11,50 €', 500);
      let x = 84;
      while (x < width - 84) {
        const bar = 3 + Math.random() * 8;
        context.fillRect(x, 700, bar, 150);
        x += bar + 4 + Math.random() * 8;
      }
      context.font = `400 26px ${MONO}`;
      context.textAlign = 'center';
      context.fillText('menubox.chanuar.com', width / 2, 900);
    }),
  );
}

export const ROUTE: [u: number, v: number][] = [
  [0.12, 0.72],
  [0.2, 0.5],
  [0.31, 0.38],
  [0.44, 0.44],
  [0.53, 0.62],
  [0.64, 0.5],
  [0.74, 0.34],
  [0.86, 0.42],
];

export function blueprint(zones: DeskLabels['zones']) {
  return toTexture(
    surface(1680, 840, (context, width, height) => {
      context.fillStyle = '#24479c';
      context.fillRect(0, 0, width, height);
      speckle(context, width, height, 14000, 0.07);
      context.lineWidth = 1;
      context.strokeStyle = 'rgb(255 255 255 / 0.1)';
      for (let x = 0; x < width; x += 42) {
        context.strokeRect(x, -2, 42, height + 4);
      }
      for (let y = 0; y < height; y += 42) {
        context.strokeRect(-2, y, width + 4, 42);
      }
      const plan = { x: 105, y: 189, w: 1470, h: 420 };
      context.strokeStyle = '#eaf0ff';
      context.lineWidth = 7;
      context.strokeRect(plan.x, plan.y, plan.w, plan.h);
      context.lineWidth = 4;
      [0.5, 0.69, 0.8].forEach((ratio) => {
        const x = plan.x + plan.w * ratio;
        context.beginPath();
        context.moveTo(x, plan.y);
        context.lineTo(x, plan.y + plan.h * 0.34);
        context.moveTo(x, plan.y + plan.h * 0.62);
        context.lineTo(x, plan.y + plan.h);
        context.stroke();
      });
      context.fillStyle = '#eaf0ff';
      context.font = `400 27px ${MONO}`;
      [0.03, 0.515, 0.705, 0.815].forEach((ratio, index) => {
        context.fillText(zones[index] ?? '', plan.x + plan.w * ratio, plan.y - 22);
      });
      (
        [
          [0.02, 0.07],
          [0.48, 0.07],
          [0.02, 0.93],
          [0.48, 0.93],
        ] as const
      ).forEach(([u, v], index) => {
        const x = plan.x + plan.w * u;
        const y = plan.y + plan.h * v;
        context.save();
        context.translate(x + 8, y);
        context.rotate(Math.PI / 4);
        context.strokeRect(-10, -10, 20, 20);
        context.restore();
        context.fillText(`A${index}`, x + 32, y + 10);
      });
      context.setLineDash([16, 14]);
      context.strokeStyle = '#ffd166';
      context.lineWidth = 5;
      context.beginPath();
      ROUTE.forEach(([u, v], index) => {
        const x = width * u;
        const y = height * v;
        if (index === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.stroke();
      context.setLineDash([]);
      context.font = `400 27px ${MONO}`;
      context.fillText('28 × 5,86 m', plan.x, plan.y + plan.h + 62);
      context.font = `600 58px ${SANS}`;
      context.textAlign = 'center';
      context.fillText('RTLS', width / 2, plan.y + plan.h + 88);
    }),
  );
}

export async function skinCard() {
  const image = await loadImage('/projects/skinfolio.jpg');
  return toTexture(
    surface(640, 896, (context, width, height) => {
      const gold = context.createLinearGradient(0, 0, width, height);
      gold.addColorStop(0, '#f6e3ae');
      gold.addColorStop(0.45, '#c79f52');
      gold.addColorStop(0.7, '#ecd08c');
      gold.addColorStop(1, '#8c6b33');
      context.beginPath();
      context.roundRect(0, 0, width, height, 44);
      context.clip();
      context.fillStyle = gold;
      context.fillRect(0, 0, width, height);
      context.beginPath();
      context.roundRect(26, 26, width - 52, height - 52, 24);
      context.clip();
      context.filter = 'contrast(1.05) saturate(1.1)';
      context.drawImage(image, 190, 221, 122, 171, 0, 0, width, height);
      context.filter = 'none';
      const shade = context.createLinearGradient(0, height * 0.52, 0, height);
      shade.addColorStop(0, 'rgb(6 10 24 / 0)');
      shade.addColorStop(0.4, 'rgb(6 10 24 / 0.94)');
      shade.addColorStop(1, 'rgb(6 10 24 / 1)');
      context.fillStyle = shade;
      context.fillRect(0, height * 0.52, width, height);
      context.fillStyle = '#f4e3b4';
      context.font = `600 64px ${SANS}`;
      context.fillText('Skinfolio', 64, height - 136);
      context.fillStyle = '#cdbf9b';
      context.font = `400 34px ${MONO}`;
      context.fillText('346 / 2012', 64, height - 80);
    }),
  );
}

export function taskbar() {
  return toTexture(
    surface(1800, 240, (context, width, height) => {
      const pill = (x: number, w: number) => {
        context.fillStyle = 'rgb(16 21 38 / 0.62)';
        context.beginPath();
        context.roundRect(x, 50, w, 140, 70);
        context.fill();
      };
      const ring = (x: number, ratio: number, color: string) => {
        context.lineWidth = 13;
        context.strokeStyle = 'rgb(255 255 255 / 0.3)';
        context.beginPath();
        context.arc(x, 120, 34, 0, Math.PI * 2);
        context.stroke();
        context.strokeStyle = color;
        context.lineCap = 'round';
        context.beginPath();
        context.arc(x, 120, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
        context.stroke();
      };
      const text = (value: string, x: number) => {
        context.fillStyle = '#ffffff';
        context.font = `600 56px ${SANS}`;
        context.textAlign = 'left';
        context.fillText(value, x, 140);
      };
      context.clearRect(0, 0, width, height);
      pill(50, 270);
      ring(120, 0.42, '#7ee2b8');
      text('42%', 174);
      pill(344, 270);
      ring(414, 0.68, '#ffc46b');
      text('68%', 468);
      ['#8fb0ff', '#ff9ecf', '#7ee2b8', '#ffd166', '#c4b5ff'].forEach((color, index) => {
        context.fillStyle = color;
        context.beginPath();
        context.roundRect(728 + index * 122, 76, 88, 88, 24);
        context.fill();
      });
      pill(1440, 310);
      text('18:42', 1516);
    }),
  );
}

const canBlur = 'filter' in CanvasRenderingContext2D.prototype;

function softSurface(size: number, radius: number, paint: Paint) {
  const sharp = surface(size, size, paint);
  return surface(size, size, (context) => {
    if (canBlur) {
      context.filter = `blur(${radius}px)`;
      context.drawImage(sharp, 0, 0);
      return;
    }
    const reducedSize = Math.round(size / (radius * 1.5));
    const reduced = surface(reducedSize, reducedSize, (small) => {
      small.drawImage(sharp, 0, 0, reducedSize, reducedSize);
    });
    context.drawImage(reduced, 0, 0, size, size);
  });
}

export function windowLight() {
  const size = 512;
  const { canvas, context } = blankSurface(size, size);
  const panes = softSurface(size, 5, (pane) => {
    pane.fillStyle = '#000000';
    pane.fillRect(0, 0, size, size);
    pane.fillStyle = '#ffffff';
    const columns = 3;
    const rows = 3;
    const width = 136;
    const height = 136;
    for (let column = 0; column < columns; column += 1) {
      for (let row = 0; row < rows; row += 1) {
        pane.fillRect(40 + column * (width + 12), 40 + row * (height + 12), width, height);
      }
    }
  });
  const frond = softSurface(size, 3, (leaf) => {
    leaf.strokeStyle = 'rgb(0 0 0 / 0.72)';
    leaf.lineCap = 'round';
    leaf.translate(0, size);
    for (let i = 0; i < 26; i += 1) {
      const t = i / 25;
      const x = 330 * t;
      const y = -260 * Math.sin(t * 1.9);
      const length = 150 * Math.sin(0.35 + t * 2.4);
      const tilt = -0.9 + t * 1.5;
      leaf.lineWidth = 8 - t * 4;
      leaf.beginPath();
      leaf.moveTo(x, y);
      leaf.quadraticCurveTo(
        x + length * 0.5 * Math.cos(tilt - 0.5),
        y + length * 0.5 * Math.sin(tilt - 0.5),
        x + length * Math.cos(tilt + 0.25),
        y + length * Math.sin(tilt + 0.25),
      );
      leaf.moveTo(x, y);
      leaf.quadraticCurveTo(
        x + length * 0.4 * Math.cos(tilt - 1.7),
        y + length * 0.4 * Math.sin(tilt - 1.7),
        x + length * 0.9 * Math.cos(tilt - 2.3),
        y + length * 0.9 * Math.sin(tilt - 2.3),
      );
      leaf.stroke();
    }
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  const draw = (time: number) => {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.drawImage(panes, 0, 0);
    context.translate(0, size);
    context.rotate(Math.sin(time * 0.55) * 0.022 + Math.sin(time * 1.3) * 0.008);
    context.drawImage(frond, 0, -size);
    context.setTransform(-1, 0, 0, -1, size * 1.02, size * 0.02);
    context.translate(0, size);
    context.rotate(Math.sin(time * 0.47 + 2) * 0.02);
    context.drawImage(frond, 0, -size);
    texture.needsUpdate = true;
  };
  draw(0);
  return { texture, draw };
}
