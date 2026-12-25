import { type Grid, RIM } from './jam-layout';

/** What the flat scene and the 3D world paint with. */
export const PINK = '#ff6fae';
export const TEAL = '#2fc6cf';
const OTHERS = ['#ffcf3f', '#ff944d', '#a78bff', '#f26a5a', '#fff0cf', '#b9794a'];
export function colorOf(id: string): string {
  if (id === 'A') return PINK;
  if (id === 'B') return TEAL;
  return OTHERS[(id.charCodeAt(0) - 97) % OTHERS.length]!;
}
export const LEAF = '#7cc552';
export const LEAF_EDGE = '#4f9a3a';
export const VEIN = '#5fae40';
export const CELL = '#a9e07a';
export const DEW = '#9fe3ff';
export const BRANCH_WOOD = '#8a5a36';

/** The outline of the leaf round its cells, with a tip on the left, against the branch. */
export function leafLine({ cols, rows }: Grid): readonly (readonly [x: number, z: number])[] {
  const a = cols / 2 + RIM;
  const b = rows / 2 + RIM;
  const round = 1.1;
  const line: [number, number][] = [];
  const corner = (cx: number, cz: number, from: number) => {
    for (let n = 0; n <= 6; n++) {
      const t = from + (n / 6) * (Math.PI / 2);
      line.push([cx + Math.cos(t) * round, cz + Math.sin(t) * round]);
    }
  };
  corner(a - round, b - round, 0);
  corner(-a + round, b - round, Math.PI / 2);
  // The tip: the left side comes together in a point.
  for (let n = 1; n < 12; n++) {
    const z = (b - round) * (1 - n / 6);
    line.push([-a - 0.5 * (1 - Math.abs(1 - n / 6)) ** 1.6, z]);
  }
  corner(-a + round, -b + round, Math.PI);
  corner(a - round, -b + round, (3 * Math.PI) / 2);
  return line;
}
/** From the stem to the tip, and to both sides between the cells. */
export function veinsOf({
  cols,
  rows,
}: Grid): readonly (readonly [number, number, number, number])[] {
  const veins: [number, number, number, number][] = [[cols / 2 + RIM, 0, -cols / 2 - RIM - 0.4, 0]];
  for (let n = 0; n < 3; n++) {
    const x = cols / 2 - 0.4 - (n * cols) / 3;
    for (const side of [-1, 1]) veins.push([x, 0, x - 1.5, (side * rows) / 2]);
  }
  return veins;
}
/** Bites the snail takes out of the front edge: where, and how big. */
export function bitesOf({ cols, rows }: Grid): readonly (readonly [number, number, number])[] {
  const x = -cols / 2 + 1.1;
  const z = rows / 2 + RIM + 0.04;
  return [
    [x - 0.36, z, 0.27],
    [x, z + 0.02, 0.32],
    [x + 0.38, z, 0.26],
  ];
}
