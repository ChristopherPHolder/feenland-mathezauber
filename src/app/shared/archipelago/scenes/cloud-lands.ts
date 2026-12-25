import { GOLD, INK } from '../figures';
import type { Parts } from '../parts';
import type { Scene } from './scene';
import { DARK_WOOD, WOOD } from './scene';

/** A tower of the Cloud City with a light in it, its foot at (x, z). */
function tower(p: Parts, x: number, z: number, h: number, wall: string, roof: string) {
  p.can(wall, [x, h / 2, z], 0.46, h).can('#e4d8fa', [x, h, z], 0.54, 0.12);
  p.cone(roof, [x, h + 0.5, z], 0.66, 0.95).ball(GOLD, [x, h + 1.02, z], 0.1);
  p.box('#ffd257', [x, h * 0.68, z + 0.44], [0.26, 0.42, 0.08]);
  p.ball('#ffd257', [x, h * 0.68 + 0.21, z + 0.44], [0.13, 0.13, 0.04]);
  p.box('#ffd257', [x + 0.12, h * 0.28, z + 0.44], [0.18, 0.28, 0.08]);
  for (const [dx, r] of [
    [-0.45, 0.34],
    [0.4, 0.4],
    [0, 0.3],
  ] as const)
    p.ball('#ffffff', [x + dx, 0.12, z + 0.35], [r, r * 0.7, r]);
}

/** Strips of wool side by side, lying flat, with fringes at both ends. */
function carpet(p: Parts, x: number, y: number, z: number, wool: readonly string[]) {
  const wide = 0.3;
  const long = wool.length * wide;
  wool.forEach((color, n) =>
    p.box(color, [x + (n + 0.5) * wide - long / 2, y, z], [wide, 0.09, 1.3]),
  );
  for (const side of [-1, 1])
    for (let n = 0; n < 5; n++)
      p.box(
        '#fff1c0',
        [x + (side * long) / 2 + side * 0.07, y, z + (n - 2) * 0.26],
        [0.15, 0.05, 0.08],
      );
}

/** Nella the moth, about 0.9 tall. */
function moth(p: Parts, x: number, y: number, z: number) {
  for (const side of [-1, 1]) {
    p.ball(
      '#c9a4ee',
      [x + side * 0.4, y + 0.62, z - 0.08],
      [0.34, 0.3, 0.05],
      [0, side * -0.3, side * 0.5],
    );
    p.ball('#f4b8d6', [x + side * 0.32, y + 0.3, z - 0.07], [0.22, 0.17, 0.05]);
    p.ball(INK, [x + side * 0.09, y + 0.72, z + 0.18], 0.055);
    p.ball('#e58fb8', [x + side * 0.2, y + 1.06, z], 0.06);
    p.rod('#8a5f3a', [x + side * 0.06, y + 0.86, z], [x + side * 0.2, y + 1.06, z], 0.025);
  }
  p.ball('#fff4e0', [x, y + 0.28, z], [0.19, 0.28, 0.17]);
  p.ball('#ffffff', [x, y + 0.5, z], [0.23, 0.13, 0.2]);
  p.ball('#fff4e0', [x, y + 0.7, z], [0.23, 0.21, 0.19]);
}

const flyingCarpets: Scene = (p, move, put) => {
  // The city in the clouds, every window lit.
  tower(p, -2.55, -1.3, 1.7, '#b39adf', '#7a4fa8');
  tower(p, -1.2, -1.75, 2.6, '#b9a5ec', '#f0699b');
  tower(p, 2.75, -1.35, 2, '#a08fdc', '#5a49a5');
  // The frame with a carpet on it, folded at one place.
  for (const x of [0.15, 2.75]) p.can(DARK_WOOD, [x, 1, 0.75], 0.09, 2);
  p.rod(WOOD, [-0.05, 1.95, 0.75], [2.95, 1.95, 0.75], 0.1);
  const wool = ['#2f86c4', '#8fd6ee', '#2f86c4', '#ffffff', '#2f86c4', '#8fd6ee', '#2f86c4'];
  wool.forEach((color, n) =>
    p.box(color, [0.52 + n * 0.29 + (n > 4 ? 0.14 : 0), 1.16, 0.75], [0.28, 1.42, 0.08]),
  );
  // Nella on her way with the next lantern.
  const ride = move('ride', 0.6, 0.45);
  carpet(ride, -1.35, 2.05, 0.75, [
    '#a8324a',
    '#e8623f',
    '#ffc04a',
    '#ffe9b8',
    '#ffc04a',
    '#e8623f',
    '#a8324a',
  ]);
  moth(ride, -1.75, 2.1, 0.8);
  ride.can('#5d3a7e', [-0.85, 2.16, 0.8], 0.2, 0.09);
  ride.can('#ffd257', [-0.85, 2.38, 0.8], 0.15, 0.36);
  ride.cone('#5d3a7e', [-0.85, 2.66, 0.8], 0.24, 0.22);
  put('yarn', -2.9, 0.6);
  put('cloud', 3.4, 0.2, 0.9);
  put('cloud', -0.4, 1.35, 0.7);
};

export const CLOUD_LANDS: Readonly<Record<string, Scene>> = { 'flying-carpets': flyingCarpets };
