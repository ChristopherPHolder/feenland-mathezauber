import type { Parts } from '../parts';
import type { Scene } from './scene';

const [PAGE, EDGE, CLOTH, INK] = ['#fff8e7', '#eadbb9', '#8e2f4b', '#2b2140'];
/** How far the back page leans back. */
const LEAN = -0.32;

/** A letter tile, one unit big, made of a few bars. */
function tile(p: Parts, x: number, z: number, color: string, bars: readonly (readonly number[])[]) {
  p.box(color, [x, 0.52, z], [0.92, 0.14, 0.92]);
  for (const [bx, bz, w, d] of bars) p.box(INK!, [x + bx!, 0.61, z + bz!], [w!, 0.06, d!]);
}

const popup: Scene = (p, move, put) => {
  // The front page lies on the grass, the back page leans behind it.
  p.box(CLOTH!, [0, 0.12, 0.62], [7.2, 0.16, 2.75]);
  p.box(EDGE!, [0, 0.26, 0.62], [6.8, 0.18, 2.5]);
  p.box(PAGE!, [0, 0.38, 0.62], [6.7, 0.1, 2.42]);
  p.box(CLOTH!, [0, 2.12, -1.32], [7.2, 3.8, 0.16], [LEAN, 0, 0]);
  p.box(EDGE!, [0, 2.12, -1.16], [6.8, 3.55, 0.18], [LEAN, 0, 0]);
  p.box('#bfe6ff', [0, 2.13, -1.04], [6.7, 3.45, 0.1], [LEAN, 0, 0]);
  // What jumped out of it: hills, a sun, a house and a big whale of paper.
  p.ball('#ffd23e', [2.2, 3.25, -1.2], [0.5, 0.5, 0.1]);
  p.ball('#8fd08a', [-1.9, 0.75, -0.55], [1.7, 1, 0.14]);
  p.ball('#5fb56f', [1.7, 0.6, -0.4], [1.75, 0.85, 0.14]);
  p.box('#ffe3b0', [-2.2, 1.5, -0.3], [1, 0.95, 0.4]);
  p.cone('#e2574c', [-2.2, 2.3, -0.3], 0.85, 0.75, [0, Math.PI / 4, 0]);
  p.box('#8a5232', [-2.2, 1.28, -0.08], [0.3, 0.5, 0.06]);
  const whale = move('bob', 1.5, 0.12);
  whale.ball('#3f8fc4', [0.35, 2.15, 0.1], [1.15, 0.75, 0.55]);
  whale.ball('#d9effb', [0.5, 1.85, 0.22], [0.85, 0.42, 0.48]);
  whale.cone('#3f8fc4', [-0.95, 2.55, 0.1], 0.42, 0.9, [0, 0, 0.9]);
  whale.ball(INK!, [1.05, 2.25, 0.5], 0.1);
  for (const side of [-1, 1])
    whale.rod('#9ad8f5', [0.4, 2.9, 0.1], [0.4 + side * 0.4, 3.45, 0.1], 0.07);
  // A word that is the same in every language, and one of its letters is missing.
  tile(p, -1.95, 0.85, '#c9efc4', [
    [-0.2, 0, 0.12, 0.56],
    [0.2, 0, 0.12, 0.56],
    [0, 0, 0.36, 0.12],
  ]);
  tile(p, -0.97, 0.85, '#c9efc4', [
    [-0.2, 0, 0.12, 0.56],
    [0.2, 0, 0.12, 0.56],
    [0, -0.24, 0.36, 0.12],
    [0, 0.24, 0.36, 0.12],
  ]);
  tile(p, 0.01, 0.85, '#c9efc4', [
    [0, 0, 0.12, 0.56],
    [0, -0.24, 0.5, 0.12],
  ]);
  tile(p, 0.99, 0.85, '#ffd84a', []);
  tile(p, 1.97, 0.85, '#c9efc4', [
    [-0.18, 0, 0.12, 0.56],
    [0.05, 0.24, 0.4, 0.12],
  ]);
  // The bookworm is on its way along the edge.
  const worm = move('sway', 1.3, 0.05);
  for (let n = 0; n < 4; n++)
    worm.ball('#7cc04b', [-2.1 + n * 0.42, 4.05 + (n % 2) * 0.12, -1.75], 0.29);
  worm.ball('#8fd05a', [-0.35, 4.2, -1.7], 0.4);
  for (const x of [-0.48, -0.2]) {
    worm.ball('#ffffff', [x, 4.28, -1.34], 0.13);
    worm.ball(INK!, [x + 0.02, 4.27, -1.24], 0.07);
  }
  p.box('#ffc83a', [2.75, 3.75, -1.4], [0.42, 0.9, 0.06], [LEAN, 0, 0]);
  // A pencil as long as a tree.
  p.rod('#e2574c', [3.75, 0.2, 1.7], [3.2, 0.2, -0.9], 0.17);
  p.cone('#ffe3b8', [3.13, 0.2, -1.16], 0.17, 0.42, [-1.57, 0, 0.2]);
  put('flowers', -3.5, 1.5, 0.8);
};

export const POPUP_LANDS: Readonly<Record<string, Scene>> = { 'popup-book': popup };
