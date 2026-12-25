import { eye, INK } from '../figures';
import type { Parts, Xyz } from '../parts';
import type { Scene } from './scene';

const GREEN = '#58b368';
const DARK = '#3a8f55';
const BELLY = '#cfeaa0';
const SHELL = '#c9762a';
const RIM = '#a65a1c';
const PLATE = '#e79a45';

/** One field of land on her shell: a slab of its colour with what grows there. */
type Field = readonly [x: number, z: number, land: 'wood' | 'lake' | 'meadow' | 'sand'];
const FIELDS: readonly Field[] = [
  [-1.2, -0.65, 'wood'],
  [-0.4, -0.65, 'wood'],
  [0.4, -0.65, 'meadow'],
  [1.2, -0.65, 'sand'],
  [-1.2, 0.15, 'lake'],
  [-0.4, 0.15, 'lake'],
  [0.4, 0.15, 'meadow'],
  [1.2, 0.15, 'sand'],
];
const COLOR = { wood: '#2f9a5a', lake: '#3db0ea', meadow: '#a3e05a', sand: '#f7dc93' } as const;

function house(p: Parts, [x, y, z]: Xyz) {
  p.box('#fff1d8', [x, y + 0.13, z], [0.3, 0.26, 0.26]);
  p.cone('#e8573f', [x, y + 0.37, z], 0.27, 0.24, [0, Math.PI / 4, 0]);
}

/** Matilda, who carries the land: she looks to the right and a little to the child. */
function matilda(p: Parts, head: Parts) {
  p.ball(RIM, [0, 0.72, -0.2], [2.15, 0.55, 1.45]).ball(SHELL, [0, 0.98, -0.2], [2.05, 0.5, 1.36]);
  p.box(SHELL, [0, 1.27, -0.25], [3.35, 0.3, 1.8]);
  for (const [x, z] of [
    [-1.55, 0.72],
    [-0.8, 0.92],
    [0, 0.98],
    [0.8, 0.92],
    [1.55, 0.72],
  ] as const)
    p.ball(PLATE, [x, 1.02, z], [0.32, 0.2, 0.2]);
  // Four flippers in the shallows.
  for (const [x, z, turn] of [
    [1.65, 1.15, -0.7],
    [-1.6, 1.1, 0.6],
    [1.5, -1.5, 0.7],
    [-1.5, -1.5, -0.6],
  ] as const)
    p.ball(GREEN, [x, 0.32, z], [0.8, 0.14, 0.32], [0, turn, 0]);
  p.cone(GREEN, [-2.3, 0.55, -0.2], 0.18, 0.6, [0, 0, Math.PI / 2]);
  p.rod(DARK, [1.75, 0.8, 0], [2.45, 1.2, 0.2], 0.36);
  // Her head, which nods.
  head.ball(GREEN, [2.75, 1.5, 0.3], [0.68, 0.62, 0.62]);
  head.ball(BELLY, [2.95, 1.28, 0.45], [0.55, 0.35, 0.5]);
  for (const [x, z] of [
    [2.55, 0.93],
    [3.2, 0.72],
  ] as const)
    eye(head, x, 1.68, z, 0.17);
  head.ball('#ff9d8a', [2.5, 1.32, 0.88], [0.11, 0.07, 0.05]);
  head.rod(INK, [2.8, 1.22, 0.93], [3.2, 1.26, 0.8], 0.03);
  head.ball(DARK, [2.65, 2.08, 0.15], [0.16, 0.06, 0.16]);
}

const turtleLand: Scene = (p, move, put) => {
  // The lagoon she lies in.
  p.patch('#fff6dc', [0.25, 0.05, 0], 3.5, 2.35);
  p.patch('#7ff0e2', [0.25, 0.062, 0], 3.2, 2.08).patch('#35c3d6', [0.25, 0.074, 0], 2.7, 1.65);
  const turtle = move('bob', 1.2, 0.06);
  matilda(turtle, turtle);
  const top = 1.42;
  for (const [x, z, land] of FIELDS) {
    turtle.box(COLOR[land], [x, top + 0.06, z - 0.1], [0.76, 0.16, 0.76]);
    if (land === 'wood')
      for (const [dx, dz, s] of [
        [-0.2, -0.2, 1],
        [0.2, -0.12, 1.15],
        [-0.02, 0.18, 0.8],
      ] as const)
        turtle.cone('#1f7f49', [x + dx, top + 0.14 + 0.4 * s, z - 0.1 + dz], 0.24 * s, 0.8 * s);
  }
  // The brook runs from field to field, so the lake is one piece.
  turtle.box(COLOR.lake, [-0.8, top + 0.055, 0.05], [0.3, 0.16, 0.76]);
  turtle.box(COLOR.meadow, [0.4, top + 0.055, -0.35], [0.76, 0.16, 0.3]);
  house(turtle, [0.3, top + 0.14, 0.05]);
  house(turtle, [0.55, top + 0.14, -0.85]);
  // A palm on the sand.
  turtle.rod('#a86f3f', [1.2, top, -0.85], [1.35, top + 1.15, -0.8], 0.08, 0.06);
  for (let n = 0; n < 6; n++) {
    const a = (n / 6) * Math.PI * 2;
    turtle.ball(
      '#3aa655',
      [1.35 + Math.cos(a) * 0.32, top + 1.12, -0.8 + Math.sin(a) * 0.32],
      [0.36, 0.07, 0.13],
      [0, -a, -0.35],
    );
  }
  // A duck on the lake, and a bunny that hops on the meadow.
  turtle.ball('#ffd23f', [-0.75, top + 0.27, 0.2], [0.2, 0.14, 0.14]);
  turtle.ball('#ffd23f', [-0.6, top + 0.45, 0.2], 0.12).ball(INK, [-0.55, top + 0.49, 0.3], 0.03);
  turtle.cone('#f59a2e', [-0.45, top + 0.44, 0.22], 0.05, 0.13, [0, 0, -Math.PI / 2]);
  const bunny = move('bob', 3, 0.14);
  bunny.ball('#ffffff', [0.72, top + 0.42, 0.18], [0.14, 0.17, 0.13]);
  bunny.ball('#ffffff', [0.72, top + 0.64, 0.22], 0.12);
  for (const side of [-1, 1]) {
    bunny.ball('#ffd3df', [0.72 + side * 0.06, top + 0.84, 0.19], [0.04, 0.14, 0.03]);
    bunny.ball(INK, [0.72 + side * 0.045, top + 0.66, 0.33], 0.02);
  }
  // The next tile drifts by.
  const tile = move('bob', 1.7, 0.09);
  tile.box('#f3d9a4', [-2.9, 0.2, 1.05], [1.05, 0.16, 0.58], [0, 0.35, 0]);
  tile.box(COLOR.meadow, [-3.13, 0.32, 1.13], [0.48, 0.1, 0.5], [0, 0.35, 0]);
  tile.box(COLOR.lake, [-2.67, 0.32, 0.97], [0.48, 0.1, 0.5], [0, 0.35, 0]);
  put('palm', -2.85, -1.35, 1.25);
  put('palm', 2.9, -1.45, 1.15);
  put('flowers', -2.6, -2.05, 1.2);
  put('bush', 2.4, -2.15, 1.1);
  put('seaShell', 3.45, 1.2, 1.1);
};

export const TURTLE_LANDS: Readonly<Record<string, Scene>> = { 'turtle-land': turtleLand };
