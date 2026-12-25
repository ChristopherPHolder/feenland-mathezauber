import type { Hue } from './wash-lines';

/** What the flat scene, the basket and the 3D world paint with. */
export const CREAM = '#fffaf0';
export const INK = '#2c1a35';
export const ROPE = '#f4ead2';
export const POST = '#9a6a40';
export const WILMA = '#7a5aa8';
export const SCARF = '#e5486d';

/** A painted area: an SVG path, which a canvas can fill, too. */
export interface Patch {
  readonly d: string;
  readonly fill: string;
}
const disc = (x: number, y: number, r: number): string =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`;
const band = (y: number, h: number): string => `M-60 ${y}h120v${h}h-120z`;

// ---- A sock ----------------------------------------------------------------------------------------------

/** The outline in hundredths of a unit: the peg holds it at 0/0, and it hangs down from there. */
export type Stroke =
  | readonly ['M' | 'L', number, number]
  | readonly ['Q', number, number, number, number];
export const SOCK: readonly Stroke[] = [
  ['M', -36, 2],
  ['L', 30, 2],
  ['L', 30, 60],
  ['Q', 31, 71, 39, 74],
  ['Q', 50, 79, 48, 95],
  ['Q', 45, 113, 26, 114],
  ['L', -12, 114],
  ['Q', -38, 113, -37, 88],
];
export const SOCK_PATH = SOCK.map(([kind, ...at]) => kind + at.join(' ')).join('') + 'Z';
/** The box a picture of a sock is drawn in. */
export const SOCK_BOX = { x: -50, y: -6, width: 110, height: 126 } as const;
/** The number is written on the leg, the sign on the foot. */
export const NUMBER_AT = { x: -3, y: 49 } as const;
const SIGN_AT = { x: 20, y: 93 } as const;

export interface HueLook {
  readonly color: string;
  readonly dark: string;
  /** Its sign, round 0/0, about 24 wide. */
  readonly sign: string;
}
export const HUE_LOOKS: Readonly<Record<Hue, HueLook>> = {
  0: {
    color: '#e8557a',
    dark: '#a01840',
    sign: 'M0 12C-17 0-13-12-6-11Q-1-11 0-5 1-11 6-11C13-12 17 0 0 12z',
  },
  1: {
    color: '#4a9cf0',
    dark: '#174f9c',
    sign: 'M0-13L4-4 13-4 6 3 8 12 0 7-8 12-6 3-13-4-4-4z',
  },
  2: { color: '#f8c433', dark: '#7a5200', sign: disc(0, 0, 10) },
  3: { color: '#4fb868', dark: '#14602c', sign: 'M0-12L13 10-13 10z' },
};
const moved = (d: string, x: number, y: number) =>
  // Every sign begins with one M and goes on with letters that may be absolute.
  d.replace(/([A-Za-z])([^A-Za-z]*)/g, (_, letter: string, rest: string) => {
    if (letter !== letter.toUpperCase()) return letter + rest;
    const values = (rest.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    return letter + values.map((value, n) => value + (n % 2 ? y : x)).join(' ');
  });
/** A sock of the wash without its number, from the back to the front. */
export function sockPatches(hue: Hue): readonly Patch[] {
  const { color, dark, sign } = HUE_LOOKS[hue];
  return [
    { d: band(-10, 140), fill: color },
    { d: 'M-60 82h34q10 14 4 40h-38z', fill: dark },
    { d: band(-10, 26), fill: dark },
    { d: 'M-28 26h50q5 0 5 5v36q0 5-5 5h-50q-5 0-5-5v-36q0-5 5-5z', fill: CREAM },
    { d: disc(SIGN_AT.x, SIGN_AT.y, 17), fill: CREAM },
    { d: moved(sign, SIGN_AT.x, SIGN_AT.y), fill: dark },
  ];
}

// ---- Wilma's own socks --------------------------------------------------------------------------------

type Weave = 'stripes' | 'dots' | 'checks' | 'hearts' | 'waves' | 'stars' | 'zigzag' | 'rainbow';
interface Pattern {
  readonly base: string;
  readonly mark: string;
  readonly toe: string;
  readonly weave: Weave;
}
/** One pattern for every level. */
export const PATTERNS: readonly Pattern[] = [
  { base: '#fff3e0', mark: '#e8557a', toe: '#c22f58', weave: 'stripes' },
  { base: '#5aa9f2', mark: '#ffffff', toe: '#1f63b8', weave: 'dots' },
  { base: '#ffe27a', mark: '#f29a1f', toe: '#c96f0a', weave: 'checks' },
  { base: '#ffd3e2', mark: '#d63a6e', toe: '#d63a6e', weave: 'hearts' },
  { base: '#ffffff', mark: '#2c2438', toe: '#2c2438', weave: 'zigzag' },
  { base: '#2f8fc4', mark: '#bdf0ff', toe: '#12557e', weave: 'waves' },
  { base: '#a8ecd0', mark: '#e8557a', toe: '#1d8a66', weave: 'dots' },
  { base: '#ff9d3c', mark: '#3a2418', toe: '#ffffff', weave: 'stripes' },
  { base: '#8f6ad8', mark: '#ffe27a', toe: '#ffe27a', weave: 'zigzag' },
  { base: '#27305f', mark: '#ffe680', toe: '#ffc21a', weave: 'stars' },
  { base: '#d9f5b8', mark: '#3f9a4a', toe: '#2b7338', weave: 'hearts' },
  { base: '#ffffff', mark: '#49c0a8', toe: '#e8557a', weave: 'stripes' },
  { base: '#1d7f8c', mark: '#ffb84d', toe: '#6a2f8a', weave: 'waves' },
  { base: '#ffffff', mark: '#ffffff', toe: '#ffc21a', weave: 'rainbow' },
];
const RAINBOW = ['#e8557a', '#ff9d3c', '#ffd83d', '#4fb868', '#4a9cf0', '#8f6ad8'];
const HEART = 'M0 12C-17 0-13-12-6-11Q-1-11 0-5 1-11 6-11C13-12 17 0 0 12z';
const STAR = 'M0-13L4-4 13-4 6 3 8 12 0 7-8 12-6 3-13-4-4-4z';
/** Places for small marks, every second row shifted. */
const spots = (apart: number): readonly (readonly [number, number])[] =>
  Array.from({ length: 5 }, (_, row) =>
    Array.from(
      { length: 5 },
      (_, col) => [-52 + col * apart + (row % 2) * (apart / 2), 24 + row * 21] as const,
    ),
  ).flat();
const wave = (y: number, up: number, thick: number, sharp: boolean): string => {
  const points = Array.from(
    { length: 9 },
    (_, n) => [-60 + n * 15, y + (n % 2 ? -up : up)] as const,
  );
  const back = [...points].reverse().map(([x, py]) => [x, py + thick] as const);
  if (sharp) return 'M' + [...points, ...back].map((at) => at.join(' ')).join('L') + 'z';
  const smooth = (line: readonly (readonly [number, number])[]) =>
    line
      .slice(1)
      .map(([x, py], n) => {
        const [fx, fy] = line[n]!;
        return `C${(fx + x) / 2} ${fy} ${(fx + x) / 2} ${py} ${x} ${py}`;
      })
      .join('');
  return `M${points[0]!.join(' ')}${smooth(points)}L${back[0]!.join(' ')}${smooth(back)}z`;
};
const WEAVES: Readonly<Record<Weave, (mark: string) => readonly Patch[]>> = {
  stripes: (fill) => [22, 44, 66, 88].map((y) => ({ d: band(y, 11), fill })),
  dots: (fill) => spots(28).map(([x, y]) => ({ d: disc(x, y, 7), fill })),
  checks: (fill) =>
    [18, 40, 62, 84, 106].flatMap((y, row) =>
      [-2, -1, 0, 1, 2].map((n) => ({
        d: `M${n * 32 - 24 + (row % 2) * 16} ${y}h16v22h-16z`,
        fill,
      })),
    ),
  hearts: (fill) => spots(36).map(([x, y]) => ({ d: moved(HEART, x + 4, y + 2), fill })),
  stars: (fill) => spots(36).map(([x, y]) => ({ d: moved(STAR, x + 4, y + 2), fill })),
  waves: (fill) => [26, 48, 70, 92].map((y) => ({ d: wave(y, 5, 9, false), fill })),
  zigzag: (fill) => [26, 48, 70, 92].map((y) => ({ d: wave(y, 7, 9, true), fill })),
  rainbow: () => RAINBOW.map((fill, n) => ({ d: band(16 + n * 15, 15.5), fill })),
};
export function patternPatches(kind: number): readonly Patch[] {
  const { base, mark, toe, weave } = PATTERNS[kind - 1]!;
  return [
    { d: band(-10, 140), fill: base },
    ...WEAVES[weave](mark),
    { d: band(-10, 26), fill: toe },
    { d: 'M60 72h-34q-14 20-4 50h38z', fill: toe },
  ];
}

// ---- Signs on the post -------------------------------------------------------------------------------

/** A line that is good, and one that never will be. */
export const GOOD = '#1f8a43';
export const CLASH = '#c2410c';
export const CHECK = 'M-9 1L-3 8 10-7';
export const BANG = 'M0-10V2M0 9V9.500';

// ---- Wilma ---------------------------------------------------------------------------------------------

/** Where Wilma's eight feet are, for a body at 0/0 and a picture of about 200 by 150. */
export const FEET: readonly (readonly [x: number, y: number])[] = [
  [-88, 22],
  [-66, 40],
  [-43, 50],
  [-20, 54],
  [20, 54],
  [43, 50],
  [66, 40],
  [88, 22],
];
