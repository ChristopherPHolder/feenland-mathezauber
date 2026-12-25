import type { Parts } from '../parts';
import type { Scene } from './scene';

const INK = '#2b2140';
const TILE = ['#f7f1df', '#a9dccf'] as const;

/** Two round eyes that look down at the table. */
function eyes(p: Parts, xs: readonly number[], y: number, z: number, r: number) {
  for (const x of xs) {
    p.ball('#ffffff', [x, y, z], [r, r, r * 0.6]);
    p.ball(INK, [x, y - r * 0.24, z + r * 0.42], [r * 0.5, r * 0.55, r * 0.3]);
  }
}
/** A wide open mouth with a tongue and two teeth. */
function mouth(p: Parts, x: number, y: number, z: number, w: number, h: number) {
  p.ball('#5a1734', [x, y, z], [w, h, 0.14]);
  p.ball('#ff7f92', [x, y - h * 0.45, z + 0.09], [w * 0.6, h * 0.42, 0.09]);
  for (const side of [-1, 1])
    p.ball('#fffdf4', [x + side * w * 0.42, y + h * 0.66, z + 0.11], [0.12, 0.15, 0.06]);
}

const picky: Scene = (p, move, put) => {
  // The kitchen floor, in squares.
  for (let n = 0; n < 12; n++)
    p.box(
      TILE[(n + Math.floor(n / 6)) % 2]!,
      [-2.9 + (n % 6) * 1.16, 0.05, n < 6 ? -0.9 : 0.26],
      [1.12, 0.1, 1.12],
    );
  // Two who wait for their dinner: a purple one with horns, and an orange one with one eye.
  const big = move('pulse', 1.7, 0.018);
  big.ball('#8b5cd6', [-1.35, 1.75, -0.75], [1.45, 1.8, 1.05]);
  big.ball('#c9b0f2', [-1.35, 1.1, -0.12], [0.95, 0.95, 0.5]);
  for (const side of [-1, 1])
    big.cone('#ffe3a3', [-1.35 + side * 0.85, 3.55, -0.75], 0.26, 0.85, [0, 0, -side * 0.35]);
  eyes(big, [-1.83, -0.87], 2.75, 0.02, 0.4);
  mouth(big, -1.35, 1.85, 0.27, 0.68, 0.42);
  const small = move('pulse', 2.1, 0.022);
  small.ball('#f08a3a', [1.6, 1.45, -0.75], [1.2, 1.45, 0.95]);
  small.ball('#ffd2a3', [1.6, 0.95, -0.2], [0.8, 0.8, 0.45]);
  for (const n of [-1, 0, 1])
    small.cone('#c9651a', [1.6 + n * 0.5, 2.95 - Math.abs(n) * 0.2, -0.75], 0.2, 0.6, [
      0,
      0,
      -n * 0.4,
    ]);
  eyes(small, [1.6], 2.25, 0.02, 0.52);
  mouth(small, 1.6, 1.35, 0.17, 0.5, 0.3);
  // The table in front of them, with a cloth that hangs over its edge.
  p.can('#fffaf0', [0.05, 0.98, 0.95], 1, 0.14).group.children.at(-1)!.scale.set(3.05, 0.16, 0.95);
  p.can('#e58b6d', [0.05, 0.82, 0.95], 1, 0.3).group.children.at(-1)!.scale.set(3.1, 0.22, 1);
  for (const x of [-2.1, 2.2]) p.rod('#a56a38', [x, 0, 1], [x, 0.8, 1], 0.14);
  // What is on it today: some is good, and some is not.
  const plate = (x: number) => {
    p.can('#ffffff', [x, 1.1, 1], 0.5, 0.08);
    p.can('#dfe6f3', [x, 1.15, 1], 0.34, 0.04);
  };
  plate(-1.95);
  p.ball('#e5332f', [-1.95, 1.42, 1], [0.27, 0.32, 0.27]);
  p.cone('#3fa544', [-1.95, 1.74, 1], 0.2, 0.16);
  plate(-0.65);
  p.can('#2f7fe0', [-0.65, 1.38, 1], 0.32, 0.36);
  p.can('#fffaf0', [-0.65, 1.58, 1], 0.33, 0.05);
  plate(0.7);
  p.ball('#ffcf1a', [0.7, 1.4, 1], [0.38, 0.25, 0.26]);
  plate(2.05);
  p.ball('#e5332f', [2.05, 1.38, 1], [0.42, 0.2, 0.26]);
  for (const side of [-1, 1]) p.ball(INK, [2.05 + side * 0.24, 1.22, 1.22], 0.12);
  // One bite is on its way.
  const bite = move('bob', 2.4, 0.16);
  bite.ball('#3fa544', [0.18, 2.35, 0.75], 0.27);
  bite.rod('#7d4f2b', [0.18, 2.58, 0.75], [0.26, 2.78, 0.75], 0.04);
  // A lamp over the table, and pots by the wall.
  p.rod('#5b4a5f', [3.15, 0, -1.2], [3.15, 4.1, -1.2], 0.09);
  p.rod('#5b4a5f', [3.15, 4.1, -1.2], [2.55, 4.35, -0.9], 0.08);
  const lamp = move('sway', 1.1, 0.03);
  lamp.cone('#ef6f5e', [2.5, 4.1, -0.85], 0.55, 0.5);
  lamp.ball('#ffe9a6', [2.5, 3.82, -0.85], 0.2);
  put('mushroom', -3.4, 1.2, 0.85);
  put('mushroom', 3.35, 1.35, 0.75);
};

export const PICKY_LANDS: Readonly<Record<string, Scene>> = { 'picky-monsters': picky };
