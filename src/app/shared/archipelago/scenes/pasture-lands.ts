import { dragon, eye, GOLD, INK } from '../figures';
import type { Parts } from '../parts';
import { CREAM, DARK_WOOD, type Scene } from './scene';

const GREENS = ['#4fae45', '#74cc5a'] as const;
const PICKET = '#fbe3b4';
const RAIL = '#d9a765';
/** One square tile of the hill. */
const TILE = 0.8;

/**
 * A pasture of square tiles on its step of the hill, drawn with # for grass, with a picket fence
 * on every side where the grass ends. `x` and `z` are its back left corner.
 */
function pasture(
  p: Parts,
  rows: readonly string[],
  [x, y, z]: readonly [number, number, number],
  gate?: readonly [number, number],
) {
  const grass = (col: number, row: number) => rows[row]?.[col] === '#';
  const picket = (at: readonly [number, number], across: boolean) => {
    const [mx, mz] = at;
    const [dx, dz] = across ? [1, 0] : [0, 1];
    for (const up of [0.2, 0.38])
      p.box(RAIL, [mx, y + up, mz], [across ? TILE : 0.05, 0.06, across ? 0.05 : TILE]);
    for (const along of [-0.32, 0, 0.32]) {
      const [px, pz] = [mx + dx * along * TILE, mz + dz * along * TILE];
      p.box(PICKET, [px, y + 0.27, pz], [across ? 0.13 : 0.06, 0.5, across ? 0.06 : 0.13]);
      p.gem(PICKET, [px, y + 0.52, pz], [across ? 0.09 : 0.04, 0.1, across ? 0.04 : 0.09]);
    }
  };
  rows.forEach((line, row) =>
    [...line].forEach((sign, col) => {
      if (sign !== '#') return;
      const [mx, mz] = [x + (col + 0.5) * TILE, z + (row + 0.5) * TILE];
      p.box('#7a4f2c', [mx, y / 2 - 0.02, mz], [TILE * 0.98, y + 0.02, TILE * 0.98]);
      p.box(GREENS[(col + row) % 2]!, [mx, y + 0.04, mz], [TILE * 0.95, 0.12, TILE * 0.95]);
      if (!grass(col, row - 1)) picket([mx, mz - TILE / 2], true);
      if (!grass(col, row + 1) && !(gate?.[0] === col && gate[1] === row))
        picket([mx, mz + TILE / 2], true);
      if (!grass(col - 1, row)) picket([mx - TILE / 2, mz], false);
      if (!grass(col + 1, row)) picket([mx + TILE / 2, mz], false);
    }),
  );
}

/** A dragon curled up asleep, its tail round its paws; about 1.1 long at size 1. */
function sleeper(
  p: Parts,
  x: number,
  y: number,
  z: number,
  s: number,
  body: string,
  belly: string,
) {
  const at = (dx: number, dy: number, dz: number): [number, number, number] => [
    x + dx * s,
    y + dy * s,
    z + dz * s,
  ];
  p.ball(body, at(0.18, 0.36, 0), [0.62 * s, 0.4 * s, 0.5 * s]);
  p.ball(body, at(-0.45, 0.32, 0.3), [0.4 * s, 0.32 * s, 0.36 * s]);
  p.ball(body, at(-0.55, 0.22, 0.6), [0.26 * s, 0.17 * s, 0.2 * s]);
  for (const side of [-1, 1]) {
    // Closed eyes: two small dark arcs that smile.
    p.ring(INK, at(-0.45 + side * 0.17, 0.42, 0.64), 0.075 * s, 0.02 * s, [0, 0, Math.PI], 0.5);
    p.cone('#ffe1a0', at(-0.45 + side * 0.2, 0.68, 0.2), 0.08 * s, 0.28 * s, [0, 0, -side * 0.3]);
  }
  p.ball(belly, at(0.34, 0.66, 0), [0.44 * s, 0.07 * s, 0.32 * s], [0, 0.5, -0.35]);
  for (let bend = 0; bend < 6; bend++) {
    const angle = 0.3 + bend * 0.36;
    p.ball(
      body,
      at(0.2 + Math.cos(angle) * 0.72, 0.13, Math.sin(angle) * 0.68),
      (0.19 - bend * 0.018) * s,
    );
  }
}

/** A dragon with its nose in the grass. */
function grazer(p: Parts, x: number, y: number, z: number, s: number, body: string, belly: string) {
  const at = (dx: number, dy: number, dz: number): [number, number, number] => [
    x + dx * s,
    y + dy * s,
    z + dz * s,
  ];
  p.ball(body, at(0, 0.62, -0.1), [0.56 * s, 0.42 * s, 0.42 * s]);
  for (const [dx, dz] of [
    [-0.3, 0.1],
    [0.32, 0.1],
    [-0.28, -0.3],
    [0.32, -0.3],
  ] as const)
    p.can(body, at(dx, 0.18, dz), 0.13 * s, 0.4 * s);
  p.ball(body, at(-0.62, 0.42, 0.2), [0.34 * s, 0.3 * s, 0.32 * s]);
  p.ball(body, at(-0.76, 0.24, 0.42), [0.22 * s, 0.16 * s, 0.2 * s]);
  eye(p, x - 0.76 * s, y + 0.56 * s, z + 0.42 * s, 0.09 * s);
  eye(p, x - 0.48 * s, y + 0.56 * s, z + 0.47 * s, 0.09 * s);
  for (const dx of [-0.8, -0.5]) p.cone('#ffe1a0', at(dx, 0.78, 0.1), 0.07 * s, 0.26 * s);
  for (const side of [-1, 1])
    p.ball(
      belly,
      at(0.12, 1.08, -0.1 + side * 0.24),
      [0.36 * s, 0.24 * s, 0.05 * s],
      [side * 0.5, 0, 0.5],
    );
  p.rod(body, at(0.45, 0.62, -0.15), at(1, 0.75, -0.2), 0.16 * s, 0.06 * s);
  p.cone(belly, at(1.08, 0.8, -0.2), 0.12 * s, 0.24 * s, [0, 0, -0.9]);
}

const pastures: Scene = (p, move, put) => {
  // Steps up the hill, a pasture of tiles on each, and somebody at home in every one.
  p.dome('#b3c45a', [0.1, -0.35, -1], [3.6, 1.05, 2.1]);
  p.patch('#ecd9a0', [-0.6, 0.05, 1.75], 1.3, 0.5);
  p.band(
    '#ecd9a0',
    [
      [-0.6, 1.8],
      [-1.6, 1.55],
      [-2.7, 1.9],
      [-3.4, 1.6],
    ],
    0.5,
  );
  pasture(p, ['###', '###'], [-3.15, 0.95, -2.35]);
  pasture(p, ['## ', '###'], [0.65, 0.8, -2.2]);
  pasture(p, ['###', '###'], [-1.95, 0.28, -0.25], [2, 1]);
  // The gate stands open; its sign shows a tile of grass and a golden star.
  for (const x of [-0.38, 0.5])
    p.can(DARK_WOOD, [x, 0.55, 1.4], 0.09, 1.1).ball(GOLD, [x, 1.15, 1.4], 0.14);
  p.box(CREAM, [1.08, 0.85, 1.42], [0.9, 0.5, 0.1], [0, 0, -0.06]);
  p.rod(DARK_WOOD, [1.08, 0, 1.4], [1.08, 0.7, 1.4], 0.08);
  p.box(GREENS[1], [0.87, 0.86, 1.49], [0.3, 0.3, 0.05]).star(GOLD, [1.3, 0.84, 1.5], 0.18);

  const awake = move('bob', 2.3, 0.14);
  dragon(awake, -1.15, 0.4, 0.55, 1, '#ff7a4d', '#ffd3a0');
  const calm = move('pulse', 1.4, 0.03);
  sleeper(calm, 1.65, 0.92, -1.35, 1.2, '#4fa6ee', '#bfe3ff');
  const grazing = move('sway', 1.5, 0.05);
  grazer(grazing, -1.85, 1.06, -1.55, 1.1, '#8a63d2', '#e3d0ff');
  // What the sleeper dreams.
  const dream = move('bob', 1.2, 0.2);
  for (const [x, y, r] of [
    [1.75, 2.2, 0.12],
    [2.1, 2.55, 0.18],
    [2.6, 3, 0.28],
  ] as const)
    dream.ball('#ffffff', [x, y, -1.1], r);

  // The cart that brings the grass.
  p.box('#c98a4b', [2.55, 0.5, 0.75], [1.15, 0.12, 0.72]);
  for (const side of [-1, 1])
    p.box('#a86f3f', [2.55, 0.64, 0.75 + side * 0.36], [1.15, 0.24, 0.06]);
  for (const [x, y, shade] of [
    [2.27, 0.64, 0],
    [2.83, 0.64, 1],
    [2.55, 0.84, 0],
  ] as const)
    p.box('#7a4f2c', [x, y - 0.03, 0.75], [0.52, 0.1, 0.54]).box(
      GREENS[shade],
      [x, y + 0.05, 0.75],
      [0.5, 0.08, 0.52],
    );
  for (const x of [2.2, 2.9])
    p.can(DARK_WOOD, [x, 0.27, 1.16], 0.27, 0.09, [Math.PI / 2, 0, 0]).can(
      GOLD,
      [x, 0.27, 1.22],
      0.08,
      0.06,
      [Math.PI / 2, 0, 0],
    );
  p.rod('#a86f3f', [3.1, 0.5, 0.75], [3.6, 0.7, 0.8], 0.05);
  put('picket', -3.1, 0.75, 1.1);
};

export const PASTURE_LANDS: Readonly<Record<string, Scene>> = { 'dragon-meadows': pastures };
