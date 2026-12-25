import { eye, INK } from '../figures';
import type { Parts, Xyz } from '../parts';
import { CREAM, DARK_WOOD, type Scene } from './scene';

const SUN = '#ffb52e';
const BRASS = '#e8b54a';
const RED = '#ec3f6c';
const WALL = '#f3efff';
const DOME = '#6f63cf';

function smiles(p: Parts, [x, y, z]: Xyz, size: number) {
  for (const side of [-1, 1]) eye(p, x + side * size * 0.32, y + size * 0.1, z, size * 0.2);
  p.rod(INK, [x - size * 0.16, y - size * 0.22, z], [x + size * 0.16, y - size * 0.22, z], 0.03);
}

const starGarden: Scene = (p, move, put) => {
  // An orrery as big as a merry-go-round: the Sun on a post, and the planets on brass arms.
  p.can(DARK_WOOD, [0, 0.2, 0], 0.95, 0.4).can(BRASS, [0, 0.46, 0], 0.7, 0.14);
  p.rod(BRASS, [0, 0.4, 0], [0, 2.5, 0], 0.12);
  p.ball(SUN, [0, 2.75, 0], 0.88);
  smiles(p, [0, 2.75, 0.84], 0.88);
  for (let n = 0; n < 8; n++) {
    const a = (n / 8) * Math.PI * 2;
    p.cone('#ffd95e', [Math.cos(a) * 1.05, 2.75 + Math.sin(a) * 1.05, -0.1], 0.17, 0.36, [
      0,
      0,
      a - Math.PI / 2,
    ]);
  }
  const inner = move('spin', 0.55, 1);
  inner
    .rod(BRASS, [0, 1.5, 0], [1.75, 1.5, 0], 0.06)
    .rod(BRASS, [1.75, 1.5, 0], [1.75, 1.9, 0], 0.05);
  inner.ball('#4a9bea', [1.75, 2.2, 0], 0.38).ball('#5cc46c', [1.85, 2.3, 0.2], [0.2, 0.16, 0.2]);
  inner.ball('#5cc46c', [1.62, 2.12, -0.24], [0.18, 0.2, 0.16]);
  inner.rod(BRASS, [0, 1.5, 0], [-1.35, 1.5, 0.3], 0.06).ball('#e2653f', [-1.35, 1.75, 0.3], 0.27);
  const outer = move('spin', 0.24, 1);
  outer
    .rod(BRASS, [0, 1.05, 0], [-2.6, 1.05, 0], 0.06)
    .rod(BRASS, [-2.6, 1.05, 0], [-2.6, 1.4, 0], 0.05);
  outer
    .ball('#f0d49a', [-2.6, 1.85, 0], 0.5)
    .ring('#d9a95a', [-2.6, 1.85, 0], 0.78, 0.09, [Math.PI / 2 - 0.35, 0, 0.2]);

  // The observatory looks out over it.
  p.can(WALL, [-1.9, 1, -2], 1.15, 2).can(DOME, [-1.9, 2.02, -2], 1.25, 0.16);
  p.dome(DOME, [-1.9, 2.1, -2], 1.18);
  p.box('#2a2360', [-1.75, 2.75, -1.25], [0.42, 0.9, 0.5], [-0.5, 0, 0]);
  p.rod(CREAM, [-1.8, 2.55, -1.6], [-1.35, 3.65, -0.7], 0.2, 0.27);
  p.rod(BRASS, [-1.42, 3.5, -0.83], [-1.34, 3.68, -0.68], 0.31);
  p.box(DARK_WOOD, [-1.9, 0.6, -0.85], [0.55, 1.1, 0.12]);

  // A rocket on its pad, ready to go.
  const ship = move('bob', 1.6, 0.08);
  ship.can(WALL, [2.35, 1.75, -1.5], 0.52, 1.9).cone(RED, [2.35, 3.2, -1.5], 0.55, 1.05);
  ship.ball('#46407a', [2.35, 2.15, -1.02], [0.3, 0.3, 0.1]);
  ship.ball('#7cc7ff', [2.35, 2.15, -0.96], [0.22, 0.22, 0.1]);
  for (const [x, z] of [
    [-0.55, 0.2],
    [0.55, 0.2],
    [0, -0.55],
  ] as const)
    ship.cone(RED, [2.35 + x, 0.95, -1.5 + z], 0.3, 1);
  p.can('#8d86b8', [2.35, 0.14, -1.5], 1.05, 0.28);

  // Zip the comet, up to no good.
  const zip = move('ride', 1, 0.5);
  zip.cone('#9fdcff', [1.35, 4.95, -0.5], 0.4, 1.7, [0, 0, -Math.PI / 2 + 0.35]);
  zip.ball('#eafaff', [0.6, 4.65, -0.4], 0.44);
  smiles(zip, [0.56, 4.65, 0.02], 0.42);
  const sky = move('bob', 0.5, 0.08);
  sky.star('#ffe9a0', [-2.7, 4.6, -1], 0.28).star('#fff3c4', [3.4, 4.3, -1], 0.24);
  put('crystal', -3.1, 0.6, 0.9);
  put('crystal', 3.2, 0.7, 1);
  put('rock', 2.4, 1.5, 0.8);
  put('rock', -1.7, 1.7, 0.7);
};

export const PLANETS_LANDS: Readonly<Record<string, Scene>> = { 'runaway-planets': starGarden };
