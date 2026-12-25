import { eye, INK } from '../figures';
import type { Parts } from '../parts';
import { DARK_WOOD, type Scene, WOOD } from './scene';

const BARK = '#7a4d2e';
const INSIDE = '#f3dcb1';
const LEAVES = ['#e2822f', '#f0a63a', '#cf5a2c', '#e8c04a'] as const;
const FUR = '#c4602a';
const FUR_DARK = '#a2491c';
const BELLY = '#fbe6cc';
const GOLD = '#ffc21a';

/** A squirrel that sits up, about 1.6 tall at size 1. */
function squirrel(p: Parts, x: number, y: number, z: number, s: number) {
  p.ball(FUR_DARK, [x + 0.5 * s, y + 0.62 * s, z - 0.3 * s], [0.24 * s, 0.6 * s, 0.24 * s]);
  p.ball(FUR, [x + 0.62 * s, y + 1.16 * s, z - 0.3 * s], 0.3 * s);
  p.ball(FUR, [x, y + 0.48 * s, z], [0.36 * s, 0.48 * s, 0.34 * s]);
  p.ball(BELLY, [x, y + 0.46 * s, z + 0.16 * s], [0.24 * s, 0.36 * s, 0.24 * s]);
  p.can('#2a8f8a', [x, y + 0.86 * s, z + 0.02 * s], 0.27 * s, 0.16 * s);
  p.ball(FUR, [x, y + 1.14 * s, z + 0.05 * s], [0.38 * s, 0.33 * s, 0.33 * s]);
  p.ball(BELLY, [x, y + 1.05 * s, z + 0.3 * s], [0.2 * s, 0.14 * s, 0.14 * s]);
  p.ball(INK, [x, y + 1.11 * s, z + 0.43 * s], 0.055 * s);
  for (const side of [-1, 1]) {
    eye(p, x + side * 0.16 * s, y + 1.2 * s, z + 0.32 * s, 0.08 * s);
    p.cone(FUR_DARK, [x + side * 0.22 * s, y + 1.52 * s, z], 0.1 * s, 0.34 * s, [
      0,
      0,
      -side * 0.2,
    ]);
  }
}

const oak: Scene = (p, move, put) => {
  // The hollow oak, cut open: narrow on top, wide at the roots.
  const [x, z] = [0.35, -0.7];
  for (const side of [-1, 1]) {
    p.rod(BARK, [x + side * 0.95, 3.3, z], [x + side * 1.95, 0, z + 0.1], 0.3, 0.42);
    p.ball(BARK, [x + side * 2.15, 0.12, z + 0.35], [0.7, 0.26, 0.45]);
    p.rod(BARK, [x + side * 0.7, 3.3, z - 0.2], [x + side * 1.5, 4.5, z - 0.3], 0.26, 0.16);
  }
  p.box(BARK, [x, 3.3, z], [2.2, 0.3, 0.6]);
  p.box('#6a4227', [x, 1.6, z - 0.42], [3.5, 3.3, 0.3]);
  p.box(INSIDE, [x, 1.75, z - 0.24], [2.6, 2.9, 0.12]);
  for (const side of [-1, 1]) p.box(INSIDE, [x + side * 1.25, 1.1, z - 0.24], [0.8, 1.6, 0.12]);
  // Boards and switches, and a nut on its way down.
  const lies = (color: string, dx: number, y: number, way: number) =>
    p.box(color, [x + dx, y, z + 0.05], [0.86, 0.15, 0.4], [0, 0, -way * 0.45]);
  lies('#2f78b7', 0, 2.75, -1);
  lies(WOOD, -0.55, 2, 1);
  lies(WOOD, 0.6, 2, -1);
  lies('#2f78b7', -1.05, 1.2, -1);
  lies(WOOD, 0.05, 1.2, 1);
  lies(WOOD, 1.15, 1.2, 1);
  p.ball('#ffffff', [x, 2.77, z + 0.28], 0.08).ball('#ffffff', [x - 1.05, 1.22, z + 0.28], 0.08);
  move('bob', 3.2, 0.16).ball(GOLD, [x - 0.02, 2.28, z + 0.16], 0.2);
  // The baskets under it.
  for (const [n, color] of ['#8a4b20', '#8fa63a', '#d3a05c'].entries()) {
    const bx = x - 1.15 + n * 1.15;
    p.can('#c98f4a', [bx, 0.26, z + 0.55], 0.36, 0.42);
    p.can('#a86f33', [bx, 0.47, z + 0.55], 0.4, 0.1);
    p.ball(color, [bx - 0.12, 0.58, z + 0.55], 0.17).ball(color, [bx + 0.14, 0.56, z + 0.6], 0.16);
  }
  // The crown in red and gold.
  const crown = move('sway', 0.9, 0.025);
  const heaps = [
    [-1.5, 4.7, 1.15],
    [1.5, 4.7, 1.15],
    [0, 5.2, 1.45],
    [-0.75, 4.35, 0.95],
    [0.8, 4.35, 0.95],
    [0, 4.4, 1],
  ] as const;
  heaps.forEach(([dx, y, size], n) =>
    crown.ball(
      LEAVES[n % 4]!,
      [x + dx, y, z - 0.35 + (n % 2) * 0.25],
      [size, size * 0.82, size * 0.9],
    ),
  );
  // The squirrel waits for its nut, and the store fills up.
  squirrel(move('bob', 2.4, 0.1), -2.45, 0.05, 0.75, 1.2);
  for (const [nx, nz, color] of [
    [2.7, 0.9, '#8a4b20'],
    [3.1, 1.05, '#d3a05c'],
    [2.9, 0.65, '#8fa63a'],
  ] as const)
    p.ball(color, [nx, 0.2, nz], 0.24);
  p.ball(GOLD, [2.92, 0.5, 0.86], 0.24);
  for (const [lx, lz, n] of [
    [-1.2, 1.5, 0],
    [1.4, 1.35, 2],
    [-3.2, -0.6, 1],
    [3.3, -0.3, 3],
  ] as const)
    p.ball(LEAVES[n]!, [lx, 0.08, lz], [0.22, 0.05, 0.14], [0, lx, 0]);
  p.rod(DARK_WOOD, [2.5, 0.1, -1.9], [3.3, 0.1, -1.4], 0.16);
  put('autumn', -2.9, -1.9, 1);
  put('autumn', 3.1, -2.2, 1.1);
  put('mushroom', -3.35, 0.2, 0.8);
};

export const NUTS_LANDS: Readonly<Record<string, Scene>> = { 'nut-machine': oak };
