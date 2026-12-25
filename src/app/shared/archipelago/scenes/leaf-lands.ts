import { eye, INK } from '../figures';
import type { Parts, Xyz } from '../parts';
import type { Scene } from './scene';

const LEAF = '#6fc93f';
const EDGE = '#4aa336';
const CELL = '#bff07c';
const BARK = '#8a5530';
const FELT = '#6f4224';
/** How high the leaf lies, and one of its cells. */
const TOP = 1.02;
const STEP = 0.8;
const cell = (col: number, row: number): readonly [number, number] => [
  (col - 2) * STEP - 0.35,
  (row - 1) * STEP + 0.35,
];

/** Three balls and a head, from its tail to where it looks. */
function caterpillar(p: Parts, [x, z]: readonly [number, number], turn: number, color: string) {
  const [dx, dz] = [Math.cos(turn), Math.sin(turn)];
  const at = (s: number, y: number, side = 0): Xyz => [
    x + dx * s - dz * side,
    TOP + y,
    z + dz * s + dx * side,
  ];
  [-0.62, -0.32, -0.02].forEach((s, n) =>
    p.ball(n === 1 ? '#fff0c9' : color, at(s, 0.34 + (n % 2) * 0.05), 0.29),
  );
  const [hx, hy, hz] = at(0.36, 0.44);
  p.ball(color, [hx, hy, hz], 0.36);
  for (const side of [-1, 1]) {
    eye(p, hx + side * 0.15 + dx * 0.12, hy + 0.08, hz + 0.28, 0.12);
    p.rod(INK, [hx + side * 0.12, hy + 0.3, hz], [hx + side * 0.24, hy + 0.62, hz], 0.03);
    p.ball(INK, [hx + side * 0.24, hy + 0.64, hz], 0.06);
  }
  p.ring(INK, [hx + dx * 0.12, hy - 0.08, hz + 0.33], 0.09, 0.022, [0, 0, Math.PI], 0.5);
}

function blossom(p: Parts, [x, y, z]: Xyz, color: string, r: number) {
  for (let n = 0; n < 5; n++) {
    const a = (n / 5) * Math.PI * 2 + 0.3;
    p.ball(
      color,
      [x + Math.cos(a) * r, y + Math.sin(a) * r, z],
      [r * 0.72, r * 0.5, r * 0.25],
      [0, 0, a],
    );
  }
  p.ball('#ffd23f', [x, y, z + r * 0.2], r * 0.5);
}

const caterpillarJam: Scene = (p, move, put) => {
  // The branch that carries the leaf, with cocoons under it.
  p.rod(BARK, [3.3, 0, -1.15], [3, 2.5, -1.2], 0.34, 0.24);
  p.rod(BARK, [3, 2.45, -1.2], [1.2, 3.35, -1.35], 0.24, 0.17);
  p.rod(BARK, [1.25, 3.33, -1.35], [-1.2, 3.55, -1.4], 0.17, 0.08);
  p.ball(FELT, [3.35, 0.06, -1.1], [0.6, 0.24, 0.5]);
  for (const [x, y, tilt] of [
    [2.2, 3.15, 0.5],
    [0.2, 3.72, 0.3],
    [-1.5, 3.62, -0.2],
    [2.95, 2.75, -0.7],
  ] as const)
    p.ball(LEAF, [x, y, -1.3], [0.5, 0.1, 0.27], [0.5, 0, tilt]);
  for (const [x, y, color] of [
    [1.5, 2.62, '#ffb6d3'],
    [0.55, 2.8, '#9ee7ea'],
  ] as const) {
    p.rod('#fff6e2', [x, y + 0.42, -1.3], [x, y + 0.75, -1.3], 0.03);
    p.ball(color, [x, y, -1.3], [0.24, 0.42, 0.24]);
    for (const up of [-0.16, 0.04, 0.24])
      p.can('#fff6e2', [x, y + up, -1.3], 0.25 - Math.abs(up) * 0.16, 0.05);
  }
  // The leaf: a broad green table with cells, and its tip to the left.
  p.rod(EDGE, [0, 0, 0.3], [0, TOP - 0.1, 0.3], 0.3, 0.55);
  p.rod(EDGE, [1.8, TOP - 0.08, 0.35], [3.1, 1.3, -1], 0.11);
  p.ball(EDGE, [-0.35, TOP - 0.1, 0.35], [2.55, 0.2, 1.62]);
  p.ball(LEAF, [-0.35, TOP - 0.02, 0.35], [2.46, 0.16, 1.54]);
  p.cone(LEAF, [-3, TOP - 0.05, 0.35], 0.52, 0.95, [0, 0, Math.PI / 2]);
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 5; col++) {
      if (row !== 1 && (col === 0 || col === 4)) continue;
      const [x, z] = cell(col, row);
      p.box(CELL, [x, TOP + 0.11, z], [STEP * 0.88, 0.1, STEP * 0.88]);
    }
  // Rosa to and fro in her row; two lie in her way, and one looks on.
  caterpillar(move('ride', 0.9, 0.45), [cell(1, 1)[0] - 0.3, cell(1, 1)[1]], 0, '#f0699b');
  caterpillar(p, [cell(3, 1)[0], cell(3, 0)[1] + 0.45], Math.PI / 2, '#ffb02e');
  caterpillar(p, [cell(1, 2)[0] + 0.2, cell(1, 2)[1]], 0, '#9a78ee');
  blossom(p, [2.55, TOP + 0.55, 0.4], '#ff6fa5', 0.3);
  p.rod(EDGE, [2.55, 0, 0.3], [2.55, TOP + 0.45, 0.36], 0.05);
  // One is a butterfly already.
  const wings = move('bob', 2.4, 0.3);
  for (const side of [-1, 1]) {
    wings.ball(
      '#ffb02e',
      [-2.1 + side * 0.34, 2.75, 0.1],
      [0.36, 0.44, 0.05],
      [0, -side * 0.35, -side * 0.6],
    );
    wings.ball(
      '#ffd95e',
      [-2.1 + side * 0.28, 2.32, 0.12],
      [0.24, 0.28, 0.05],
      [0, -side * 0.35, side * 0.5],
    );
    wings.ball(
      '#ffffff',
      [-2.1 + side * 0.42, 2.85, 0.17],
      [0.1, 0.12, 0.05],
      [0, -side * 0.35, 0],
    );
    wings.rod(INK, [-2.1, 2.95, 0.12], [-2.1 + side * 0.18, 3.25, 0.14], 0.025);
  }
  wings.ball(INK, [-2.1, 2.58, 0.14], [0.08, 0.42, 0.08]);
  put('flowers', -2.6, -1.6, 1.3);
  put('mushroom', -3.2, -0.9, 1.1);
  put('bush', 0.9, -2.2, 1.2);
  put('flowers', 3.3, 1.2, 1.2);
};

export const LEAF_LANDS: Readonly<Record<string, Scene>> = { 'caterpillar-jam': caterpillarJam };
