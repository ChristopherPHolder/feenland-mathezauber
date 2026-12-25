import { GOLD, INK } from '../figures';
import type { Parts } from '../parts';
import type { Scene } from './scene';

const COAT = '#33406b';
const BEAK = '#f59a2e';

/** A little penguin, about 1.2 tall at size 1. */
function penguin(p: Parts, x: number, y: number, z: number, s: number, scarf: string) {
  p.ball(COAT, [x, y + 0.46 * s, z], [0.36 * s, 0.46 * s, 0.34 * s]);
  p.ball('#ffffff', [x, y + 0.44 * s, z + 0.17 * s], [0.27 * s, 0.36 * s, 0.2 * s]);
  p.ball(COAT, [x, y + 0.96 * s, z], 0.3 * s);
  p.can(scarf, [x, y + 0.74 * s, z + 0.02 * s], 0.29 * s, 0.13 * s);
  for (const side of [-1, 1]) {
    p.ball(
      '#ffffff',
      [x + side * 0.11 * s, y + 1 * s, z + 0.21 * s],
      [0.11 * s, 0.13 * s, 0.1 * s],
    );
    p.ball(INK, [x + side * 0.11 * s, y + 1.01 * s, z + 0.29 * s], 0.05 * s);
  }
  p.cone(BEAK, [x, y + 0.9 * s, z + 0.36 * s], 0.08 * s, 0.2 * s, [Math.PI / 2, 0, 0]);
}

/** A ferry with a row of seats, all of them taken. */
function ferry(p: Parts, x: number, z: number, hull: string, scarves: readonly string[]) {
  const long = scarves.length * 0.62 + 0.9;
  p.box(hull, [x, 0.38, z], [long, 0.56, 1.15]);
  p.can(hull, [x + long / 2, 0.38, z], 0.575, 0.56);
  p.box('#f7d9a4', [x, 0.65, z], [long - 0.1, 0.06, 0.95]);
  p.can('#ffffff', [x - long / 2 + 0.1, 1, z - 0.2], 0.2, 0.75);
  p.can(GOLD, [x - long / 2 + 0.1, 1.42, z - 0.2], 0.23, 0.16);
  scarves.forEach((scarf, n) =>
    penguin(p, x - ((scarves.length - 1) / 2 - n) * 0.62 + 0.12, 0.66, z, 0.82, scarf),
  );
}

const penguinFerry: Scene = (p, move, put) => {
  // The harbour: a full ferry on its way over, another one filling up, and igloos on the ice.
  p.patch('#4eb0dc', [0, 0.05, -0.1], 3.35, 2.2).patch('#7ccbec', [0.3, 0.062, 0.1], 2.6, 1.5);
  ferry(move('ride', 0.7, 0.4), -0.35, -0.6, '#e2574c', [
    '#f2a93b',
    '#3fae8a',
    '#8a6be0',
    '#4f8fe6',
  ]);
  ferry(move('bob', 1.6, 0.07), -1.55, 0.75, '#3fae8a', ['#e8556d', '#f2a93b']);
  // The shore on the right: home, with a light in the door, and three who wait beside it.
  p.can('#f4faff', [2.25, 0.16, 0.45], 1.5, 0.3).can('#a9daf0', [2.25, 0.07, 0.45], 1.58, 0.16);
  for (const [x, y, z, r] of [
    [2.3, 0.28, 0.1, 1.02],
    [-2.7, 0.05, -1.3, 0.75],
  ] as const) {
    p.dome('#fbfeff', [x, y, z], [r, r * 0.95, r]);
    for (const [up, wide] of [
      [0.3, 0.965],
      [0.6, 0.79],
    ] as const)
      p.can('#a9d3ea', [x, y + r * up, z], r * wide, 0.045);
    p.dome('#e3f2fb', [x, y, z + r * 0.85], [r * 0.46, r * 0.56, r * 0.42]);
    p.dome('#ffbf3f', [x, y, z + r * 1.12], [r * 0.31, r * 0.42, r * 0.18]);
  }
  penguin(move('bob', 3.1, 0.3), 1.1, 0.42, 1.05, 0.95, '#8a6be0');
  penguin(p, 1.62, 0.31, 1.5, 0.9, '#f2a93b');
  penguin(p, 3.25, 0.31, 1.15, 0.95, '#3fae8a');
  put('snowPine', -0.6, -2.3, 1.1);
  put('snowPine', 3.3, -1.6);
  put('buoy', 0.15, 1.35, 0.9);
};

export const ICE_LANDS: Readonly<Record<string, Scene>> = { 'penguin-ferry': penguinFerry };
