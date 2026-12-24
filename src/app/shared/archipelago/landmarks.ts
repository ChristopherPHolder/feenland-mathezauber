import { Group, type Mesh, type Object3D } from 'three';
import type { Kit } from '../three/toy-kit';
import { Parts } from './parts';

/** A part of a landmark that keeps moving. */
export interface Mover {
  readonly object: Object3D;
  readonly kind: 'spin' | 'sway' | 'bob' | 'ride' | 'pulse';
  readonly speed: number;
  readonly amount: number;
}

export interface Landmark {
  readonly root: Group;
  readonly movers: readonly Mover[];
}

const WOOD = '#a86f3f';
const DARK_WOOD = '#7d4f2b';
const CREAM = '#fff1d8';
const GOLD = '#ffcb3d';
const INK = '#26315c';
const PINK = '#f0699b';

type Build = (
  p: Parts,
  move: (kind: Mover['kind'], speed: number, amount: number) => Parts,
) => void;

function eye(p: Parts, x: number, y: number, z: number, r: number) {
  p.ball('#ffffff', [x, y, z], r);
  p.ball(INK, [x, y + r * 0.1, z + r * 0.62], r * 0.58);
  p.ball('#ffffff', [x + r * 0.2, y + r * 0.35, z + r * 1.05], r * 0.18);
}

function flag(p: Parts, x: number, y: number, z: number, color: string) {
  p.rod('#e9d7b4', [x, y, z], [x, y + 0.6, z], 0.03);
  p.box(color, [x + 0.2, y + 0.48, z], [0.38, 0.22, 0.03]);
}

function dragon(p: Parts, x: number, y: number, z: number, s: number, body: string, belly: string) {
  const at = (dx: number, dy: number, dz: number): [number, number, number] => [
    x + dx * s,
    y + dy * s,
    z + dz * s,
  ];
  p.ball(body, at(0, 0.55, 0), [0.5 * s, 0.55 * s, 0.48 * s]);
  p.ball(belly, at(0, 0.5, 0.2), [0.36 * s, 0.42 * s, 0.34 * s]);
  p.ball(body, at(0, 1.25, 0.12), [0.46 * s, 0.4 * s, 0.42 * s]);
  p.ball(body, at(0, 1.14, 0.45), [0.28 * s, 0.2 * s, 0.24 * s]);
  eye(p, x - 0.2 * s, y + 1.36 * s, z + 0.42 * s, 0.13 * s);
  eye(p, x + 0.2 * s, y + 1.36 * s, z + 0.42 * s, 0.13 * s);
  for (const side of [-1, 1]) {
    p.cone('#ffe1a0', at(side * 0.24, 1.7, -0.02), 0.09 * s, 0.36 * s, [0, 0, -side * 0.3]);
    p.ball(
      belly,
      at(side * 0.72, 0.95, -0.2),
      [0.44 * s, 0.3 * s, 0.06 * s],
      [0, side * 0.4, side * 0.5],
    );
    p.ball(body, at(side * 0.26, 0.1, 0.3), [0.17 * s, 0.12 * s, 0.24 * s]);
  }
  p.rod(body, at(0.2, 0.3, -0.3), at(0.85, 0.2, -0.25), 0.2 * s, 0.07 * s);
  p.cone(belly, at(0.95, 0.24, -0.25), 0.14 * s, 0.26 * s, [0, 0, -1.2]);
}

/** What stands on each game's island: about 4 wide and 3.5 tall, its foot at the origin. */
const BUILD: Readonly<Record<string, Build>> = {
  'friends-of-ten': (p) => {
    p.box(CREAM, [0, 0.85, 0], [2.3, 1.7, 1.3]);
    p.box('#f6e0bd', [0, 1.75, 0], [2.4, 0.16, 1.4]);
    for (let notch = 0; notch < 5; notch++)
      p.box(CREAM, [-0.96 + notch * 0.48, 1.92, 0.6], [0.26, 0.24, 0.2]);
    p.can('#ffe8c8', [0, 2, -0.2], 0.62, 1.9).cone(PINK, [0, 3.55, -0.2], 0.86, 1.3);
    flag(p, 0, 4.1, -0.2, GOLD);
    for (const x of [-1.3, 1.3]) {
      p.can('#ffeed6', [x, 1.15, 0.45], 0.48, 2.3).cone('#d9508a', [x, 2.75, 0.45], 0.68, 1.05);
      p.ball('#7fc4f2', [x, 1.55, 0.9], [0.13, 0.2, 0.08]);
      flag(p, x, 3.2, 0.45, x < 0 ? '#7fc4f2' : '#8fd46b');
    }
    p.dome('#8c5a34', [0, 0, 0.62], [0.42, 0.95, 0.12]);
    p.ball('#7fc4f2', [0, 2.25, 0.4], [0.15, 0.22, 0.08]);
    p.ball(GOLD, [0.2, 0.42, 0.75], 0.05);
  },
  'compare-crocodile': (p, move) => {
    p.can('#3fb8d8', [0, 0.05, 0.3], 1.95, 0.14);
    p.can('#8fe6ee', [0, 0.09, 0.3], 1.6, 0.1);
    p.can('#5cbf5a', [1.35, 0.17, 1.05], 0.36, 0.05).ball('#ff9cc4', [1.35, 0.27, 1.05], 0.14);
    p.can('#5cbf5a', [-1.4, 0.17, 0.9], 0.3, 0.05);
    for (const [x, z, h] of [
      [-1.75, -0.7, 1.4],
      [-1.5, -0.95, 1.7],
      [1.8, -0.6, 1.5],
    ] as const) {
      p.rod('#58a54a', [x, 0, z], [x, h, z], 0.045).ball('#8a5630', [x, h, z], [0.11, 0.27, 0.11]);
    }
    const kiki = move('bob', 1.6, 0.06);
    const G = '#62c24c';
    kiki
      .ball(G, [0, 0.62, -0.25], [0.86, 0.72, 0.85])
      .ball('#dcf29a', [0, 0.4, 0.15], [0.6, 0.45, 0.6]);
    kiki.ball(G, [0, 1.35, 0.35], [0.58, 0.3, 0.95], [-0.42, 0, 0]);
    kiki.ball(G, [0, 0.72, 0.62], [0.54, 0.2, 0.85], [0.12, 0, 0]);
    kiki.ball('#ff7fa8', [0, 0.92, 0.6], [0.42, 0.12, 0.68], [-0.08, 0, 0]);
    for (const x of [-0.34, -0.12, 0.12, 0.34]) {
      kiki.cone('#ffffff', [x, 1.32, 1.02 - Math.abs(x) * 0.5], 0.08, 0.2, [Math.PI, 0, 0]);
      kiki.cone('#ffffff', [x, 0.92, 1.18 - Math.abs(x) * 0.5], 0.07, 0.18);
    }
    for (const x of [-0.32, 0.32]) {
      kiki.ball(G, [x, 1.75, -0.12], 0.3);
      eye(kiki, x, 1.8, 0.02, 0.23);
    }
    kiki
      .cone(PINK, [0.1, 2.3, -0.3], 0.24, 0.65, [0, 0, -0.15])
      .ball(GOLD, [0.15, 2.65, -0.3], 0.1);
  },
  'mushroom-drums': (p, move) => {
    for (const [x, z, s, cap] of [
      [0, -0.25, 1.35, '#e5524f'],
      [-1.45, 0.45, 0.8, '#f0a23a'],
      [1.45, 0.5, 0.75, '#7a6be0'],
    ] as const) {
      p.can('#fff0d9', [x, 0.5 * s, z], 0.45 * s, s);
      p.dome(cap, [x, 0.85 * s, z], [1.02 * s, 0.72 * s, 1.02 * s]);
      p.can('#fff6e6', [x, 1.52 * s, z], 0.66 * s, 0.12 * s);
      p.ring(GOLD, [x, 1.55 * s, z], 0.68 * s, 0.05 * s, [Math.PI / 2, 0, 0]);
      for (let dot = 0; dot < 6; dot++) {
        const a = (dot / 6) * Math.PI * 2 + 0.3;
        p.ball(
          '#ffffff',
          [x + Math.cos(a) * 0.86 * s, 1.18 * s, z + Math.sin(a) * 0.86 * s],
          0.12 * s,
        );
      }
    }
    const sticks = move('bob', 6, 0.18);
    sticks
      .rod(WOOD, [-0.2, 2.35, 0.1], [-0.9, 3.1, 0.3], 0.06)
      .ball('#fff0d9', [-0.2, 2.35, 0.1], 0.15);
    sticks.rod(WOOD, [0.3, 2.45, 0.1], [1, 3.2, 0.3], 0.06).ball('#fff0d9', [0.3, 2.45, 0.1], 0.15);
  },
  fireworks: (p, move) => {
    p.box(DARK_WOOD, [0, 0.2, 0.2], [2.6, 0.4, 1.2]);
    for (const [x, c] of [
      [-0.8, '#ff6f91'],
      [0, '#ffd23f'],
      [0.8, '#67d5f5'],
    ] as const) {
      p.can(c, [x, 0.85, 0.2], 0.27, 1.1).cone('#ffffff', [x, 1.6, 0.2], 0.34, 0.5);
      p.ring('#ffffff', [x, 0.7, 0.2], 0.28, 0.05, [Math.PI / 2, 0, 0]);
    }
    for (const [x, y, z, r, a, b, speed] of [
      [0, 3.4, -0.5, 1.05, '#ffd23f', '#ff6f91', 2.1],
      [-1.55, 2.5, -0.6, 0.66, '#67d5f5', '#ffffff', 2.8],
      [1.55, 2.6, -0.6, 0.7, '#b98cff', '#ffe58a', 2.4],
    ] as const) {
      const burst = move('pulse', speed, 0.14);
      for (let ray = 0; ray < 12; ray++) {
        const angle = (ray / 12) * Math.PI * 2;
        const long = ray % 2 ? r : r * 0.72;
        burst.rod(
          ray % 2 ? a : b,
          [x + Math.cos(angle) * r * 0.25, y + Math.sin(angle) * r * 0.25, z],
          [x + Math.cos(angle) * long, y + Math.sin(angle) * long, z],
          0.03,
          0.055,
        );
        burst.ball(
          ray % 2 ? a : b,
          [x + Math.cos(angle) * long, y + Math.sin(angle) * long, z],
          0.09,
        );
      }
    }
  },
  meadow: (p, move) => {
    p.can('#5fc0e0', [0.7, 0.05, 0.75], 1.1, 0.12).can('#5cbf5a', [0.8, 0.14, 0.8], 0.75, 0.08);
    p.rod(DARK_WOOD, [-1.9, 0, -0.5], [-1.9, 2.3, -0.5], 0.09);
    p.rod(DARK_WOOD, [0.1, 0, -0.5], [0.1, 2.3, -0.5], 0.09);
    p.box(WOOD, [-0.9, 1.6, -0.5], [2.4, 1.6, 0.14]).box(
      '#fff9ea',
      [-0.9, 1.6, -0.4],
      [2.15, 1.36, 0.06],
    );
    [0.5, 0.95, 0.7].forEach((h, bar) =>
      p.box(
        ['#ff7fa8', '#ffc73d', '#66b8ec'][bar]!,
        [-1.55 + bar * 0.62, 1.02 + h / 2, -0.34],
        [0.36, h, 0.08],
      ),
    );
    const frog = move('bob', 2.2, 0.07);
    frog
      .ball('#69c95a', [0.8, 0.62, 0.75], [0.6, 0.46, 0.5])
      .ball('#e4f7b0', [0.8, 0.52, 1], [0.42, 0.32, 0.3]);
    for (const x of [0.5, 1.1]) {
      frog.ball('#69c95a', [x, 1.05, 0.85], 0.23);
      eye(frog, x, 1.08, 0.94, 0.17);
      frog.ball('#5ab84e', [x + (x > 0.8 ? 0.25 : -0.25), 0.3, 1], [0.24, 0.13, 0.32]);
    }
    frog.ball('#e8537d', [0.8, 0.72, 1.24], [0.2, 0.04, 0.05]);
  },
  'number-walls': (p) => {
    const tints = ['#f2795c', '#f59b5e', '#f9c265', '#e8669a', '#f2795c', '#7fc4f2'];
    let brick = 0;
    for (let row = 0; row < 3; row++)
      for (let index = 0; index < 3 - row; index++) {
        const x = (index - (2 - row) / 2) * 1.32;
        const y = 0.42 + row * 0.84;
        p.box(tints[brick++]!, [x, y, 0], [1.24, 0.76, 0.85]);
        p.box('#fff5e6', [x, y, 0.44], [0.84, 0.44, 0.04]);
      }
    p.star(GOLD, [0, 3.1, 0], 0.52);
    p.rod(DARK_WOOD, [1.75, 0, 0.9], [1.35, 2, 0.35], 0.05).rod(
      DARK_WOOD,
      [2.15, 0, 0.7],
      [1.75, 2, 0.15],
      0.05,
    );
    for (let rung = 1; rung < 6; rung++) {
      const t = rung / 6;
      p.rod(
        WOOD,
        [1.75 - 0.4 * t, 2 * t, 0.9 - 0.55 * t],
        [2.15 - 0.4 * t, 2 * t, 0.7 - 0.55 * t],
        0.035,
      );
    }
  },
  'unicorn-race': (p, move) => {
    ['#ff7f9f', '#ffb35c', '#ffe066', '#7ed987', '#6fc3f5', '#b58cf0'].forEach((c, band) =>
      p.ring(c, [0, 0, -0.75], 2.35 - band * 0.19, 0.11, undefined, 0.5),
    );
    for (const x of [-1.85, 1.85]) p.ball('#ffffff', [x, 0.25, -0.6], [0.65, 0.38, 0.45]);
    const pony = move('bob', 3, 0.09);
    pony.ball('#ffffff', [-0.1, 1.05, 0.35], [0.85, 0.48, 0.45]);
    for (const [x, z] of [
      [-0.65, 0.55],
      [-0.6, 0.15],
      [0.45, 0.55],
      [0.5, 0.15],
    ] as const)
      pony
        .rod('#fdf4ff', [x, 0.95, z], [x + 0.08, 0.14, z], 0.13, 0.09)
        .can('#c9a7f0', [x + 0.08, 0.08, z], 0.11, 0.16);
    pony.rod('#ffffff', [0.5, 1.2, 0.35], [0.95, 1.85, 0.35], 0.32, 0.22);
    pony
      .ball('#ffffff', [1.05, 1.98, 0.35], [0.36, 0.3, 0.27])
      .ball('#ffe3ef', [1.35, 1.86, 0.35], [0.22, 0.18, 0.19]);
    pony.cone(GOLD, [1.2, 2.5, 0.35], 0.09, 0.62, [0, 0, -0.35]);
    pony
      .cone('#ffffff', [0.9, 2.32, 0.5], 0.09, 0.25)
      .cone('#ffffff', [0.9, 2.32, 0.2], 0.09, 0.25);
    pony.ball(INK, [1.2, 2.02, 0.59], 0.065);
    ['#ff7f9f', '#ffb35c', '#ffe066', '#7ed987', '#6fc3f5', '#b58cf0'].forEach((c, curl) => {
      pony.ball(c, [0.82 - curl * 0.13, 2.18 - curl * 0.2, 0.35], [0.19, 0.17, 0.24]);
      pony.ball(c, [-0.95 - curl * 0.07, 1.2 - curl * 0.13, 0.35], [0.17, 0.14, 0.14]);
    });
  },
  'treasure-lock': (p, move) => {
    p.box('#9c6234', [0, 0.55, 0], [2.4, 1.1, 1.35]);
    for (const x of [-1, 0, 1]) p.box(GOLD, [x, 0.56, 0], [0.18, 1.16, 1.42]);
    for (let coin = 0; coin < 22; coin++) {
      const a = coin * 2.4;
      const r = 0.95 * Math.sqrt(coin / 22);
      p.ball(
        coin % 4 ? GOLD : ['#ff6f91', '#67d5f5', '#8fe07c'][coin % 3]!,
        [Math.cos(a) * r, 1.32 - r * 0.16, Math.sin(a) * r * 0.5],
        [0.18, 0.12, 0.18],
      );
    }
    p.can('#b06f3c', [0, 1.75, -0.62], 0.66, 2.4, [0, 0, Math.PI / 2]);
    for (const x of [-1, 0, 1]) p.can(GOLD, [x, 1.75, -0.62], 0.7, 0.18, [0, 0, Math.PI / 2]);
    const lock = move('sway', 1.8, 0.09);
    lock.ring('#c5ccda', [0, 1.02, 0.85], 0.27, 0.075, undefined, 0.5);
    lock
      .box('#ffd95e', [0, 0.72, 0.85], [0.82, 0.68, 0.26])
      .ball(INK, [0, 0.78, 1], [0.1, 0.1, 0.05])
      .box(INK, [0, 0.62, 1], [0.08, 0.2, 0.05]);
  },
  potions: (p, move) => {
    for (const a of [0.5, 2.1, 3.7, 5.3])
      p.rod(DARK_WOOD, [Math.cos(a) * 1.05, 0.08, Math.sin(a) * 0.75], [0, 0.2, 0], 0.14);
    p.cone('#ff9b3d', [0, 0.35, 0.72], 0.24, 0.65).cone('#ffd23f', [0.3, 0.28, 0.7], 0.15, 0.45);
    p.ball('#3b3f63', [0, 1.15, 0], [1.2, 0.98, 1.2]).ring('#555a86', [0, 1.82, 0], 0.98, 0.14, [
      Math.PI / 2,
      0,
      0,
    ]);
    p.can('#7fe36f', [0, 1.82, 0], 0.94, 0.14);
    const bubbles = move('pulse', 3.2, 0.12);
    bubbles
      .ball('#b6f59f', [-0.3, 2.05, 0.15], 0.27)
      .ball('#a4ef8c', [0.32, 2.02, -0.1], 0.21)
      .ball('#d4ffc2', [0.05, 2.5, 0], 0.17)
      .ball('#d4ffc2', [0.42, 2.85, 0], 0.11);
    for (const [x, c] of [
      [-1.75, '#ff7fb5'],
      [1.75, '#6fc8ff'],
    ] as const) {
      p.ball(c, [x, 0.36, 0.75], 0.36)
        .can('#e8f6ff', [x, 0.82, 0.75], 0.12, 0.36)
        .can(WOOD, [x, 1.04, 0.75], 0.14, 0.14);
    }
  },
  bakery: (p, move) => {
    p.box('#d9915a', [0, 0.8, 0], [2.2, 1.6, 1.5]);
    p.box('#c57c47', [-0.62, 2, 0], [1.75, 0.2, 1.85], [0, 0, 0.72]).box(
      '#c57c47',
      [0.62, 2, 0],
      [1.75, 0.2, 1.85],
      [0, 0, -0.72],
    );
    p.box('#fff6f0', [-0.62, 2.12, 0], [1.72, 0.12, 1.95], [0, 0, 0.72]).box(
      '#fff6f0',
      [0.62, 2.12, 0],
      [1.72, 0.12, 1.95],
      [0, 0, -0.72],
    );
    for (let drop = 0; drop < 7; drop++)
      p.ball(
        ['#ff6f91', '#7ac8f5', '#ffd23f', '#8fe07c'][drop % 4]!,
        [-1.2 + drop * 0.4, 2.68 - Math.abs(-1.2 + drop * 0.4) * 0.87, 0.95],
        0.14,
      );
    p.dome('#8c5a34', [0, 0, 0.72], [0.36, 0.95, 0.1]);
    for (const x of [-0.72, 0.72])
      p.can('#fff0b8', [x, 1, 0.76], 0.24, 0.06, [Math.PI / 2, 0, 0]).ring(
        '#ffffff',
        [x, 1, 0.78],
        0.25,
        0.05,
      );
    p.can('#b56b3c', [0.65, 2.75, -0.35], 0.18, 0.7);
    const cake = move('sway', 1.5, 0.05);
    cake.cone('#f0a860', [-1.72, 0.32, 0.85], 0.46, 0.9, [Math.PI, 0, 0]);
    cake
      .ball('#ff9cc4', [-1.72, 0.78, 0.85], [0.48, 0.3, 0.48])
      .ball('#ffc4dc', [-1.72, 1.04, 0.85], [0.33, 0.24, 0.33])
      .ball('#e83e5f', [-1.72, 1.32, 0.85], 0.14);
  },
  'star-catcher': (p, move) => {
    const star = move('pulse', 1.8, 0.07);
    star.star('#ffd84a', [0.55, 2.75, -0.3], 1);
    star
      .ball(INK, [0.35, 2.8, 0.05], [0.07, 0.11, 0.05])
      .ball(INK, [0.75, 2.8, 0.05], [0.07, 0.11, 0.05]);
    star
      .ball('#ff9cb0', [0.17, 2.6, 0.06], [0.1, 0.06, 0.03])
      .ball('#ff9cb0', [0.93, 2.6, 0.06], [0.1, 0.06, 0.03]);
    p.dome('#574fb5', [0, 0, 0], [1.6, 0.7, 1.2]);
    p.rod(WOOD, [-1.5, 0.3, 0.6], [-0.9, 2.1, 0.2], 0.07);
    p.ring('#ffffff', [-0.72, 2.5, 0.1], 0.46, 0.06, [0.9, 0.3, 0]);
    p.cone('#c8e4ff', [-0.6, 2.2, -0.15], 0.42, 0.8, [2.5, 0, 0]);
    p.can('#8a5fd6', [1.35, 1, 0.75], 0.24, 1.3, [0.9, 0, -0.55]).can(
      GOLD,
      [1.67, 1.4, 1.02],
      0.27,
      0.16,
      [0.9, 0, -0.55],
    );
    for (const x of [-0.35, 0, 0.35])
      p.rod(DARK_WOOD, [1.35, 0.85, 0.6], [1.35 + x, 0, 0.6 + (x ? 0.35 : -0.3)], 0.05);
    p.star('#fff2b0', [-1.75, 3.1, -0.6], 0.26).star('#fff2b0', [1.9, 3.5, -0.8], 0.22);
  },
  gondola: (p, move) => {
    p.cone('#8495b8', [-0.55, 1.5, -0.7], 1.5, 3).cone('#ffffff', [-0.55, 2.5, -0.7], 0.52, 1.02);
    p.cone('#98a8c8', [0.85, 1.05, -0.85], 1.15, 2.1).cone(
      '#ffffff',
      [0.85, 1.72, -0.85],
      0.44,
      0.8,
    );
    p.rod(DARK_WOOD, [-1.95, 0, 0.75], [-1.95, 2.1, 0.55], 0.09).rod(
      DARK_WOOD,
      [1.95, 0, 0.75],
      [1.95, 2.7, 0.55],
      0.09,
    );
    p.rod('#4a5478', [-2.1, 2.05, 0.55], [2.1, 2.68, 0.55], 0.03);
    const cabin = move('ride', 0.6, 1.1);
    cabin.rod('#4a5478', [0, 2.35, 0.55], [0, 1.9, 0.55], 0.04);
    cabin
      .box('#ea4f5f', [0, 1.35, 0.55], [1.05, 0.95, 0.75])
      .box('#ffffff', [0, 1.86, 0.55], [1.15, 0.12, 0.85]);
    cabin
      .box('#bfe8ff', [-0.25, 1.5, 0.94], [0.36, 0.38, 0.03])
      .box('#bfe8ff', [0.25, 1.5, 0.94], [0.36, 0.38, 0.03]);
    cabin.box(GOLD, [0, 1.08, 0.94], [1.05, 0.1, 0.03]);
  },
  picnic: (p, move) => {
    for (let x = 0; x < 6; x++)
      for (let z = 0; z < 4; z++)
        p.box(
          (x + z) % 2 ? '#ffffff' : '#f0627c',
          [-1.5 + x * 0.6, 0.05, -0.55 + z * 0.6],
          [0.6, 0.08, 0.6],
        );
    p.can('#c98d4d', [-0.95, 0.5, -0.15], 0.62, 0.8).ring(
      '#a86f3f',
      [-0.95, 0.88, -0.15],
      0.62,
      0.07,
      [Math.PI / 2, 0, 0],
    );
    p.ring('#a86f3f', [-0.95, 0.9, -0.15], 0.55, 0.06, undefined, 0.5);
    p.ball('#ff6f6f', [-1.15, 1, 0], 0.22)
      .ball('#8fd46b', [-0.8, 1.02, -0.1], 0.2)
      .ball('#ffb84a', [-0.95, 1, 0.2], 0.2);
    p.can('#ffffff', [0.85, 0.13, 0.55], 0.95, 0.07);
    for (let slice = 0; slice < 7; slice++) {
      const a = (slice / 8) * Math.PI * 2 + 0.6;
      p.cone('#ffd36b', [0.85 + Math.cos(a) * 0.42, 0.24, 0.55 + Math.sin(a) * 0.42], 0.3, 0.75, [
        Math.PI / 2,
        0,
        -a + Math.PI / 2,
      ]);
      p.ball('#e8503a', [0.85 + Math.cos(a) * 0.55, 0.42, 0.55 + Math.sin(a) * 0.55], 0.1);
    }
    p.rod('#ffffff', [0.9, 0, -0.75], [1.05, 2.7, -0.75], 0.05);
    const shade = move('sway', 1.1, 0.03);
    ['#ff7f9f', '#ffffff', '#ff7f9f'].forEach((c, ring) =>
      shade.dome(c, [1.05, 2 + ring * 0.13, -0.75], [1.35 - ring * 0.42, 0.72, 1.2 - ring * 0.38]),
    );
  },
  scales: (p, move) => {
    p.box('#c9c2ae', [0, 0.18, 0], [2, 0.36, 1.2]).box('#ddd6c2', [0, 0.45, 0], [1.4, 0.22, 0.9]);
    p.can('#d2cab4', [0, 1.55, 0], 0.26, 2.1).ball(GOLD, [0, 2.72, 0], 0.27);
    const beam = move('sway', 1.2, 0.07);
    beam.rod(GOLD, [-1.7, 2.62, 0], [1.7, 2.62, 0], 0.09);
    for (const x of [-1.6, 1.6]) {
      for (const dx of [-0.55, 0.55]) beam.rod('#b98f2c', [x, 2.6, 0], [x + dx, 1.45, 0], 0.025);
      beam.dome('#ffd95e', [x, 1.42, 0], [0.72, 0.3, 0.72], [Math.PI, 0, 0]);
    }
    beam.ball('#ef6b6b', [-1.75, 1.6, 0.1], 0.26).ball('#8fd46b', [-1.4, 1.58, 0.15], 0.24);
    beam.can('#7a86a8', [1.6, 1.65, 0], 0.32, 0.46).can('#8d99ba', [1.6, 1.95, 0], 0.14, 0.18);
  },
  'beaver-bridge': (p, move) => {
    p.box('#4fb9dc', [0, 0.05, 0.4], [4.2, 0.1, 1.15]);
    p.ball('#8fdcef', [-1.1, 0.1, 0.5], [0.5, 0.03, 0.09]).ball(
      '#8fdcef',
      [0.9, 0.1, 0.3],
      [0.45, 0.03, 0.08],
    );
    for (let log = 0; log < 6; log++)
      p.can(log % 2 ? '#b97d47' : '#a86f3f', [-1.05 + log * 0.42, 0.42, 0.4], 0.2, 1.7, [
        Math.PI / 2,
        0,
        0,
      ]);
    for (const z of [-0.45, 1.25])
      for (const x of [-1.3, 1.3]) p.can(DARK_WOOD, [x, 0.55, z], 0.12, 1.1);
    p.dome('#8f623a', [-0.2, 0, -1.05], [1.35, 1.1, 0.85]);
    for (let twig = 0; twig < 7; twig++)
      p.rod(
        twig % 2 ? '#7d4f2b' : '#b98252',
        [-1.4 + twig * 0.4, 0.2, -0.4],
        [-0.9 + twig * 0.24, 1.15, -0.95],
        0.06,
      );
    const beaver = move('bob', 2.4, 0.06);
    beaver
      .ball('#9b6238', [0.95, 1.08, 0.45], [0.46, 0.55, 0.42])
      .ball('#d9a872', [0.95, 1, 0.72], [0.3, 0.38, 0.22]);
    beaver
      .ball('#a86c40', [0.95, 1.78, 0.5], [0.42, 0.37, 0.37])
      .ball('#e0b684', [0.95, 1.66, 0.82], [0.25, 0.17, 0.15])
      .ball(INK, [0.95, 1.77, 0.96], 0.075);
    beaver.box('#ffffff', [0.95, 1.5, 0.9], [0.16, 0.16, 0.05]);
    for (const x of [0.75, 1.15]) {
      eye(beaver, x, 1.9, 0.76, 0.1);
      beaver.ball('#8a5530', [x + (x > 0.95 ? 0.16 : -0.16), 2.1, 0.45], 0.12);
    }
    beaver.ball('#6f4526', [1.5, 0.78, 0.2], [0.5, 0.09, 0.28], [0, 0, 0.35]);
  },
  'pattern-weaver': (p, move) => {
    // Tilda's loom, a festival blanket on it, and the weaver bird herself on the upper beam.
    for (const x of [-1.45, 1.45]) {
      p.can('#5f3d22', [x, 0.09, 0], 0.4, 0.18).can(WOOD, [x, 1.4, 0], 0.13, 2.8);
      for (const y of [0.7, 1.9]) p.can(GOLD, [x, y, 0], 0.17, 0.08);
      p.ball(GOLD, [x, 2.9, 0], 0.2);
    }
    for (const y of [0.5, 2.6]) p.can('#dca869', [0, y, 0], 0.13, 3.2, [0, 0, Math.PI / 2]);
    const cloth = ['#3f3a78', '#7c2f5b', '#1f5d5a', '#8a4a1f'];
    const beads = ['#ea4b50', '#ffc62e', '#46b04f', '#ff86bd', '#3d8df0', '#f08a35'];
    p.box('#ffe3a6', [0, 1.57, 0.06], [2.4, 1.86, 0.08]);
    cloth.forEach((band, row) => {
      const y = 2.24 - row * 0.44;
      p.box(band, [0, y, 0.12], [2.3, 0.38, 0.06]);
      for (let n = 0; n < 6; n++) {
        const color = beads[(row * 2 + (row % 2 ? n % 3 : n % 2)) % 6]!;
        const at: [number, number, number] = [-0.93 + n * 0.372, y, 0.17];
        if (n % 2) p.box(color, at, [0.22, 0.22, 0.09], [0, 0, Math.PI / 4]);
        else p.ball(color, at, [0.14, 0.14, 0.07]);
      }
    });
    for (let n = 0; n < 9; n++)
      p.rod('#ffe3a6', [-1.1 + n * 0.275, 0.64, 0.08], [-1.1 + n * 0.275, 0.4, 0.12], 0.035);
    const tilda = move('bob', 2.6, 0.07);
    tilda
      .ball('#ffc928', [0.35, 3.05, 0.05], [0.36, 0.4, 0.34])
      .ball('#fff0b8', [0.35, 2.98, 0.24], [0.24, 0.28, 0.2])
      .ball('#d98f1e', [0.7, 3.02, -0.02], [0.12, 0.3, 0.22], [0, 0, 0.3])
      .ball('#d98f1e', [0, 3.02, -0.02], [0.12, 0.3, 0.22], [0, 0, -0.3])
      .ball('#ffc928', [0.35, 3.56, 0.08], [0.31, 0.29, 0.28])
      .ball('#5b3423', [0.35, 3.52, 0.2], [0.26, 0.16, 0.2])
      .cone('#4a4451', [0.35, 3.45, 0.5], 0.09, 0.26, [Math.PI / 2, 0, 0])
      .cone('#ff9f2e', [0.35, 3.92, 0.02], 0.08, 0.26);
    for (const x of [0.23, 0.47]) eye(tilda, x, 3.6, 0.34, 0.09);
  },
  'story-theatre': (p, move) => {
    p.box('#8a5a33', [0, 0.22, 0], [3.7, 0.44, 1.9]).box(
      '#c98a4b',
      [0, 0.47, 0.05],
      [3.5, 0.08, 1.8],
    );
    p.box('#bfe6f7', [0, 1.6, -0.55], [2.9, 2.2, 0.1]);
    p.ball('#fff4b8', [0.62, 2.3, -0.48], [0.24, 0.24, 0.05]);
    p.dome('#8fcf6b', [-0.55, 0.5, -0.45], [0.95, 0.6, 0.1]).dome(
      '#75bd5b',
      [0.7, 0.5, -0.42],
      [0.85, 0.42, 0.1],
    );
    for (const side of [-1, 1]) {
      p.can('#f3dcb0', [side * 1.62, 1.55, 0.55], 0.15, 2.2)
        .can(GOLD, [side * 1.62, 0.56, 0.55], 0.22, 0.16)
        .can(GOLD, [side * 1.62, 2.66, 0.55], 0.22, 0.16);
      // The curtain in folds, drawn aside and tied with a golden cord.
      for (let fold = 0; fold < 4; fold++)
        p.rod(
          fold % 2 ? '#c93a55' : '#e2506b',
          [side * (1.42 - fold * 0.2), 2.6, 0.36],
          [side * (1.42 - fold * 0.05), 0.55, 0.36],
          0.13,
          0.1,
        );
      p.ball(GOLD, [side * 1.32, 1.35, 0.46], [0.22, 0.07, 0.12]);
    }
    for (let swag = 0; swag < 6; swag++)
      p.ball(swag % 2 ? '#c93a55' : '#e2506b', [-1.38 + swag * 0.55, 2.62, 0.5], [0.31, 0.3, 0.13]);
    p.box('#f3dcb0', [0, 2.9, 0.4], [3.8, 0.24, 0.7]).cone('#e2506b', [0, 3.4, 0.2], 1.5, 0.85);
    p.star(GOLD, [0, 3.06, 0.86], 0.3).ball(GOLD, [0, 3.88, 0.2], 0.13);
    const fox = move('bob', 2.6, 0.07);
    fox.cone('#5b83d6', [-0.42, 0.86, 0.35], 0.36, 0.95).ball('#f08a3c', [-0.42, 1.48, 0.38], 0.35);
    fox.ball(CREAM, [-0.42, 1.38, 0.64], [0.2, 0.15, 0.14]).ball(INK, [-0.42, 1.44, 0.78], 0.05);
    for (const dx of [-0.2, 0.2])
      fox.cone('#f08a3c', [-0.42 + dx, 1.84, 0.34], 0.12, 0.28, [0, 0, -dx]);
    eye(fox, -0.55, 1.56, 0.64, 0.08);
    eye(fox, -0.29, 1.56, 0.64, 0.08);
    const frog = move('bob', 3.1, 0.06);
    frog
      .cone('#ffcf5c', [0.5, 0.82, 0.4], 0.36, 0.85)
      .ball('#7cc45a', [0.5, 1.36, 0.42], [0.38, 0.31, 0.33]);
    frog.ball('#d9efb0', [0.5, 1.24, 0.66], [0.24, 0.13, 0.12]);
    eye(frog, 0.34, 1.62, 0.56, 0.12);
    eye(frog, 0.66, 1.62, 0.56, 0.12);
    for (let light = 0; light < 5; light++)
      p.ball('#fff0a0', [-1.4 + light * 0.7, 0.55, 0.98], 0.1);
  },
  market: (p, move) => {
    p.box(WOOD, [0, 0.5, 0.25], [2.8, 1, 0.9]).box('#c98d56', [0, 1.04, 0.3], [3, 0.12, 1.15]);
    for (const x of [-1.35, 1.35])
      p.rod(DARK_WOOD, [x, 0, -0.45], [x, 2.5, -0.45], 0.08).rod(
        DARK_WOOD,
        [x, 1, 0.75],
        [x, 2.15, 0.75],
        0.06,
      );
    for (let stripe = 0; stripe < 7; stripe++) {
      const c = stripe % 2 ? '#ffffff' : '#ef5a78';
      p.box(c, [-1.38 + stripe * 0.46, 2.36, 0.2], [0.46, 0.1, 1.65], [0.28, 0, 0]);
      p.ball(c, [-1.38 + stripe * 0.46, 2.1, 0.98], [0.23, 0.2, 0.08]);
    }
    for (const [x, c] of [
      [-1, '#ff5f5f'],
      [0, '#ffb84a'],
      [1, '#8fd46b'],
    ] as const) {
      p.box('#e2b27a', [x, 1.2, 0.35], [0.82, 0.24, 0.72]);
      for (let fruit = 0; fruit < 5; fruit++)
        p.ball(
          c,
          [x - 0.24 + (fruit % 3) * 0.24, 1.42 + (fruit > 2 ? 0.14 : 0), 0.28 + (fruit % 2) * 0.24],
          0.16,
        );
    }
    const coin = move('spin', 1.6, 1);
    coin
      .can(GOLD, [0, 3.15, 0], 0.42, 0.12, [Math.PI / 2, 0, 0])
      .can('#ffe48a', [0, 3.15, 0], 0.3, 0.15, [Math.PI / 2, 0, 0]);
  },
  'clock-tower': (p, move) => {
    p.box('#c96f55', [0, 1.35, 0], [1.4, 2.7, 1.3])
      .box('#e8dcc8', [0, 0.14, 0], [1.75, 0.28, 1.65])
      .box('#e8dcc8', [0, 2.72, 0], [1.65, 0.18, 1.55]);
    p.cone('#4a78c0', [0, 3.42, 0], 1.22, 1.3).ball(GOLD, [0, 4.12, 0], 0.13);
    p.can('#fffaf0', [0, 2, 0.68], 0.56, 0.1, [Math.PI / 2, 0, 0]).ring(
      GOLD,
      [0, 2, 0.74],
      0.56,
      0.07,
    );
    for (let hour = 0; hour < 12; hour++) {
      const a = (hour / 12) * Math.PI * 2;
      p.ball(INK, [Math.sin(a) * 0.43, 2 + Math.cos(a) * 0.43, 0.75], 0.035);
    }
    p.rod(INK, [0, 2, 0.79], [-0.2, 2.2, 0.79], 0.045);
    p.rod(INK, [0, 2, 0.81], [0.08, 2.36, 0.81], 0.03);
    p.dome('#7d4f2b', [0, 0.25, 0.63], [0.3, 0.75, 0.1]);
    for (const [x, s] of [
      [-1.45, 0.9],
      [1.45, 0.75],
    ] as const) {
      p.box('#ffe7c4', [x, 0.42 * s, 0.35], [1 * s, 0.84 * s, 0.9 * s]).cone(
        '#e2654f',
        [x, 1.12 * s, 0.35],
        0.8 * s,
        0.65 * s,
      );
      p.box('#ffd36b', [x, 0.45 * s, 0.35 + 0.46 * s], [0.26 * s, 0.28 * s, 0.03]);
    }
    const bell = move('sway', 2.4, 0.16);
    bell.dome(GOLD, [0, 0.98, 0.78], [0.2, 0.24, 0.12]).ball('#c98a00', [0, 0.96, 0.8], 0.06);
  },
  'dragon-duel': (p, move) => {
    p.can('#c9805a', [0, 0.08, 0.1], 2.05, 0.16).can('#eab07e', [0, 0.14, 0.1], 1.7, 0.12);
    for (const x of [-1.75, 1.75]) {
      p.can('#8d8a94', [x, 0.7, -0.75], 0.2, 1.4).dome(
        '#6f6c78',
        [x, 1.4, -0.75],
        [0.34, 0.22, 0.34],
        [Math.PI, 0, 0],
      );
    }
    const flames = move('pulse', 5, 0.1);
    for (const x of [-1.75, 1.75])
      flames
        .cone('#ff8a3d', [x, 1.75, -0.75], 0.23, 0.72)
        .cone('#ffd84a', [x, 1.65, -0.65], 0.14, 0.45);
    const left = move('bob', 2.6, 0.08);
    dragon(left, -0.85, 0.2, 0.1, 1.05, '#ee5a4f', '#ffd9a0');
    const right = move('bob', 2.1, 0.08);
    dragon(right, 0.95, 0.2, 0.35, 0.92, '#4aa9ea', '#d3f1ff');
  },
  'gem-mine': (p, move) => {
    p.gem('#97907f', [-0.5, 0.9, -0.5], [1.75, 2.2, 1.2], [0, 0.4, 0])
      .gem('#aaa392', [0.85, 0.6, -0.55], [1.3, 1.55, 1], [0, 0.9, 0])
      .gem('#857e6f', [-1.5, 0.4, -0.3], [0.8, 0.95, 0.7]);
    p.dome('#2b2438', [-0.25, 0, 0.5], [0.62, 1.15, 0.22]);
    p.rod(WOOD, [-0.92, 0, 0.7], [-0.92, 1.3, 0.7], 0.12)
      .rod(WOOD, [0.42, 0, 0.7], [0.42, 1.3, 0.7], 0.12)
      .box('#b97d47', [-0.25, 1.38, 0.7], [1.72, 0.24, 0.28]);
    p.rod('#8b93a8', [-0.5, 0.06, 0.6], [0.85, 0.06, 1.55], 0.04).rod(
      '#8b93a8',
      [-0.15, 0.06, 0.45],
      [1.3, 0.06, 1.3],
      0.04,
    );
    const cart = move('ride', 0.9, 0.12);
    cart
      .box('#6d5b8e', [1.05, 0.5, 1.05], [0.95, 0.55, 0.72])
      .box('#8a77ae', [1.05, 0.78, 1.05], [1.05, 0.1, 0.82]);
    for (const x of [0.75, 1.35])
      cart.can('#4a4564', [x, 0.2, 1.42], 0.17, 0.08, [Math.PI / 2, 0, 0]);
    cart
      .gem('#ff6fa8', [0.82, 1, 1.05], [0.2, 0.27, 0.2])
      .gem('#5fd6ff', [1.12, 1.05, 1.12], [0.22, 0.3, 0.22])
      .gem('#8fe07c', [1.38, 0.98, 0.98], [0.18, 0.24, 0.18])
      .gem('#ffd23f', [1.05, 1.02, 0.85], [0.18, 0.24, 0.18]);
    p.gem('#5fd6ff', [-1.5, 0.5, 0.75], [0.25, 0.6, 0.25], [0, 0, 0.2]).gem(
      '#c08cff',
      [-1.8, 0.35, 0.55],
      [0.2, 0.42, 0.2],
      [0, 0, 0.45],
    );
  },
  'hundred-garden': (p, move) => {
    for (let x = 0; x < 4; x++)
      for (let z = 0; z < 3; z++) {
        const lit = (x + z * 2) % 3 === 0;
        p.can(lit ? '#ffe489' : '#c9c4ec', [-1.35 + x * 0.9, 0.1, -0.35 + z * 0.78], 0.36, 0.2);
      }
    p.ring('#e7ddff', [0, 1.55, -1.05], 1.15, 0.17).ball(
      '#fff6d0',
      [0, 1.55, -1.12],
      [1.02, 1.02, 0.16],
    );
    const momo = move('bob', 2.8, 0.12);
    momo
      .ball('#ffffff', [0, 0.65, 0.35], [0.44, 0.44, 0.4])
      .ball('#ffffff', [0, 1.28, 0.42], [0.4, 0.36, 0.35]);
    for (const x of [-0.18, 0.18]) {
      momo
        .ball('#ffffff', [x * 1.2, 1.88, 0.35], [0.12, 0.42, 0.09], [0, 0, -x * 0.9])
        .ball('#ffb7cf', [x * 1.2, 1.88, 0.43], [0.065, 0.3, 0.04], [0, 0, -x * 0.9]);
      momo
        .ball(INK, [x, 1.34, 0.74], 0.06)
        .ball('#ffb7cf', [x * 1.5, 1.2, 0.71], [0.07, 0.05, 0.03]);
      momo.ball('#f4efff', [x * 1.4, 0.3, 0.62], [0.15, 0.11, 0.22]);
    }
    momo.ball('#ff8fb0', [0, 1.24, 0.78], 0.045);
    for (const x of [-1.8, 1.8])
      p.rod('#7d6bc0', [x, 0, -0.55], [x, 1.35, -0.55], 0.05).ball(
        '#ffe489',
        [x, 1.55, -0.55],
        [0.22, 0.27, 0.22],
      );
  },
  'glass-workshop': (p) => {
    p.box('#e9c99a', [0, 0.16, 0], [3, 0.32, 1.2]);
    for (const x of [-1.2, 1.2]) p.box('#f4dcb4', [x, 1.35, -0.1], [0.32, 2.2, 0.42]);
    p.ring('#f4dcb4', [0, 2.35, -0.1], 1.2, 0.18, undefined, 0.5);
    const panes = ['#ff7f9f', '#ffc73d', '#6fc8ff', '#8fe07c', '#b58cf0', '#ff9f5c'];
    for (let x = 0; x < 3; x++)
      for (let y = 0; y < 3; y++)
        p.box(
          panes[(x * 2 + y) % 6]!,
          [-0.68 + x * 0.68, 0.68 + y * 0.62, -0.1],
          [0.6, 0.54, 0.12],
        );
    for (let ray = 0; ray < 5; ray++) {
      const a = ((ray + 0.5) / 5) * Math.PI;
      p.cone(panes[ray]!, [Math.cos(a) * 0.58, 2.42 + Math.sin(a) * 0.55, -0.1], 0.3, 0.9, [
        0,
        0,
        a + Math.PI / 2,
      ]);
    }
    p.ball('#fff6d0', [0, 2.4, 0], [0.26, 0.26, 0.12]);
    p.box(WOOD, [1.55, 0.6, 0.95], [0.9, 0.12, 0.6]).box(
      DARK_WOOD,
      [1.55, 0.3, 0.95],
      [0.12, 0.6, 0.5],
    );
    p.gem('#6fc8ff', [1.4, 0.82, 0.95], [0.2, 0.2, 0.08]).box(
      '#ff7f9f',
      [1.75, 0.8, 0.95],
      [0.24, 0.24, 0.08],
      [0, 0, 0.4],
    );
  },
  book: (p, move) => {
    for (const side of [-1, 1]) {
      p.box('#4a62c4', [side * 0.98, 0.92, -0.05], [2, 0.12, 1.75], [0.62, 0, side * 0.16]);
      p.box('#fffaf0', [side * 0.94, 1.03, 0], [1.8, 0.2, 1.56], [0.62, 0, side * 0.16]);
      for (let line = 0; line < 3; line++)
        p.box(
          ['#f0699b', '#ffc73d', '#6fc8ff'][line]!,
          [side * 0.94, 1.32 - line * 0.24, -0.12 + line * 0.34],
          [1.05 - line * 0.18, 0.05, 0.11],
          [0.62, 0, side * 0.16],
        );
    }
    p.rod(DARK_WOOD, [-0.8, 0, -0.4], [0, 0.75, 0], 0.13)
      .rod(DARK_WOOD, [0.8, 0, -0.4], [0, 0.75, 0], 0.13)
      .rod(DARK_WOOD, [0, 0, 0.75], [0, 0.6, 0.15], 0.13);
    const star = move('bob', 1.7, 0.16);
    star.star(GOLD, [0, 2.75, -0.3], 0.62);
    star.star('#ffe9a0', [-1.35, 2.35, -0.3], 0.24).star('#ffe9a0', [1.4, 2.5, -0.3], 0.28);
  },
  'pack-my-suitcase': (p, move) => {
    const leather = '#a85f3a';
    const trim = '#6b3520';
    const lining = '#ffd9e4';
    // The case lies open: a tray in front, the lid leaning back behind it.
    p.box(leather, [0, 0.5, 0.45], [3.3, 0.9, 1.75]).box(lining, [0, 0.94, 0.45], [3, 0.06, 1.45]);
    p.box(trim, [0, 0.93, 1.3], [3.36, 0.14, 0.1]).box(trim, [0, 0.93, -0.4], [3.36, 0.14, 0.1]);
    p.box(leather, [0, 1.85, -0.75], [3.3, 1.75, 0.5], [-0.2, 0, 0]);
    p.box(lining, [0, 1.87, -0.49], [2.96, 1.42, 0.06], [-0.2, 0, 0]);
    p.box(PINK, [0, 1.75, -0.44], [2.96, 0.2, 0.05], [-0.2, 0, 0]);
    for (const side of [-1, 1]) {
      p.box(trim, [side * 0.95, 0.5, 1.34], [0.3, 0.92, 0.06]);
      p.box(GOLD, [side * 0.95, 0.76, 1.4], [0.36, 0.26, 0.08]);
      for (const z of [1.26, -0.36]) p.ball(GOLD, [side * 1.6, 0.16, z], 0.16);
    }
    p.ring(DARK_WOOD, [0, 0.5, 1.38], 0.32, 0.07, [0, 0, Math.PI], 0.5);
    // Folded clothes, and a teddy who has been packed already.
    p.ball('#6cb8f0', [-0.95, 1.05, 0.5], [0.55, 0.28, 0.6]);
    p.ball('#ffd45e', [-0.85, 1.24, 0.35], [0.45, 0.2, 0.45]);
    p.ball('#c98a4e', [0.1, 1.3, 0.3], [0.36, 0.42, 0.32]);
    p.ball('#c98a4e', [0.1, 1.92, 0.34], [0.38, 0.35, 0.34]);
    p.ball('#f0cf9c', [0.1, 1.84, 0.62], [0.18, 0.14, 0.12]);
    p.ball(INK, [0.1, 1.9, 0.73], [0.07, 0.05, 0.05]);
    for (const side of [-1, 1]) {
      p.ball('#c98a4e', [0.1 + side * 0.3, 2.22, 0.3], 0.15);
      p.ball(INK, [0.1 + side * 0.14, 2, 0.64], 0.05);
      p.ball('#c98a4e', [0.1 + side * 0.38, 1.36, 0.46], [0.13, 0.26, 0.15], [0, 0, side * 0.7]);
    }
    // The next things hop in: a duck, and a beach ball that will not lie still.
    const duck = move('bob', 2.6, 0.45);
    duck.ball(GOLD, [1.05, 1.35, 0.5], [0.42, 0.32, 0.36]).ball(GOLD, [1, 1.78, 0.62], 0.27);
    duck.cone('#ff8f3a', [0.98, 1.74, 0.92], 0.1, 0.22, [Math.PI / 2, 0, 0]);
    for (const side of [-1, 1]) duck.ball(INK, [1 + side * 0.12, 1.86, 0.84], 0.045);
    const ball = move('bob', 1.9, 0.3);
    ball.ball('#ffffff', [-0.95, 2.9, 0.1], 0.42);
    ball.ball(PINK, [-0.95, 2.9, 0.13], [0.15, 0.425, 0.425]);
    ball.ball('#4a9be0', [-0.95, 2.9, 0.13], [0.425, 0.13, 0.425]);
  },
  dragons: (p, move) => {
    for (let twig = 0; twig < 22; twig++) {
      const a = (twig / 22) * Math.PI * 2;
      const b = a + 0.75;
      const y = 0.22 + (twig % 3) * 0.2;
      p.rod(
        ['#a8743f', '#c08d55', '#8a5c32'][twig % 3]!,
        [Math.cos(a) * 1.75, y, Math.sin(a) * 1.25],
        [Math.cos(b) * 1.75, y + 0.12, Math.sin(b) * 1.25],
        0.13,
      );
    }
    p.can('#d8b27a', [0, 0.22, 0], 1.45, 0.3);
    const eggs = move('sway', 2, 0.05);
    for (const [x, z, s, c, d] of [
      [-0.72, 0.15, 0.95, '#ffe0b8', '#f08a4a'],
      [0.75, 0.2, 0.9, '#cfeaff', '#4a9be0'],
      [0.05, -0.45, 1.15, '#e9d5ff', '#9a68dc'],
    ] as const) {
      eggs.ball(c, [x, 0.95 * s, z], [0.56 * s, 0.74 * s, 0.56 * s]);
      for (const [dx, dy, r] of [
        [-0.22, 0.25, 0.12],
        [0.2, 0.05, 0.14],
        [-0.12, -0.25, 0.11],
        [0.12, 0.45, 0.09],
      ] as const)
        eggs.ball(
          d,
          [
            x + dx * s,
            (0.95 + dy) * s,
            z + Math.sqrt(Math.max(0, 1 - (dx / 0.56) ** 2 - (dy / 0.74) ** 2)) * 0.56 * s,
          ],
          [r * s, r * s, 0.04],
        );
    }
    const baby = move('bob', 3, 0.1);
    dragon(baby, 1.75, 0, 0.95, 0.62, '#6ccf7a', '#e6ffd6');
  },
};

/** A treasure chest on the last islet, or the golden cup once every star is won. */
const treasure: Build = (p) => BUILD['treasure-lock']!(p, () => p);
const cup: Build = (p, move) => {
  p.box('#f2e4c6', [0, 0.25, 0], [1.6, 0.5, 1.2]).box('#fff6e2', [0, 0.6, 0], [1.2, 0.24, 0.9]);
  const gold = move('bob', 1.6, 0.05);
  gold.can('#ffbf2e', [0, 0.85, 0], 0.4, 0.2).can(GOLD, [0, 1.15, 0], 0.14, 0.5);
  gold
    .dome(GOLD, [0, 2.1, 0], [0.78, 0.85, 0.78], [Math.PI, 0, 0])
    .ring('#ffe48a', [0, 2.1, 0], 0.76, 0.08, [Math.PI / 2, 0, 0]);
  for (const side of [-1, 1]) gold.ring('#ffbf2e', [side * 0.82, 1.75, 0], 0.3, 0.08);
  gold.star('#fff6cf', [0, 1.72, 0.72], 0.3);
  gold.star(GOLD, [0, 2.85, 0], 0.4);
};

/** A game that has no landmark yet gets a friendly signpost with a star. */
const signpost: Build = (p, move) => {
  p.rod(DARK_WOOD, [0, 0, 0], [0, 2, 0], 0.12).box(WOOD, [0.2, 1.6, 0.1], [1.7, 0.55, 0.16]);
  move('bob', 1.8, 0.1).star(GOLD, [0, 2.7, 0], 0.6);
};

function build(kit: Kit, key: string, make: Build): Landmark {
  const root = new Group();
  const movers: Mover[] = [];
  const moving: Parts[] = [];
  const still = new Parts(kit);
  make(still, (kind, speed, amount) => {
    const parts = new Parts(kit);
    moving.push(parts);
    movers.push({ object: parts.group, kind, speed, amount });
    return parts;
  });
  const bake = (name: string, group: Group): Mesh => {
    const mesh = kit.bake(name, () => group);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };
  root.add(bake(`${key}-still`, still.group));
  const baked = moving.map((parts, index) => {
    const mesh = bake(`${key}-${index}`, parts.group);
    root.add(mesh);
    return { ...movers[index]!, object: mesh };
  });
  return { root, movers: baked };
}

export const buildLandmark = (kit: Kit, id: string): Landmark =>
  build(kit, `landmark-${id}`, BUILD[id] ?? signpost);
export const buildTreasure = (kit: Kit, won: boolean): Landmark =>
  build(kit, won ? 'map-cup' : 'map-treasure', won ? cup : treasure);

/** The games with a landmark of their own. */
export const LANDMARKS = Object.keys(BUILD);

/** Moves a landmark's living parts to where they are at scene time `t`. */
export function animateLandmark(landmark: Landmark, t: number, calm: boolean) {
  for (const { object, kind, speed, amount } of landmark.movers) {
    const wave = calm ? 0 : Math.sin(t * speed);
    if (kind === 'bob') object.position.y = Math.abs(wave) * amount;
    else if (kind === 'sway') object.rotation.z = wave * amount * 0.6;
    else if (kind === 'ride') object.position.set(wave * amount, wave * amount * 0.15, 0);
    else if (kind === 'spin') object.rotation.y = calm ? 0 : t * speed;
    else object.scale.setScalar(1 + wave * amount * 0.35);
  }
}
