import type { Scene } from './scene';

const [RED, DARK, CREAM, WOOD] = ['#c2513e', '#8f3426', '#fff6e2', '#a9713f'];
const [STRAW, STRAW2, FIELD, SOIL] = ['#f0cf6a', '#d9ad45', '#a9dd77', '#9a6a42'];

/** The Growing Farm: a red barn, hens in their yard, and a truck that waits for the eggs. */
const farm: Scene = (p, move, put) => {
  // The barn, with a silo beside it
  p.box(RED!, [-0.5, 1.15, -1.6], [3, 2.3, 2]);
  p.box(RED!, [-0.5, 2.45, -1.6], [2.2, 0.7, 1.96]);
  for (const side of [-1, 1]) {
    p.box(DARK!, [-0.5 + side * 1.3, 2.62, -1.6], [1.05, 0.16, 2.3], [0, 0, side * -0.95]);
    p.box(DARK!, [-0.5 + side * 0.5, 3.24, -1.6], [1.25, 0.16, 2.3], [0, 0, side * -0.42]);
    p.box(CREAM!, [-0.5 + side * 0.44, 0.75, -0.57], [0.8, 1.45, 0.08]);
    p.box(RED!, [-0.5 + side * 0.44, 0.75, -0.52], [0.12, 1.6, 0.06], [0, 0, side * 0.5]);
    p.box(RED!, [-0.5 + side * 0.44, 0.75, -0.51], [0.12, 1.6, 0.06], [0, 0, side * -0.5]);
  }
  p.box(CREAM!, [-0.5, 2.35, -0.6], [0.72, 0.62, 0.08]);
  p.box('#4a2a1a', [-0.5, 2.35, -0.55], [0.5, 0.42, 0.06]);
  p.can('#dfe6ec', [1.95, 1.45, -1.9], 0.72, 2.9);
  p.ball('#5a8fc4', [1.95, 2.95, -1.9], [0.74, 0.5, 0.74]);
  // A weathercock on the roof
  const cock = move('sway', 1.1, 0.35);
  cock.can('#5a4338', [-0.5, 3.85, -1.6], 0.04, 0.7);
  cock.ball('#ffc42e', [-0.5, 4.25, -1.6], [0.28, 0.2, 0.08]);
  cock.ball('#ffc42e', [-0.72, 4.42, -1.6], [0.12, 0.14, 0.08]);

  // The yard with its fence
  p.box(FIELD!, [-1.2, 0.08, 1.05], [3.4, 0.14, 1.9]);
  for (const x of [-2.9, -2.05, -1.2, -0.35, 0.5]) p.box(CREAM!, [x, 0.35, 2], [0.12, 0.6, 0.12]);
  for (const y of [0.3, 0.52]) p.box(CREAM!, [-1.2, y, 2], [3.4, 0.08, 0.07]);
  for (const z of [0.2, 1.1]) p.box(CREAM!, [-2.9, 0.35, z], [0.12, 0.6, 0.12]);
  for (const y of [0.3, 0.52]) p.box(CREAM!, [-2.9, y, 1.05], [0.07, 0.08, 1.9]);
  const hens = [
    [-2.2, 0.75, 0],
    [-1.05, 1.25, 1],
    [0, 0.6, 2],
  ] as const;
  for (const [x, z, n] of hens) {
    p.ball(STRAW!, [x, 0.17, z], [0.46, 0.09, 0.36]);
    const hen = move('bob', 1.7 + n * 0.35, 0.13);
    hen.ball('#fffaf0', [x, 0.52, z], [0.36, 0.34, 0.32]);
    hen.ball('#fffaf0', [x, 0.88, z + 0.12], [0.21, 0.22, 0.2]);
    hen.ball('#e2383f', [x, 1.12, z + 0.12], [0.06, 0.1, 0.14]);
    hen.ball('#ff9a2e', [x, 0.86, z + 0.34], [0.07, 0.06, 0.1]);
    for (const side of [-1, 1]) hen.ball('#2a2140', [x + side * 0.09, 0.95, z + 0.29], 0.035);
    p.ball('#fff4dd', [x + 0.42, 0.24, z + 0.24], [0.11, 0.14, 0.11]);
  }

  // The truck on its road, with crates of eggs
  p.box(SOIL!, [2.35, 0.06, 1.05], [1.7, 0.1, 3]);
  p.box('#3f9a6a', [2.35, 0.95, 1.95], [1.05, 0.95, 0.85]);
  p.box('#cdeefa', [2.35, 1.15, 2.38], [0.85, 0.42, 0.06]);
  p.box(WOOD!, [2.35, 0.6, 0.75], [1.1, 0.26, 1.6]);
  for (const side of [-1, 1]) {
    p.box('#c98f55', [2.35 + side * 0.52, 0.85, 0.75], [0.08, 0.34, 1.6]);
    p.ball('#ffe9a0', [2.35 + side * 0.34, 0.72, 2.4], 0.1);
    for (const z of [0.3, 1.8]) p.ball('#33304a', [2.35 + side * 0.5, 0.32, z], [0.15, 0.31, 0.31]);
  }
  for (const z of [0.25, 0.75, 1.25])
    for (const x of [2.1, 2.6]) p.ball('#fff4dd', [x, 0.92, z], [0.17, 0.22, 0.17]);

  // Rolls of hay
  p.can(STRAW!, [3.3, 0.5, -1.3], 0.5, 0.8, [0, 0, Math.PI / 2]);
  p.can(STRAW2!, [3.3, 0.5, -1.3], 0.3, 0.84, [0, 0, Math.PI / 2]);
  put('bush', -3.4, -1.3, 0.9);
  put('flowers', -3.6, 1.5, 0.8);
};

export const FARM_LANDS: Readonly<Record<string, Scene>> = { 'growing-farm': farm };
