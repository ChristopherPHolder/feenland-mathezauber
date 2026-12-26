import type { Scene } from './scene';

const [INK, CREAM, FOX, FOX_DARK] = ['#2b2140', '#fff6ea', '#ef8a3c', '#7a3d1c'];
const [LEAF, LEAF_DARK, WATER] = ['#8fd05a', '#4e9a3d', '#5cc0e6'];

/** Land in steps, as in the game: a pond in front, clover and a hare above it, and the fox on top. */
const wild: Scene = (p, move, put) => {
  // Three steps of grass.
  p.can('#9a7048', [0.2, 0.3, -0.5], 3.1, 0.7);
  p.can(LEAF!, [0.2, 0.7, -0.5], 3.2, 0.16);
  p.can('#9a7048', [0.3, 1.2, -1.1], 2.3, 1);
  p.can('#7dc24a', [0.3, 1.72, -1.1], 2.4, 0.16);
  p.can('#9a7048', [0.4, 2.1, -1.7], 1.5, 0.8);
  p.can(LEAF!, [0.4, 2.52, -1.7], 1.6, 0.16);
  // The pond, with reeds and somebody green.
  p.ball(WATER!, [-0.3, 0.2, 2.2], [2.5, 0.1, 1.1]);
  p.ball('#c4efff', [-1.1, 0.27, 2], [0.7, 0.04, 0.24]);
  p.ball(LEAF_DARK!, [0.9, 0.3, 2.3], [0.62, 0.05, 0.44]);
  const frog = move('bob', 1.5, 0.05);
  frog.ball('#5fb83c', [0.9, 0.62, 2.3], [0.42, 0.32, 0.36]);
  for (const side of [0.7, 1.1]) {
    frog.ball('#5fb83c', [side, 0.94, 2.38], 0.16);
    frog.ball(INK!, [side, 0.96, 2.52], 0.08);
  }
  for (const [x, tall] of [
    [-2.5, 1.7],
    [-2.2, 2.2],
    [-1.9, 1.5],
  ] as const) {
    p.rod('#4e9a3d', [x, 0.1, 2.3], [x + 0.1, tall, 2.3], 0.05);
    p.ball('#8a5427', [x + 0.1, tall + 0.15, 2.3], [0.13, 0.34, 0.13]);
  }
  // Clover, and the hare that eats it.
  for (const [x, z] of [
    [-2.1, 0.7],
    [-1.2, 1.2],
    [2.5, 0.6],
  ] as const) {
    p.rod(LEAF_DARK!, [x, 0.75, z], [x, 1.25, z], 0.05);
    for (let n = 0; n < 3; n++) {
      const a = (n / 3) * Math.PI * 2 + 0.5;
      p.ball('#3f9438', [x + Math.cos(a) * 0.25, 1.3, z + Math.sin(a) * 0.25], [0.26, 0.09, 0.26]);
    }
    p.ball('#f3b7d8', [x, 1.45, z], 0.2);
  }
  const hare = move('bob', 1.2, 0.08);
  hare.ball('#b98a5c', [1.3, 1.25, 0.95], [0.6, 0.46, 0.4]);
  hare.ball('#b98a5c', [0.75, 1.75, 1.05], [0.36, 0.36, 0.32]);
  hare.ball(CREAM!, [1.9, 1.35, 0.95], 0.18);
  for (const side of [0.9, 1.2])
    hare.ball('#b98a5c', [0.85, 2.35, side], [0.12, 0.46, 0.1], [0, 0, -0.15]);
  hare.ball(INK!, [0.55, 1.82, 1.33], 0.07);
  hare.ball('#e58aa0', [0.4, 1.7, 1.1], 0.08);
  // The fox looks down from the highest step.
  const fox = move('sway', 1, 0.05);
  fox.ball(FOX!, [0.4, 3.25, -1.5], [0.72, 0.8, 0.6]);
  fox.ball(CREAM!, [0.4, 3.2, -1.05], [0.42, 0.55, 0.22]);
  fox.ball(FOX!, [0.4, 4.35, -1.4], [0.82, 0.66, 0.6]);
  fox.ball(CREAM!, [0.4, 4.12, -0.95], [0.44, 0.3, 0.42]);
  fox.ball(INK!, [0.4, 4.22, -0.5], 0.14);
  for (const side of [-1, 1]) {
    fox.cone(FOX!, [0.4 + side * 0.52, 5.05, -1.4], 0.3, 0.75, [0, 0, -side * 0.2]);
    fox.cone(FOX_DARK!, [0.4 + side * 0.52, 5.02, -1.22], 0.16, 0.45, [0, 0, -side * 0.2]);
    fox.ball(INK!, [0.4 + side * 0.33, 4.48, -0.84], 0.1);
    fox.ball(FOX_DARK!, [0.4 + side * 0.3, 2.72, -0.95], [0.18, 0.14, 0.26]);
  }
  fox.ball(FOX!, [1.35, 3, -1.8], [0.62, 0.4, 0.4], [0, 0, 0.5]);
  fox.ball(CREAM!, [1.8, 3.3, -1.8], [0.3, 0.26, 0.26]);
  put('oak', -2.3, -1.6, 1.15);
  put('flowers', 3, 1.7, 0.8);
};

export const WILD_LANDS: Readonly<Record<string, Scene>> = { 'little-wilderness': wild };
