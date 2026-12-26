import type { Scene } from './scene';

const [WOOD, WOOD2, FLOOR, WAY, GOLD] = ['#7b4a2c', '#9a6440', '#c18a57', '#f6e2b4', '#e2b04a'];
const [CREAM, FLAME, GLOW] = ['#fff6e2', '#ff9a1f', '#ffe27a'];
const SPINES = ['#c2475a', '#2f8f94', '#5a67b8', '#e0a03a', '#7a56a0', '#5f9a4a'];

/** The Wandering Library: a floor of shelves, one of them on the move, before a wall of books. */
const library: Scene = (p, move, put) => {
  // Two tall bookcases, and an open book on top of them like a roof
  for (const [n, x] of [-2, 0, 2].entries()) {
    p.box(WOOD!, [x, 1.75, -1.9], [1.9, 3.5, 0.7]);
    p.box(WOOD2!, [x, 3.55, -1.9], [2.02, 0.16, 0.86]);
    for (let row = 0; row < 3; row++) {
      p.box('#4a2a1a', [x, 0.75 + row * 1.08, -1.56], [1.66, 0.9, 0.06]);
      for (let k = 0; k < 5; k++) {
        const high = 0.62 + ((k * 7 + row * 5 + n * 3) % 4) * 0.07;
        p.box(SPINES[(k + row * 2 + n * 3) % 6]!, [x - 0.66 + k * 0.33, 0.32 + row * 1.08 + high / 2, -1.48], [0.27, high, 0.2]); // prettier-ignore
      }
    }
  }
  const roof = move('bob', 1.2, 0.08);
  for (const side of [-1, 1]) {
    roof.box('#c2475a', [side * 1.02, 4.28, -1.9], [2.1, 0.14, 1.7], [0, 0, side * 0.32]);
    roof.box(CREAM!, [side * 1, 4.42, -1.9], [1.96, 0.2, 1.56], [0, 0, side * 0.32]);
    for (const z of [-2.3, -1.9, -1.5]) roof.box('#c9b48a', [side * 1.02, 4.54, z], [1.3, 0.02, 0.08], [0, 0, side * 0.32]); // prettier-ignore
  }

  // The floor of the library, with ways and low shelves
  p.box(GOLD!, [0, 0.12, 0.5], [4.5, 0.22, 3.1]);
  const cell = (q: typeof p, x: number, z: number, ways: number) => {
    q.box(FLOOR!, [x, 0.3, z], [1.36, 0.2, 0.92]);
    if (ways & 1) q.box(WAY!, [x, 0.42, z], [1.36, 0.05, 0.36]);
    if (ways & 2) q.box(WAY!, [x, 0.42, z], [0.5, 0.05, 0.92]);
    for (const dx of [-0.48, 0.48])
      for (const dz of [-0.33, 0.33]) {
        q.box(WOOD!, [x + dx, 0.6, z + dz], [0.36, 0.42, 0.24]);
        q.box(SPINES[Math.abs(Math.round(x * 3 + dx * 5 + dz * 7)) % 6]!, [x + dx, 0.86, z + dz], [0.3, 0.12, 0.18]); // prettier-ignore
      }
  };
  for (const [x, z, ways] of [
    [-1.42, -0.46, 3],
    [0, -0.46, 1],
    [1.42, -0.46, 3],
    [-1.42, 1.46, 3],
    [0, 1.46, 1],
    [1.42, 1.46, 1],
  ] as const)
    cell(p, x, z, ways);
  // The row in the middle slides to and fro.
  const row = move('sway', 0.9, 0.05);
  for (const [x, ways] of [
    [-1.42, 2],
    [0, 3],
    [1.42, 2],
  ] as const)
    cell(row, x, 0.5, ways);
  // The book somebody is looking for
  const book = move('bob', 1.9, 0.12);
  book.box('#4f7fe0', [0, 1.55, 0.5], [0.72, 0.95, 0.24], [0, 0.35, 0.1]);
  book.box(CREAM!, [0.03, 1.55, 0.5], [0.66, 0.86, 0.18], [0, 0.35, 0.1]);
  book.ball(GLOW!, [-0.05, 1.62, 0.68], 0.16);

  // Two candles
  const flames = move('pulse', 2.4, 0.12);
  for (const x of [-2.95, 2.95]) {
    p.can(GOLD!, [x, 0.18, 0.1], 0.42, 0.14);
    p.can(CREAM!, [x, 0.85, 0.1], 0.22, 1.2);
    flames.ball(FLAME!, [x, 1.68, 0.1], [0.17, 0.3, 0.17]);
    flames.ball(GLOW!, [x, 1.62, 0.16], [0.09, 0.16, 0.09]);
  }
  put('bush', -3.5, -1.2, 0.9);
  put('flowers', 3.4, 1.7, 0.9);
};

export const MAZE_LANDS: Readonly<Record<string, Scene>> = { 'wandering-library': library };
