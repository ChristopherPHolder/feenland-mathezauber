import { eye, INK } from '../figures';
import type { Parts } from '../parts';
import { DARK_WOOD, type Scene, WOOD } from './scene';

const SNOW = '#ffffff';
const SHADE = '#d5e3f4';
const RED = '#e03e52';
const BLUE = '#2f6fd0';

/** A dog that sits and looks at us, about 1.7 tall at size 1. */
function dog(p: Parts, x: number, y: number, z: number, s: number, coat: string, scarf: string) {
  p.ball(coat, [x, y + 0.5 * s, z], [0.42 * s, 0.52 * s, 0.4 * s]);
  p.ball(SNOW, [x, y + 0.5 * s, z + 0.2 * s], [0.29 * s, 0.4 * s, 0.26 * s]);
  p.can(scarf, [x, y + 0.92 * s, z + 0.04 * s], 0.34 * s, 0.2 * s);
  p.ball(coat, [x, y + 1.26 * s, z + 0.05 * s], [0.44 * s, 0.4 * s, 0.38 * s]);
  p.ball(SNOW, [x, y + 1.16 * s, z + 0.2 * s], [0.36 * s, 0.28 * s, 0.28 * s]);
  p.ball(SNOW, [x, y + 1.1 * s, z + 0.44 * s], [0.18 * s, 0.14 * s, 0.17 * s]);
  p.ball(INK, [x, y + 1.18 * s, z + 0.6 * s], [0.09 * s, 0.07 * s, 0.07 * s]);
  for (const side of [-1, 1]) {
    eye(p, x + side * 0.17 * s, y + 1.32 * s, z + 0.4 * s, 0.09 * s);
    p.cone(coat, [x + side * 0.27 * s, y + 1.72 * s, z], 0.15 * s, 0.42 * s, [0, 0, -side * 0.16]);
    p.ball(SNOW, [x + side * 0.22 * s, y + 0.08 * s, z + 0.34 * s], [0.15 * s, 0.1 * s, 0.2 * s]);
  }
}

const village: Scene = (p, move, put) => {
  // The snowfield: white squares with blue gaps, one of them dug open, and a flag on another.
  const [left, front, size] = [-1.75, 1.35, 0.88];
  p.box(
    '#9dbbe0',
    [left + size * 1.5, 0.08, front - size * 1.5],
    [size * 4 + 0.24, 0.12, size * 4 + 0.24],
  );
  for (let x = 0; x < 4; x++)
    for (let z = 0; z < 4; z++) {
      const at = [left + x * size, 0.2, front - z * size] as const;
      if (x === 2 && z === 1) {
        p.box('#7fa3d2', [at[0], 0.13, at[2]], [size - 0.1, 0.06, size - 0.1]);
        // Whose mitten is that?
        p.ball(RED, [at[0], 0.28, at[2]], [0.24, 0.14, 0.28]).ball(
          RED,
          [at[0] + 0.24, 0.26, at[2] + 0.06],
          0.12,
        );
      } else p.box((x + z) % 2 ? SNOW : SHADE, [...at], [size - 0.1, 0.26, size - 0.1]);
    }
  p.rod(DARK_WOOD, [left, 0.2, front - 3 * size], [left, 2.1, front - 3 * size], 0.07);
  move('sway', 2, 0.16).box(RED, [left + 0.42, 1.78, front - 3 * size], [0.8, 0.5, 0.06]);
  // The dog of the day, and Fips with another idea.
  dog(move('bob', 2.6, 0.12), 2.45, 0.1, 1.05, 1.15, '#5a6b8c', RED);
  dog(p, 3.35, 0.05, -0.35, 0.8, '#f07d2c', BLUE);

  // Two houses up to their windows in snow.
  for (const [x, z, wall, wide] of [
    [-2.75, -1.85, '#c9553f', 1.5],
    [2.05, -2, '#d99a4e', 1.65],
  ] as const) {
    p.box(wall, [x, 0.7, z], [wide, 1.4, 1.3]);
    p.box('#ffe28a', [x - 0.3, 0.78, z + 0.67], [0.34, 0.4, 0.05]);
    p.box('#ffe28a', [x + 0.3, 0.78, z + 0.67], [0.34, 0.4, 0.05]);
    for (const side of [-1, 1])
      p.box(SNOW, [x + side * wide * 0.27, 1.76, z], [wide * 0.8, 0.26, 1.6], [0, 0, -side * 0.72]);
    p.box(WOOD, [x + wide * 0.26, 2.2, z - 0.2], [0.26, 0.7, 0.26]);
    p.box(SNOW, [x + wide * 0.26, 2.58, z - 0.2], [0.34, 0.12, 0.34]);
    p.ball(SNOW, [x - wide * 0.4, 0.12, z + 0.8], [0.6, 0.3, 0.4]);
  }
  // The sledge.
  p.box(WOOD, [-3, 0.42, 0.5], [0.95, 0.12, 0.5], [0, 0.5, 0]);
  for (const side of [-1, 1])
    p.box(RED, [-3 + side * 0.12, 0.16, 0.5 + side * 0.24], [1.25, 0.1, 0.08], [0, 0.5, 0]);
  put('snowPine', -0.4, -2.4, 1);
  put('snowPine', 3.55, -2.1, 1.1);
  put('snowPine', -3.6, -0.7, 0.9);
};

export const SNOW_LANDS: Readonly<Record<string, Scene>> = { 'snow-dogs': village };
