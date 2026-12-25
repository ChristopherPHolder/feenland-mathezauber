import { CanvasTexture, SRGBColorSpace } from 'three';
import { type Random, seeded } from '../../core/random';
import { LOOKS, SUN_LOOK } from './planets-looks';
import type { Body, Planet } from './planets-sky';

/** The skin of a planet as a flat map, 2:1, painted once: bands, clouds, craters and seas. */
const W = 512;
const H = 256;
type Ctx = CanvasRenderingContext2D;

/** Everything is drawn twice where it crosses the seam at the back. */
function around(c: Ctx, x: number, draw: (x: number) => void) {
  draw(x);
  if (x < 120) draw(x + W);
  if (x > W - 120) draw(x - W);
}
function blot(c: Ctx, x: number, y: number, rx: number, ry: number, color: string, alpha = 1) {
  c.fillStyle = color;
  c.globalAlpha = alpha;
  around(c, x, (at) => {
    c.beginPath();
    c.ellipse(at, y, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
  });
  c.globalAlpha = 1;
}
/** A band all round whose edges wave a little. */
function band(c: Ctx, y: number, tall: number, color: string, wave = 0, alpha = 1, phase = 0) {
  c.fillStyle = color;
  c.globalAlpha = alpha;
  c.beginPath();
  const edge = (x: number, side: number) =>
    y + side * (tall / 2) + Math.sin((x / W) * Math.PI * 2 * 5 + phase + side) * wave;
  for (let x = 0; x <= W; x += 8) c.lineTo(x, edge(x, -1));
  for (let x = W; x >= 0; x -= 8) c.lineTo(x, edge(x, 1));
  c.fill();
  c.globalAlpha = 1;
}
/** A coast: many round blots that melt into one another. */
function land(c: Ctx, random: Random, x: number, y: number, size: number, color: string) {
  for (let n = 0; n < 16; n++) {
    const a = random() * Math.PI * 2;
    const far = random() * size * 0.75;
    const r = size * (0.24 + random() * 0.32);
    blot(
      c,
      (x + Math.cos(a) * far * 1.15 + W) % W,
      y + Math.sin(a) * far * 0.8,
      r,
      r * 0.85,
      color,
    );
  }
}

const PAINT: Readonly<Record<Planet, (c: Ctx, random: Random) => void>> = {
  mercury(c, random) {
    const { spots, light, dark } = LOOKS.mercury;
    for (let n = 0; n < 60; n++) {
      const [x, y, r] = [random() * W, random() * H, 5 + random() * 17];
      blot(c, x + 2, y + 2, r, r, light, 0.8);
      blot(c, x, y, r * 0.86, r * 0.86, n % 3 ? spots : dark, 0.65);
    }
  },
  venus(c, random) {
    const { spots, light, dark } = LOOKS.venus;
    for (let n = 0; n < 15; n++) {
      const color = [light, spots, light, dark][n % 4]!;
      band(
        c,
        8 + n * 17,
        9 + random() * 11,
        color,
        5 + random() * 6,
        n % 4 === 3 ? 0.35 : 0.7,
        n * 1.7,
      );
    }
  },
  earth(c, random) {
    const { spots } = LOOKS.earth;
    for (const [x, y, size] of [
      [120, 84, 44],
      [158, 172, 36],
      [268, 128, 44],
      [292, 76, 34],
      [372, 78, 56],
      [438, 176, 27],
    ] as const)
      land(c, random, x, y, size, spots);
    land(c, random, 372, 70, 26, '#cdb977');
    land(c, random, 262, 100, 20, '#cdb977');
    band(c, 5, 30, '#ffffff', 6);
    band(c, H - 4, 32, '#ffffff', 6);
    for (let n = 0; n < 22; n++)
      blot(
        c,
        random() * W,
        28 + random() * 200,
        18 + random() * 28,
        4 + random() * 4,
        '#ffffff',
        0.72,
      );
  },
  mars(c, random) {
    const { spots, light, dark } = LOOKS.mars;
    for (let n = 0; n < 9; n++)
      land(c, random, random() * W, 60 + random() * 136, 26, n % 3 ? spots : light);
    for (let n = 0; n < 16; n++) blot(c, random() * W, 40 + random() * 180, 5, 5, dark, 0.55);
    band(c, 3, 26, '#ffffff', 5);
    band(c, H - 2, 18, '#fff4ec', 4);
  },
  jupiter(c, random) {
    const { spots, light, dark } = LOOKS.jupiter;
    const rows: [number, number, string][] = [
      [26, 20, spots],
      [58, 16, light],
      [88, 26, spots],
      [94, 8, dark],
      [124, 22, light],
      [158, 24, spots],
      [152, 6, dark],
      [192, 16, light],
      [222, 20, spots],
    ];
    rows.forEach(([y, tall, color], n) => band(c, y, tall, color, 3, 0.9, n));
    for (let n = 0; n < 34; n++)
      blot(c, random() * W, 80 + random() * 90, 10 + random() * 16, 2.5, n % 2 ? light : dark, 0.5);
    for (const x of [130, 386]) {
      blot(c, x, 172, 40, 23, light);
      blot(c, x, 172, 32, 17, '#d9543a');
      blot(c, x, 172, 19, 9, '#ee8a6c');
    }
  },
  saturn(c) {
    const { spots, light, dark } = LOOKS.saturn;
    [light, spots, light, dark, light, spots, light].forEach((color, n) =>
      band(c, 24 + n * 35, 15, color, 1.5, color === dark ? 0.4 : 0.8, n),
    );
  },
  uranus(c) {
    const { spots, light } = LOOKS.uranus;
    band(c, 24, 60, light, 0, 0.7);
    band(c, 160, 26, spots, 1, 0.55);
    band(c, 226, 50, spots, 0, 0.8);
  },
  neptune(c, random) {
    const { spots, light, dark } = LOOKS.neptune;
    [spots, light, spots, dark].forEach((color, n) =>
      band(c, 42 + n * 54, 20, color, 5, 0.45, n * 2),
    );
    for (const x of [110, 366]) blot(c, x, 156, 30, 15, dark, 0.9);
    for (let n = 0; n < 16; n++)
      blot(c, random() * W, 40 + random() * 170, 22 + random() * 18, 2.5, '#ffffff', 0.7);
  },
};

export function paintSkin(body: Body): CanvasTexture {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [W, H];
  const c = canvas.getContext('2d')!;
  const random = seeded(body.length * 31 + body.charCodeAt(0));
  if (body === 'sun') {
    c.fillStyle = SUN_LOOK.base;
    c.fillRect(0, 0, W, H);
    for (let n = 0; n < 130; n++) {
      const r = 8 + random() * 20;
      const color = n % 3 ? SUN_LOOK.light : SUN_LOOK.edge;
      blot(c, random() * W, random() * H, r * 1.4, r, color, 0.28);
    }
  } else {
    c.fillStyle = LOOKS[body].base;
    c.fillRect(0, 0, W, H);
    PAINT[body](c, random);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** The rings of Saturn from the inside outwards, with the dark gap everybody knows. */
export function paintRings(): CanvasTexture {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [256, 4];
  const c = canvas.getContext('2d')!;
  const rows: readonly (readonly [number, string])[] = [
    [0, '#b8944a55'],
    [0.16, '#cfae6be0'],
    [0.4, '#fbeebfff'],
    [0.62, '#e6c988ff'],
    [0.68, '#3a2f5a66'],
    [0.74, '#e6c988ff'],
    [0.92, '#d3b36df0'],
    [1, '#d3b36d00'],
  ];
  const shade = c.createLinearGradient(0, 0, 256, 0);
  for (const [at, color] of rows) shade.addColorStop(at, color);
  c.fillStyle = shade;
  c.fillRect(0, 0, 256, 4);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** The night behind everything, with a cloud of far stars. */
export function paintSky(): CanvasTexture {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [512, 512];
  const c = canvas.getContext('2d')!;
  const deep = c.createLinearGradient(0, 0, 0, 512);
  deep.addColorStop(0, '#141233');
  deep.addColorStop(0.55, '#1e1a4a');
  deep.addColorStop(1, '#2b2358');
  c.fillStyle = deep;
  c.fillRect(0, 0, 512, 512);
  const random = seeded(8);
  for (let n = 0; n < 46; n++) {
    // The Milky Way runs from the lower left to the upper right.
    const way = random();
    const x = way * 560 - 24;
    const y = 470 - way * 420 + (random() - 0.5) * 130;
    const r = 34 + random() * 66;
    const glow = c.createRadialGradient(x, y, 0, x, y, r);
    const color = ['120,92,220', '70,110,220', '196,90,180'][n % 3];
    glow.addColorStop(0, `rgba(${color},.17)`);
    glow.addColorStop(1, `rgba(${color},0)`);
    c.fillStyle = glow;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** A soft round glow, white in the middle. */
export function paintGlow(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d')!;
  const glow = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.55, 'rgba(255,255,255,.55)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}
