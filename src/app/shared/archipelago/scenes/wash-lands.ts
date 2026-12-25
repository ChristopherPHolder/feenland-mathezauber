import { eye, INK } from '../figures';
import type { Parts, Xyz } from '../parts';
import { CREAM, DARK_WOOD, type Scene, WOOD } from './scene';

const LINE = '#fff6e2';
const PEG = '#e0a35c';
const FUR = '#5b3aa6';
const FUR_LIGHT = '#7a55c8';
const SCARF = '#ec3f6c';
/** The leg of a sock, and its cuff, heel and toe. */
const HUES = [
  ['#f0567f', '#b3123f'],
  ['#3f9bf0', '#14549e'],
  ['#ffc93c', '#a8700a'],
  ['#4cbf6b', '#167a3c'],
] as const;

/** A sock that hangs from its peg, its foot to the right. */
function sock(p: Parts, [x, y, z]: Xyz, hue: 0 | 1 | 2 | 3, s: number, tilt = 0) {
  const [color, dark] = HUES[hue];
  p.box(dark, [x, y - 0.1 * s, z], [0.52 * s, 0.2 * s, 0.24 * s], [0, 0, tilt]);
  p.box(color, [x, y - 0.5 * s, z], [0.46 * s, 0.72 * s, 0.2 * s], [0, 0, tilt]);
  p.ball(color, [x + 0.14 * s, y - 0.92 * s, z], [0.37 * s, 0.22 * s, 0.13 * s], [0, 0, tilt]);
  p.ball(dark, [x + 0.39 * s, y - 0.93 * s, z], [0.15 * s, 0.17 * s, 0.135 * s], [0, 0, tilt]);
  // The white label for its number.
  p.box(CREAM, [x, y - 0.46 * s, z + 0.1 * s], [0.34 * s, 0.38 * s, 0.05 * s], [0, 0, tilt]);
  p.box(PEG, [x, y + 0.05 * s, z + 0.05], [0.09 * s, 0.3 * s, 0.2 * s]);
}

/** A line between two posts that hangs through, with socks on it. */
function line(p: Parts, y: number, z: number, socks: readonly (0 | 1 | 2 | 3)[], s: number) {
  const sag = (x: number) => 0.2 * (1 - (x / 2.95) ** 2);
  const at = [-2.95, -1.5, 0, 1.5, 2.95];
  for (let n = 1; n < at.length; n++)
    p.rod(LINE, [at[n - 1]!, y - sag(at[n - 1]!), z], [at[n]!, y - sag(at[n]!), z], 0.035);
  return socks.map((hue, n) => {
    const x = (n - (socks.length - 1) / 2) * 0.86 * s;
    return { hue, x, y: y - sag(x) };
  });
}

/** Wilma the spider, who sits on her thread and wears a sock on every foot. */
function wilma(p: Parts, [x, y, z]: Xyz) {
  p.rod(LINE, [x, y + 0.4, z], [x, y + 1.5, z], 0.025);
  for (const side of [-1, 1])
    for (let n = 0; n < 4; n++) {
      const out = 0.72 + (n === 0 || n === 3 ? 0 : 0.14);
      const up = 0.42 - n * 0.26;
      const knee: Xyz = [x + side * out, y + up + 0.3, z + 0.08];
      const foot: Xyz = [x + side * (out + 0.26), y + up - 0.32, z + 0.16];
      p.rod(FUR, [x + side * 0.3, y + up * 0.4, z], knee, 0.05);
      p.rod(FUR, knee, foot, 0.045);
      p.box(HUES[n as 0 | 1 | 2 | 3][0], foot, [0.15, 0.24, 0.15]);
      p.box(CREAM, [foot[0], foot[1] + 0.03, foot[2]], [0.16, 0.07, 0.16]);
    }
  p.ball(FUR, [x, y, z], [0.55, 0.52, 0.45]).ball(FUR_LIGHT, [x, y - 0.14, z + 0.2], 0.3);
  // Her red scarf with white dots, and its knot.
  p.ball(SCARF, [x, y + 0.24, z - 0.02], [0.5, 0.34, 0.44]);
  for (const [dx, dy, dz] of [
    [-0.22, 0.44, 0.28],
    [0.2, 0.48, 0.24],
    [0, 0.34, 0.4],
  ] as const)
    p.ball('#ffffff', [x + dx, y + dy, z + dz], 0.055);
  p.ball(SCARF, [x - 0.18, y + 0.66, z], [0.2, 0.12, 0.09], [0, 0, 0.5]);
  p.ball(SCARF, [x + 0.18, y + 0.66, z], [0.2, 0.12, 0.09], [0, 0, -0.5]);
  for (const side of [-1, 1]) eye(p, x + side * 0.18, y + 0.02, z + 0.42, 0.17);
  p.rod(INK, [x - 0.1, y - 0.25, z + 0.46], [x + 0.1, y - 0.25, z + 0.46], 0.025);
}

const washingDay: Scene = (p, move, put) => {
  for (const x of [-3, 3]) {
    p.rod(WOOD, [x, 0, -0.55], [x, 3.95, -0.55], 0.15, 0.12).ball(DARK_WOOD, [x, 4, -0.55], 0.18);
    p.rod(WOOD, [x, 0, 0.75], [x, 2.35, 0.75], 0.13, 0.11).ball(DARK_WOOD, [x, 2.4, 0.75], 0.16);
  }
  // Behind a row of one colour, in front the same number in every colour; the wind is in both.
  const back = move('sway', 1.1, 0.025);
  for (const { hue, x, y } of line(p, 3.7, -0.55, [1, 1, 1, 1, 1], 1.15))
    if (Math.abs(x) > 0.1) sock(back, [x, y, -0.55], hue, 1.15, x * 0.02);
  const front = move('sway', 1.4, 0.03);
  for (const { hue, x, y } of line(p, 2.1, 0.75, [0, 1, 2, 3], 1.25))
    sock(front, [x, y, 0.75], hue, 1.25, x * -0.02);
  wilma(move('bob', 1.6, 0.14), [0, 2.95, 0.05]);
  // The basket, full to the brim.
  p.can('#c98a47', [2.5, 0.28, 1.75], 0.62, 0.55).can('#e2ab64', [2.5, 0.55, 1.75], 0.7, 0.14);
  p.ball(HUES[2][0], [2.25, 0.68, 1.8], [0.3, 0.18, 0.26]);
  p.ball(HUES[0][0], [2.7, 0.7, 1.65], [0.32, 0.18, 0.28]);
  p.ball(HUES[1][0], [2.5, 0.75, 1.95], [0.26, 0.16, 0.2]);
  // Soap bubbles from the tub.
  p.can('#8fc3e8', [-2.55, 0.25, 1.35], 0.62, 0.5).can('#ffffff', [-2.55, 0.5, 1.35], 0.55, 0.08);
  for (const [x, z, r] of [
    [-2.8, 1.3, 0.24],
    [-2.4, 1.2, 0.28],
    [-2.5, 1.6, 0.22],
  ] as const)
    p.ball('#ffffff', [x, 0.6, z], r);
  const bubbles = move('bob', 0.9, 0.3);
  for (const [x, y, z, r, color] of [
    [-2.75, 1.4, 1.35, 0.17, '#d9f4ff'],
    [-2.25, 1.85, 1.3, 0.12, '#ffe3f3'],
    [-3.3, 2.3, 1.1, 0.14, '#e4ffe9'],
    [-3.5, 1.2, 1.1, 0.1, '#ffe3f3'],
  ] as const)
    bubbles.ball(color, [x, y, z], r);
  put('oak', -2.4, -1.85, 1.25);
  put('oak', 2.6, -1.75, 1.15);
  put('flowers', 0.7, -1.7, 1.2);
  put('flowers', -3.4, -0.4, 1.1);
  put('bush', 3.5, 0.2, 0.9);
};

export const WASH_LANDS: Readonly<Record<string, Scene>> = { 'washing-day': washingDay };
