import { INK } from '../figures';
import { CREAM, DARK_WOOD, type Scene } from './scene';

const ORANGE = '#ff8a5c';
const PEACH = '#ffb691';
const TEAL = '#3f8f8a';
const MINT = '#8fd0c8';
const STEEL = '#b9c4d6';
const YELLOW = '#ffd257';
const BLUE = '#6cc6ff';
const GREEN = '#8fd968';
const PINK = '#ff7d93';
const HOLE = '#2b2347';

const robotYard: Scene = (p, move, put) => {
  // A robot as big as a house has nodded off against its own workshop: the belly is still open.
  p.box('#c9552c', [-0.95, 0.3, 0.55], [0.95, 0.6, 1.3]).box(
    '#c9552c',
    [0.95, 0.3, 0.55],
    [0.95, 0.6, 1.3],
  );
  p.box(ORANGE, [0, 1.9, 0], [3.2, 2.8, 1.5]);
  p.box(PEACH, [0, 1.9, 0.72], [2.7, 2.3, 0.16]).box(HOLE, [0, 1.9, 0.8], [2.2, 1.9, 0.08]);
  // Two parts are in, and one is still missing.
  p.box(BLUE, [-0.55, 1.45, 0.88], [1, 0.9, 0.2]).box(GREEN, [0.55, 1.2, 0.88], [1, 0.42, 0.2]);
  p.box(GREEN, [0.8, 1.6, 0.88], [0.5, 0.42, 0.2]);
  p.ball(YELLOW, [-0.75, 1.6, 1], [0.14, 0.14, 0.06]).ball(
    PINK,
    [-0.35, 1.6, 1],
    [0.14, 0.14, 0.06],
  );
  // Its arms hang down.
  for (const side of [-1, 1]) {
    p.rod(STEEL, [side * 1.65, 2.8, 0], [side * 2.1, 1.3, 0.3], 0.2);
    p.ball(ORANGE, [side * 2.12, 1.12, 0.32], 0.36);
  }
  const head = move('bob', 0.7, 0.07);
  head.can(STEEL, [0, 3.45, 0], 0.4, 0.4).box(ORANGE, [0, 4.3, 0.05], [2.4, 1.6, 1.4]);
  head.box(PEACH, [0, 4.25, 0.76], [2, 1.15, 0.08]);
  for (const side of [-1, 1]) {
    head.rod(INK, [side * 0.72, 4.42, 0.84], [side * 0.5, 4.32, 0.84], 0.055);
    head.rod(INK, [side * 0.5, 4.32, 0.84], [side * 0.28, 4.42, 0.84], 0.055);
    head.can(STEEL, [side * 1.32, 4.3, 0.05], 0.3, 0.3, [0, 0, Math.PI / 2]);
  }
  head.rod(INK, [-0.16, 3.98, 0.84], [0.16, 3.98, 0.84], 0.05);
  head.rod(STEEL, [0, 5.1, 0.05], [0, 5.55, 0.05], 0.07).ball(YELLOW, [0, 5.7, 0.05], 0.24);

  // The missing part is on its way: it hangs on a little crane.
  p.can(DARK_WOOD, [2.75, 0.14, -0.4], 0.7, 0.28).rod(
    YELLOW,
    [2.75, 0.2, -0.4],
    [2.75, 4.1, -0.4],
    0.16,
  );
  p.rod(YELLOW, [3.2, 4, -0.7], [1.6, 4, 0.9], 0.13);
  const part = move('bob', 1.1, 0.14);
  part.rod(INK, [1.75, 4, 0.75], [1.75, 3.1, 1.5], 0.03);
  part
    .box(PINK, [1.75, 2.75, 1.5], [0.95, 0.42, 0.42])
    .box(PINK, [2.02, 2.4, 1.5], [0.42, 0.42, 0.42]);

  // The workshop behind, with a cogwheel over the door.
  p.box(TEAL, [-2.2, 1.1, -1.9], [2.5, 2.2, 1.9]).box(MINT, [-2.2, 2.35, -1.9], [2.9, 0.36, 2.3]);
  p.box(DARK_WOOD, [-2.6, 0.75, -0.94], [0.8, 1.4, 0.08]).box(
    CREAM,
    [-1.6, 1.25, -0.94],
    [0.7, 0.6, 0.08],
  );
  p.can(YELLOW, [-2.2, 3.15, -1.5], 0.62, 0.24, [Math.PI / 2, 0, 0]);
  p.can(TEAL, [-2.2, 3.15, -1.36], 0.22, 0.06, [Math.PI / 2, 0, 0]);
  for (let n = 0; n < 8; n++) {
    const a = (n / 8) * Math.PI * 2;
    p.box(
      YELLOW,
      [-2.2 + Math.cos(a) * 0.68, 3.15 + Math.sin(a) * 0.68, -1.5],
      [0.26, 0.26, 0.24],
      [0, 0, a],
    );
  }

  // Parts lie about on the grass.
  p.box(BLUE, [-2.7, 0.22, 1.2], [0.42, 0.42, 1.26], [0, 0.5, 0]);
  p.box(GREEN, [2.6, 0.22, 1.5], [0.86, 0.42, 0.86], [0, 0.3, 0]);
  put('bush', -3.2, -0.3, 0.8);
  put('rock', 3.2, 0.6, 0.7);
};

export const ROBOTS_LANDS: Readonly<Record<string, Scene>> = { 'sleepy-robots': robotYard };
