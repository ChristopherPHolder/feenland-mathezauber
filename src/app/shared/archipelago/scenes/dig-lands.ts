import type { Parts } from '../parts';
import { type Scene } from './scene';

const STONE = '#c99a63';
const LIGHT = '#e3bd86';
const DARK = '#8d6238';
const SAND = '#f0cb84';
const INK = '#3a2a20';
/** A heart in glazed stones, half of it still under the sand. */
const MOSAIC = ['r.rr.', 'rrrrs', 'rrrss', '.rss.', '..s..'] as const;
const GLAZE: Readonly<Record<string, string>> = { r: '#e0454f', '.': '#58b9e6', s: SAND };

/** A meerkat on its hind legs, its feet at the point given. */
function meerkat(p: Parts, x: number, y: number, z: number, s: number, fur: string, turn = 0) {
  const at = (dx: number, dy: number, dz: number): [number, number, number] => [
    x + (dx * Math.cos(turn) + dz * Math.sin(turn)) * s,
    y + dy * s,
    z + (dz * Math.cos(turn) - dx * Math.sin(turn)) * s,
  ];
  p.ball(fur, at(0, 0.62, 0), [0.34 * s, 0.62 * s, 0.32 * s]);
  p.ball('#fbe9c8', at(0, 0.6, 0.12), [0.22 * s, 0.46 * s, 0.24 * s]);
  p.ball(fur, at(0, 1.42, 0.02), [0.34 * s, 0.32 * s, 0.32 * s]);
  p.ball('#fbe9c8', at(0, 1.32, 0.28), [0.15 * s, 0.12 * s, 0.14 * s]);
  p.ball(INK, at(0, 1.36, 0.42), 0.055 * s);
  for (const side of [-1, 1]) {
    p.ball(DARK, at(side * 0.14, 1.47, 0.26), [0.11 * s, 0.12 * s, 0.08 * s]);
    p.ball('#ffffff', at(side * 0.14, 1.48, 0.33), 0.05 * s);
    p.ball(DARK, at(side * 0.29, 1.6, 0), [0.09 * s, 0.1 * s, 0.07 * s]);
    p.rod(fur, at(side * 0.26, 0.95, 0.06), at(side * 0.14, 0.62, 0.34), 0.08 * s);
    p.ball(fur, at(side * 0.16, 0.06, 0.12), [0.13 * s, 0.08 * s, 0.2 * s]);
  }
}

const digSite: Scene = (p, move, put) => {
  // The old wall on two steps, with the mosaic that is coming to light.
  p.box(DARK, [0.2, 0.14, -0.3], [5.2, 0.28, 1.9]).box(STONE, [0.2, 0.4, -0.4], [4.6, 0.26, 1.5]);
  p.box(STONE, [0.2, 2.35, -0.6], [3.9, 3.7, 0.9]).box(DARK, [0.2, 2.25, -0.14], [3.1, 3.1, 0.06]);
  p.box(LIGHT, [-0.1, 4.32, -0.6], [3.6, 0.34, 1.2]).box(LIGHT, [2.05, 4.1, -0.55], [0.5, 0.3, 1]);
  MOSAIC.forEach((row, y) =>
    [...row].forEach((one, x) => {
      const sandy = one === 's';
      p.box(
        GLAZE[one]!,
        [-1 + x * 0.6, 3.45 - y * 0.6, sandy ? -0.02 : -0.08],
        [0.54, 0.54, sandy ? 0.26 : 0.14],
      );
    }),
  );
  // Sand has piled up at its foot.
  p.dome(SAND, [1.7, 0.5, 0.5], [1.05, 0.6, 0.6]).dome(SAND, [0.7, 0.5, 0.55], [0.6, 0.3, 0.45]);

  // A pyramid far behind, and two columns, one of them broken.
  p.cone(LIGHT, [-2.15, 1.2, -2.1], 1.48, 2.4, [0, Math.PI / 4, 0]);
  p.can(STONE, [-2.55, 1.4, -0.2], 0.3, 2.6).box(LIGHT, [-2.55, 2.8, -0.2], [0.86, 0.24, 0.86]);
  p.box(DARK, [-2.55, 0.14, -0.2], [0.86, 0.28, 0.86]);
  p.can(STONE, [3, 0.75, -0.3], 0.3, 1.3, [0, 0, 0.05]).box(
    DARK,
    [3, 0.14, -0.3],
    [0.86, 0.28, 0.86],
  );

  // One digs, one keeps watch on the wall.
  meerkat(p, -0.55, 0.5, 0.85, 1.15, '#d8a566', 0.35);
  meerkat(move('sway', 0.5, 0.1), 1.5, 4.45, -0.6, 1, '#c98f55', -0.3);
  const brush = move('sway', 2.4, 0.22);
  brush.rod('#a5673a', [-0.2, 1.25, 1.3], [0.2, 1.75, 1.05], 0.1);
  brush.ball('#fbe3ae', [0.32, 1.92, 0.9], [0.2, 0.26, 0.2]);

  // A bucket full of sand, a ladder, and what grows here.
  p.can('#4f8fc0', [-1.75, 0.36, 1.05], 0.38, 0.6).dome(
    SAND,
    [-1.75, 0.64, 1.05],
    [0.36, 0.24, 0.36],
  );
  put('cactus', 3.25, 1, 1.25);
  put('palm', -3.35, -0.9, 0.95);
  put('rock', 2.7, -1.7, 1);
};

export const DIG_LANDS: Readonly<Record<string, Scene>> = { 'meerkat-dig': digSite };
