import { eye, INK } from '../figures';
import type { Parts, Xyz } from '../parts';
import { CREAM, DARK_WOOD, type Scene } from './scene';

const WALL = '#a895e8';
const WALL_2 = '#c3b4f5';
const ROOF = '#4b3f9e';
const FRAME = '#fff1d8';
const LIGHT = '#ffd95e';
const DARK = '#3a3275';
const FUR = '#8f63c9';
const WING = '#6a43a8';

/** A dark window in its frame: somebody sleeps there. */
function pane(p: Parts, x: number, y: number, z: number) {
  p.box(FRAME, [x, y, z], [0.78, 0.86, 0.12]).box(DARK, [x, y, z + 0.05], [0.6, 0.68, 0.1]);
  p.box(FRAME, [x, y - 0.48, z + 0.1], [0.92, 0.12, 0.26]);
  p.box(FRAME, [x, y, z + 0.09], [0.07, 0.68, 0.06]).box(
    FRAME,
    [x, y, z + 0.09],
    [0.6, 0.07, 0.06],
  );
}

/** Flora the bat with her story book. */
function flora(p: Parts, [x, y, z]: Xyz) {
  p.ball(FUR, [x, y, z], [0.4, 0.42, 0.36]).ball(
    '#e3c9f7',
    [x, y - 0.08, z + 0.16],
    [0.26, 0.28, 0.24],
  );
  for (const side of [-1, 1]) {
    p.cone(FUR, [x + side * 0.24, y + 0.48, z], 0.15, 0.4, [0, 0, -side * 0.25]);
    p.ball(WING, [x + side * 0.72, y + 0.16, z - 0.06], [0.44, 0.24, 0.05], [0, 0, side * 0.5]);
    p.ball(WING, [x + side * 1.16, y + 0.2, z - 0.06], [0.32, 0.16, 0.05], [0, 0, -side * 0.35]);
    eye(p, x + side * 0.15, y + 0.12, z + 0.32, 0.12);
  }
  p.rod(INK, [x - 0.07, y - 0.08, z + 0.37], [x + 0.07, y - 0.08, z + 0.37], 0.02);
  p.box('#ec3f6c', [x, y - 0.38, z + 0.3], [0.56, 0.4, 0.08], [-0.25, 0, 0]);
  p.box(CREAM, [x, y - 0.34, z + 0.35], [0.48, 0.32, 0.05], [-0.25, 0, 0]);
}

const nightHouse: Scene = (p, move, put) => {
  // The crooked house: the upper floor sits askew on the lower one, and the gable looks at us.
  p.box(WALL, [0.35, 0.95, -0.7], [3.7, 1.95, 1.9], [0, 0, 0.02]);
  p.box(WALL_2, [0.25, 2.75, -0.7], [3.95, 1.7, 2], [0, 0, -0.03]);
  p.box(DARK_WOOD, [0.3, 1.9, -0.65], [4.1, 0.14, 2.1], [0, 0, -0.02]);
  p.box(WALL_2, [0.3, 3.55, -0.7], [2.75, 2.75, 1.9], [0, 0, Math.PI / 4]);
  for (const side of [-1, 1])
    p.box(ROOF, [0.3 + side * 1.3, 4.35, -0.65], [3.75, 0.3, 2.3], [0, 0, side * -Math.PI * 0.25]);
  p.rod('#c06a78', [1.75, 4, -1.1], [1.8, 5.5, -1.1], 0.24);
  p.box(CREAM, [1.8, 5.5, -1.1], [0.66, 0.16, 0.66]);
  for (const [x, y] of [
    [-1.05, 2.72],
    [0.28, 2.7],
    [1.6, 2.66],
    [-0.95, 1.05],
    [1.6, 1.05],
  ] as const)
    pane(p, x, y, 0.38);
  p.box(DARK_WOOD, [0.32, 0.7, 0.32], [0.85, 1.35, 0.12]).ball(LIGHT, [0.58, 0.7, 0.42], 0.08);
  // One light is still on in the attic, with a bear in its nightcap.
  p.box(FRAME, [0.3, 4.12, 0.34], [1.2, 1.24, 0.12]);
  move('pulse', 1.4, 0.05).box(LIGHT, [0.3, 4.12, 0.42], [1, 1.04, 0.1]);
  p.ball('#a9683c', [0.3, 3.98, 0.55], [0.36, 0.33, 0.2]);
  p.ball('#ecc596', [0.3, 3.9, 0.7], [0.17, 0.12, 0.1]).ball(INK, [0.3, 3.95, 0.8], 0.055);
  p.cone('#ec3f6c', [0.36, 4.42, 0.58], 0.26, 0.42, [0, 0, -0.35]).ball(
    CREAM,
    [0.5, 4.62, 0.6],
    0.09,
  );
  for (const side of [-1, 1]) {
    p.ball('#a9683c', [0.3 + side * 0.32, 4.2, 0.5], 0.12);
    p.ball(INK, [0.3 + side * 0.14, 4.06, 0.74], 0.05);
  }
  p.box(FRAME, [0.3, 3.5, 0.5], [1.36, 0.13, 0.36]);
  flora(move('bob', 1.8, 0.16), [-2.55, 3.5, 0.9]);
  // The moon and two stars over the garden.
  const sky = move('bob', 0.5, 0.08);
  sky.crescent('#ffe9a0', [3.1, 4.6, -0.9], 0.75);
  sky.star('#fff3c4', [-2.4, 4.9, -1], 0.26).star('#fff3c4', [3.4, 3.1, -0.8], 0.2);
  put('lamp', -2.9, 0.4, 1.1);
  put('lamp', 3.2, 0.5, 1.1);
  put('roundTree', -2.6, -1.7, 1.2);
  put('roundTree', 3, -1.7, 1.1);
  put('bush', 2.3, 1.2, 0.8);
  put('mushroom', -1.8, 1.4, 0.9);
};

export const AWAKE_LANDS: Readonly<Record<string, Scene>> = { 'who-is-awake': nightHouse };
