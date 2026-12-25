import { eye, INK } from '../figures';
import type { Parts } from '../parts';
import type { Scene } from './scene';

const YELLOW = '#ffc22e';
const AMBER = '#ef9f1c';
const RED = '#e8573f';
const GLASS = '#bfeaf7';
const NIGHT = '#2b5d86';

/** The round window in the side of the boat, with its brass frame. */
function porthole(p: Parts, x: number, y: number, z: number, r: number) {
  p.can('#a5670a', [x, y, z], r * 1.25, 0.1, [Math.PI / 2, 0, 0]);
  p.can(NIGHT, [x, y, z + 0.04], r, 0.1, [Math.PI / 2, 0, 0]);
  p.ball(GLASS, [x - r * 0.35, y + r * 0.35, z + 0.09], [r * 0.3, r * 0.2, 0.03]);
}

/** Captain Octopus, who looks out of the hatch, about 1.2 tall. */
function octopus(p: Parts, x: number, y: number, z: number) {
  const pink = '#e8608c';
  p.ball(pink, [x, y + 0.62, z], [0.5, 0.52, 0.46]).ball(pink, [x, y + 0.2, z], [0.42, 0.3, 0.4]);
  for (const side of [-1, 1]) {
    eye(p, x + side * 0.19, y + 0.66, z + 0.4, 0.15);
    p.ball('#ffb3c9', [x + side * 0.34, y + 0.42, z + 0.34], [0.09, 0.06, 0.04]);
    // Arms over the edge of the hatch, one of them waving.
    p.rod(pink, [x + side * 0.32, y + 0.2, z + 0.1], [x + side * 0.72, y + 0.02, z + 0.3], 0.11);
    p.ball(pink, [x + side * 0.72, y + 0.02, z + 0.3], 0.12);
  }
  p.rod(pink, [x + 0.36, y + 0.3, z], [x + 0.95, y + 0.85, z], 0.11, 0.08);
  p.ball(pink, [x + 0.95, y + 0.85, z], 0.11);
  p.ball(INK, [x, y + 0.42, z + 0.41], [0.1, 0.05, 0.04]);
  p.can('#1f4b86', [x, y + 1.06, z], 0.42, 0.12).can('#ffffff', [x, y + 1.2, z], 0.4, 0.2);
  p.ball(YELLOW, [x, y + 1.2, z + 0.4], 0.09);
}

const deepDive: Scene = (p, move, put) => {
  // The blue hole in the reef: the farther in, the deeper.
  p.patch('#fff6dc', [0.2, 0.05, 0.1], 3.35, 2.3);
  p.patch('#63dce0', [0.2, 0.062, 0.1], 3.05, 2.02).patch('#2a9fcf', [0.2, 0.074, 0.1], 2.5, 1.6);
  p.patch('#125a94', [0.2, 0.086, 0.1], 1.85, 1.1);
  // The boat has just come up, water running off its sides.
  const boat = move('bob', 1.5, 0.08);
  boat
    .ball(YELLOW, [0, 0.72, 0.2], [1.75, 0.86, 0.9])
    .ball(AMBER, [0, 0.42, 0.2], [1.6, 0.5, 0.84]);
  boat.can(YELLOW, [0.1, 1.62, 0.15], 0.62, 0.55).can(AMBER, [0.1, 1.92, 0.15], 0.68, 0.12);
  octopus(boat, 0.1, 1.95, 0.15);
  porthole(boat, -0.85, 0.82, 0.96, 0.26);
  porthole(boat, 0, 0.86, 1.07, 0.32);
  porthole(boat, 0.85, 0.82, 0.96, 0.26);
  boat.box(RED, [-1.7, 1.1, 0.2], [0.5, 0.75, 0.12], [0, 0, 0.35]);
  boat.box(RED, [-1.6, 0.6, 0.2], [0.45, 0.1, 1.5]);
  // Its lamp, and the light in front of it.
  boat.can('#4b5b78', [1.72, 0.85, 0.35], 0.26, 0.3, [0, 0, Math.PI / 2]);
  boat.ball('#fff6cf', [1.88, 0.85, 0.35], [0.12, 0.22, 0.22]);
  for (const [x, z] of [
    [-1.75, 0.75],
    [1.75, 0.85],
    [-0.6, 1.3],
    [0.75, 1.32],
  ] as const)
    p.ball('#eafcff', [x, 0.12, z], [0.36, 0.1, 0.16]);
  // The measuring rope with its marks, and the flag of the divers.
  p.rod('#f5dfae', [2.55, 0, -0.9], [2.55, 3.5, -0.9], 0.1);
  for (let mark = 0; mark < 9; mark++) {
    const long = mark % 4 === 0;
    p.box(
      long ? RED : '#ffffff',
      [2.55, 0.35 + mark * 0.34, -0.82],
      [long ? 0.75 : 0.42, 0.1, 0.1],
    );
  }
  p.ball(RED, [2.55, 3.55, -0.9], 0.2);
  // Two fish jump beside the boat.
  const fish = move('bob', 2.3, 0.28);
  for (const [x, y, z, color] of [
    [-2.3, 0.85, -0.5, '#ff8a3d'],
    [-2.75, 0.55, 0.35, '#6a7bf0'],
  ] as const) {
    fish.ball(color, [x, y, z], [0.36, 0.23, 0.14], [0, 0, 0.35]);
    fish.cone(color, [x - 0.42, y - 0.16, z], 0.19, 0.3, [0, 0, -1.2]);
    fish.ball('#ffffff', [x + 0.17, y + 0.12, z + 0.11], 0.07);
    fish.ball(INK, [x + 0.19, y + 0.12, z + 0.17], 0.035);
  }
  for (const [x, z, s] of [
    [-3, -1.2, 1.5],
    [-1.5, -2.05, 1.75],
    [1.4, -2.1, 1.6],
    [3.3, 0.5, 1.2],
  ] as const)
    put('coral', x, z, s);
  put('seaGrass', -2.2, -1.75, 1.7);
  put('seaGrass', 0.3, -2.3, 1.6);
  put('seaGrass', 3.35, -0.35, 1.3);
  put('seaShell', -3.05, 1, 1.35);
};

export const DEEP_LANDS: Readonly<Record<string, Scene>> = { 'deep-dive': deepDive };
