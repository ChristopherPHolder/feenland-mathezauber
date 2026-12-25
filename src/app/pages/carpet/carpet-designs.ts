/**
 * The patterns. A carpet is a grid of knots, and a pattern says which of its four wools each knot
 * has. The 3D world paints them on a texture, the flat scene and the collection as small squares.
 */
export const DESIGN_IDS = [
  'sunrise',
  'sea',
  'meadow',
  'berry',
  'honey',
  'night',
  'candy',
  'forest',
  'ice',
  'fire',
  'peacock',
  'rose',
  'comet',
  'crown',
] as const;
export type DesignId = (typeof DESIGN_IDS)[number];

export const isDesign = (value: unknown): value is DesignId =>
  DESIGN_IDS.includes(value as DesignId);
/** The pattern of the last carpet of the level in this position, 1 to 14. */
export const designOf = (position: number): DesignId =>
  DESIGN_IDS[(position - 1) % DESIGN_IDS.length]!;
/** The carpets before the last one of a level wear the patterns of other levels. */
export const everydayDesign = (position: number, turn: number): DesignId =>
  DESIGN_IDS[(position + 3 + turn * 3) % DESIGN_IDS.length]!;

/** Where a knot is: counted from the nearer edge, and in halves from the middle. */
interface Knot {
  readonly c: number;
  readonly r: number;
  readonly edge: number;
  readonly fromMiddle: number;
  readonly up: number;
}
interface Design {
  /** Ground, main pattern, second pattern, border. */
  readonly wool: readonly [string, string, string, string];
  readonly weave: (knot: Knot) => 0 | 1 | 2 | 3;
}

const every = (n: number, by: number) => ((n % by) + by) % by === 0;

const DESIGNS: Readonly<Record<DesignId, Design>> = {
  sunrise: {
    wool: ['#e8623f', '#ffc04a', '#ffe9b8', '#a8324a'],
    weave: ({ c, r }) => (every(c + r, 4) ? 2 : every(c + r, 2) ? 1 : 0),
  },
  sea: {
    wool: ['#2f86c4', '#8fd6ee', '#ffffff', '#1f5a99'],
    // Waves: every second strip sits a knot higher.
    weave: ({ c, r }) => (every(r + (c % 4 < 2 ? 0 : 1), 3) ? 1 : every(c * 3 + r * 5, 11) ? 2 : 0),
  },
  meadow: {
    wool: ['#5da54a', '#a9d86a', '#ffd84f', '#357a3b'],
    weave: ({ c, r }) => (every(c, 3) && every(r, 2) ? 2 : every(c + r, 2) ? 1 : 0),
  },
  berry: {
    wool: ['#b8386f', '#f08bb2', '#ffe3ee', '#7a1f55'],
    weave: ({ c, up }) => (every(c, 5) ? 2 : up < 1 ? 1 : 0),
  },
  honey: {
    wool: ['#f0a62c', '#ffd977', '#8a4f1d', '#c4761a'],
    weave: ({ c, r }) => (every(c - r, 5) ? 2 : every(c - r, 5 - 2) ? 1 : 0),
  },
  night: {
    wool: ['#3b3f8f', '#6a70cf', '#ffe27a', '#262a66'],
    weave: ({ c, r }) => (every(c * 2 + r * 3, 7) ? 2 : every(c + r, 2) ? 1 : 0),
  },
  candy: {
    wool: ['#f59ac0', '#ffffff', '#7fd4c6', '#e2648f'],
    weave: ({ c }) => (every(c, 4) ? 2 : every(c, 2) ? 1 : 0),
  },
  forest: {
    wool: ['#2f7a5b', '#79b77f', '#e9a24a', '#1f5440'],
    // Little fir trees, one beside the other.
    weave: ({ c, r }) => (Math.abs((c % 4) - 2) <= r % 3 ? 1 : every(c, 4) && every(r, 3) ? 2 : 0),
  },
  ice: {
    wool: ['#bfe6f6', '#ffffff', '#6fb3e6', '#5a94cf'],
    weave: ({ fromMiddle, up }) =>
      every(Math.floor(fromMiddle + up), 3) ? 2 : every(Math.floor(fromMiddle + up), 2) ? 1 : 0,
  },
  fire: {
    wool: ['#d8402f', '#ff8a2e', '#ffd54a', '#8f1f2c'],
    weave: ({ c, r }) =>
      every(r + Math.abs((c % 6) - 3), 4) ? 2 : every(r + Math.abs((c % 6) - 3), 2) ? 1 : 0,
  },
  peacock: {
    wool: ['#1f8f8f', '#4fd0b8', '#f4c542', '#5a3f9e'],
    weave: ({ c, r }) => (c % 3 === 1 && r % 3 === 1 ? 2 : c % 3 === 1 || r % 3 === 1 ? 1 : 0),
  },
  rose: {
    wool: ['#f7d3d8', '#e87f93', '#8cc27a', '#c2506e'],
    weave: ({ c, r }) => (every(c + 2 * r, 5) ? 1 : every(c + 2 * r + 1, 5) ? 2 : 0),
  },
  comet: {
    wool: ['#5b3a9e', '#a77be8', '#7fe3f2', '#3a2470'],
    weave: ({ c, r }) =>
      every(c - 2 * r, 6) ? 2 : every(c - 2 * r + 1, 6) || every(c - 2 * r + 2, 6) ? 1 : 0,
  },
  crown: {
    wool: ['#8f2447', '#f3c23c', '#fff1c0', '#5f1433'],
    weave: ({ fromMiddle, up, c }) =>
      Math.abs(fromMiddle - up) < 1 ? 1 : every(c + Math.floor(up), 4) ? 2 : 0,
  },
};

export const woolsOf = (id: DesignId): readonly string[] => DESIGNS[id].wool;

/** The colour of one knot. The outermost knots are the border, where the carpet is big enough. */
export function knotColor(
  id: DesignId,
  c: number,
  r: number,
  strips: number,
  knots: number,
): string {
  const { wool, weave } = DESIGNS[id];
  const edge = Math.min(c, r, strips - 1 - c, knots - 1 - r);
  if (edge === 0 && strips > 4 && knots > 4) return wool[3];
  const fromMiddle = Math.abs(c - (strips - 1) / 2);
  const up = Math.abs(r - (knots - 1) / 2);
  return wool[weave({ c, r, edge, fromMiddle, up })];
}
