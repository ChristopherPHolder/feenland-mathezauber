import { eye, INK } from '../figures';
import type { Xyz } from '../parts';
import { DARK_WOOD, type Scene, WOOD } from './scene';

const SEA = '#3b9bdb';
const BRASS = '#e8b54a';
const FUR = '#a3a8b0';
const RED = '#e2526e';
/** Pieces of land on the big globe: where they are, how big, and their colour on the map. */
const LANDS: readonly (readonly [lon: number, lat: number, size: number, color: string])[] = [
  [18, 14, 0.62, '#ffd05a'],
  [24, -14, 0.48, '#ffd05a'],
  [14, 50, 0.42, '#8fd06f'],
  [70, 52, 0.66, '#f79a72'],
  [100, 32, 0.66, '#f79a72'],
  [78, 20, 0.36, '#f79a72'],
  [134, -25, 0.5, '#f58fa8'],
  [-100, 50, 0.7, '#f2b04e'],
  [-92, 30, 0.42, '#f2b04e'],
  [-60, -8, 0.56, '#5fc084'],
  [-66, -34, 0.36, '#5fc084'],
];

const airfield: Scene = (p, move, put) => {
  // A globe as high as a house, in a brass ring on a wooden foot.
  const [r, high] = [1.55, 2.7];
  p.can(DARK_WOOD, [0, 0.16, 0], 1.25, 0.32).can(WOOD, [0, 0.42, 0], 0.8, 0.24);
  p.rod(WOOD, [0, 0.5, 0], [0, 1.15, 0], 0.3, 0.16);
  p.ring(BRASS, [0, high, 0], r + 0.16, 0.09, [0, 0, 0.4]);
  const globe = move('spin', 0.35, 1);
  // What spins turns round the middle of the island, so that is where the globe stands.
  globe.ball(SEA, [0, high, 0], r);
  for (const [lon, lat, size, color] of LANDS) {
    const [a, b] = [(lon * Math.PI) / 180, (lat * Math.PI) / 180];
    const at: Xyz = [
      Math.sin(a) * Math.cos(b) * r * 0.93,
      high + Math.sin(b) * r * 0.93,
      Math.cos(a) * Math.cos(b) * r * 0.93,
    ];
    globe.ball(color, at, [size, size * 0.86, size], [0, a, 0]);
  }
  globe.ball('#ffffff', [0, high + r * 0.86, 0], [0.62, 0.3, 0.62]);
  globe.ball('#ffffff', [0, high - r * 0.86, 0], [0.7, 0.3, 0.7]);

  // Ria's balloon, ready to go, on its rope.
  const air = move('bob', 0.8, 0.16);
  const [x, z] = [2.75, 0.1];
  air.ball('#ff7a59', [x, 4.1, z], [1.1, 1.2, 1.1]);
  for (const [n, color] of ['#ffe08a', '#4bb7d8', '#ffe08a'].entries())
    air.ball(color, [x + (n - 1) * 0.4, 4.1, z + 0.1], [0.28, 1.22, 1.08]);
  air.can(RED, [x, 2.86, z], 0.42, 0.16);
  for (const [dx, dz] of [
    [-0.38, 0.3],
    [0.38, 0.3],
    [-0.38, -0.3],
    [0.38, -0.3],
  ] as const)
    air.rod(DARK_WOOD, [x + dx, 1.5, z + dz], [x + dx * 1.1, 2.9, z + dz * 1.1], 0.035);
  air.box('#b57a3c', [x, 1.12, z], [1.02, 0.66, 0.9]).box('#d99a58', [x, 1.48, z], [1.14, 0.14, 1]);
  air.ball(RED, [x, 1.62, z], [0.32, 0.3, 0.28]).ball(FUR, [x, 2.05, z], [0.4, 0.34, 0.34]);
  for (const side of [-1, 1]) {
    air.ball(FUR, [x + side * 0.3, 2.34, z], [0.13, 0.14, 0.1]);
    air.ball('#33363d', [x + side * 0.17, 2.06, z + 0.26], [0.17, 0.12, 0.12]);
    eye(air, x + side * 0.16, 2.08, z + 0.37, 0.07);
  }
  air.ball('#f2f4f6', [x, 1.93, z + 0.3], [0.18, 0.13, 0.13]);
  air.ball(INK, [x, 1.98, z + 0.44], 0.05);
  p.rod('#d9c49c', [x - 0.3, 0.8, z], [x - 0.95, 0.06, z + 0.4], 0.035);

  // A signpost to everywhere, and the bags for the journey.
  p.rod(WOOD, [-2.95, 0, 0.2], [-2.95, 2.5, 0.2], 0.1);
  p.box('#ffcf4a', [-2.6, 2.2, 0.26], [1.1, 0.32, 0.1], [0, 0.2, 0.08]);
  p.box('#ff8a6c', [-3.2, 1.76, 0.26], [1.05, 0.32, 0.1], [0, -0.2, -0.06]);
  p.box('#7ccf9a', [-2.65, 1.32, 0.26], [1, 0.32, 0.1], [0, 0.15, -0.04]);
  p.box('#c9743c', [0.95, 0.36, 1.5], [1, 0.66, 0.42], [0, 0.3, 0]);
  p.box('#8a4a24', [0.95, 0.36, 1.5], [0.14, 0.68, 0.44], [0, 0.3, 0]);
  p.box('#4a86c9', [0.87, 0.86, 1.5], [0.72, 0.36, 0.36], [0, -0.1, 0]);
  put('flowers', -1.9, 1.4, 0.9);
  put('roundTree', -3, -1.7, 0.9);
  put('tulip', 3.2, 1.6, 0.9);
};

export const GLOBE_LANDS: Readonly<Record<string, Scene>> = { 'around-the-world': airfield };
