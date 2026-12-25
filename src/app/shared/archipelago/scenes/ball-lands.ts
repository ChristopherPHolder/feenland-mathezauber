import type { Parts, Xyz } from '../parts';
import type { Scene } from './scene';

const HEDGE = '#24564f';
const LEAF = '#357060';
const STRING = '#c9c9ee';
const BODY = '#33284f';
const AMBER = ['#ffb52e', '#e08a00'] as const;
const BLUE = ['#2fa3e6', '#1677b8'] as const;
const PLUM = ['#c23a86', '#8c1f5b'] as const;

/** A butterfly that looks at us, its middle at 0, 0 of its own part. */
function butterfly(p: Parts, [main, deep]: readonly [string, string], at: Xyz, s: number) {
  const [x, y, z] = at;
  for (const side of [-1, 1]) {
    p.ball(
      deep,
      [x + side * 0.3 * s, y - 0.22 * s, z],
      [0.27 * s, 0.27 * s, 0.05 * s],
      [0, -side * 0.35, 0],
    );
    p.ball(
      main,
      [x + side * 0.38 * s, y + 0.2 * s, z + 0.03 * s],
      [0.38 * s, 0.32 * s, 0.05 * s],
      [0, -side * 0.35, side * 0.5],
    );
    p.ball('#fff9e6', [x + side * 0.42 * s, y + 0.24 * s, z + 0.14 * s], 0.09 * s);
    p.rod(
      BODY,
      [x + side * 0.03 * s, y + 0.34 * s, z + 0.06 * s],
      [x + side * 0.17 * s, y + 0.62 * s, z + 0.06 * s],
      0.025 * s,
    );
  }
  p.rod(BODY, [x, y - 0.34 * s, z + 0.08 * s], [x, y + 0.36 * s, z + 0.08 * s], 0.07 * s);
}
/** A pale moonflower on its stalk. */
function flower(p: Parts, x: number, z: number, high: number, s: number) {
  p.rod('#4a8a6a', [x, 0, z], [x, high, z], 0.07);
  for (let n = 0; n < 5; n++) {
    const a = (n * Math.PI * 2) / 5;
    p.ball(
      n % 2 ? '#ddd6f6' : '#f3efff',
      [x + Math.cos(a) * 0.3 * s, high + Math.sin(a) * 0.3 * s, z + 0.02],
      [0.29 * s, 0.29 * s, 0.08 * s],
    );
  }
  p.ball('#ffd76a', [x, high, z + 0.08], 0.13 * s);
}

const ball: Scene = (p, move, put) => {
  // The big moon rises behind the hedge.
  const moon = move('pulse', 0.8, 0.012);
  moon.ball('#ffe18f', [0.3, 3, -1.35], [2.3, 2.3, 0.22]);
  moon.ball('#fff3c4', [0.3, 3, -1.25], [2.14, 2.14, 0.22]);
  moon.ball('#ffe9a8', [-0.7, 3.9, -1.04], [0.34, 0.3, 0.06]);
  moon.ball('#ffe9a8', [1.35, 4.1, -1.04], [0.26, 0.22, 0.06]);
  for (let n = 0; n < 7; n++) {
    const x = -3 + n * 1.03;
    p.ball(n % 2 ? HEDGE : LEAF, [x, 0.55, -1 + (n % 3) * 0.1], [0.76, 0.68 + (n % 3) * 0.1, 0.5]);
  }
  // Three dance in front of it: all of them different.
  butterfly(move('bob', 2.3, 0.14), AMBER, [-0.95, 3.05, -0.75], 1.25);
  butterfly(move('bob', 2.7, 0.14), BLUE, [0.35, 3.6, -0.75], 1.25);
  butterfly(move('bob', 2.5, 0.14), PLUM, [1.6, 2.95, -0.75], 1.25);
  // Two poles and a string of lanterns between them.
  const [left, right]: [Xyz, Xyz] = [
    [-3.1, 3.3, 0],
    [3.4, 3.3, 0],
  ];
  for (const [x, y, z] of [left, right]) {
    p.rod('#6b5a9c', [x, 0, z], [x, y, z], 0.1);
    p.ball('#ffd76a', [x, y + 0.08, z], 0.16);
  }
  const spots = Array.from({ length: 7 }, (_, n): Xyz => {
    const s = n / 6;
    return [left[0] + (right[0] - left[0]) * s, 3.25 - Math.sin(s * Math.PI) * 1.75, 0.25 * s];
  });
  spots.slice(1).forEach((at, n) => p.rod(STRING, spots[n]!, at, 0.03));
  const lamps = move('sway', 1.1, 0.02);
  spots.slice(1, -1).forEach(([x, y, z], n) => {
    lamps.ball(
      ['#ffcf4a', '#b9a4ff', '#ffcf4a', '#ffcf4a', '#b9a4ff'][n]!,
      [x, y - 0.32, z],
      [0.24, 0.28, 0.24],
    );
  });
  // The garden in front, and one that has not found its place yet.
  flower(p, -1.9, 1, 0.85, 1.25);
  flower(p, 0.1, 1.25, 0.7, 1.2);
  flower(p, 2.05, 1, 0.9, 1.25);
  butterfly(move('bob', 1.6, 0.05), BLUE, [2.05, 1, 1.24], 0.85);
  put('glowMushroom', -3.3, 1.1, 0.8);
  put('glowMushroom', 3.35, 1.3, 0.7);
};

export const BALL_LANDS: Readonly<Record<string, Scene>> = { 'butterfly-ball': ball };
