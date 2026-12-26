// The butterflies, one for every level, by the number in its id. Shapes and colours only: the album draws them flat
// and the 3D world cuts the same wings out.

export interface Butterfly {
  readonly shape: WingShape;
  /** The wings, their edge, and what is drawn on them. */
  readonly wing: string;
  readonly edge: string;
  readonly mark: string;
  readonly marks: 'eyes' | 'dots' | 'bands' | 'plain';
}
export type WingShape = 'round' | 'sharp' | 'tail' | 'wavy';
type Pair = readonly [x: number, y: number];

/** The corners of the right wings; the body is at x = 0, and y goes up. */
const CORNERS: Readonly<Record<WingShape, { readonly upper: Pair[]; readonly lower: Pair[] }>> = {
  round: {
    upper: [
      [0.02, 0.02],
      [0.12, 0.5],
      [0.5, 0.92],
      [0.92, 0.82],
      [0.98, 0.42],
      [0.62, 0.02],
    ],
    lower: [
      [0.02, 0.04],
      [0.55, 0.06],
      [0.82, -0.2],
      [0.68, -0.62],
      [0.34, -0.72],
      [0.1, -0.36],
    ],
  },
  sharp: {
    upper: [
      [0.02, 0.02],
      [0.2, 0.5],
      [0.6, 0.86],
      [1.08, 0.98],
      [0.92, 0.5],
      [0.6, 0.04],
    ],
    lower: [
      [0.02, 0.04],
      [0.55, 0.08],
      [0.88, -0.16],
      [0.82, -0.5],
      [0.4, -0.62],
      [0.1, -0.32],
    ],
  },
  tail: {
    upper: [
      [0.02, 0.02],
      [0.16, 0.5],
      [0.56, 0.9],
      [1.02, 0.86],
      [0.9, 0.4],
      [0.56, 0.02],
    ],
    lower: [
      [0.02, 0.04],
      [0.5, 0.06],
      [0.74, -0.2],
      [0.62, -0.5],
      [0.66, -1.0],
      [0.48, -0.94],
      [0.36, -0.56],
      [0.1, -0.34],
    ],
  },
  wavy: {
    upper: [
      [0.02, 0.02],
      [0.14, 0.5],
      [0.5, 0.88],
      [0.98, 0.9],
      [0.88, 0.62],
      [0.98, 0.38],
      [0.78, 0.24],
      [0.6, 0.02],
    ],
    lower: [
      [0.02, 0.04],
      [0.55, 0.06],
      [0.84, -0.1],
      [0.7, -0.3],
      [0.76, -0.54],
      [0.5, -0.52],
      [0.36, -0.74],
      [0.1, -0.36],
    ],
  },
};

const fly = (
  shape: WingShape,
  wing: string,
  edge: string,
  mark: string,
  marks: Butterfly['marks'],
): Butterfly => ({ shape, wing, edge, mark, marks });

export const BUTTERFLIES: readonly Butterfly[] = [
  fly('round', '#ffe14d', '#f0a81c', '#fff6b8', 'plain'),
  fly('round', '#8fd8ff', '#3f8fe0', '#ffffff', 'dots'),
  fly('wavy', '#ff9a3d', '#7a2f1a', '#ffd98a', 'dots'),
  fly('sharp', '#ff8fc0', '#c22a72', '#ffe0ee', 'bands'),
  fly('round', '#7fdc8a', '#1f8a55', '#f2ffb0', 'dots'),
  fly('tail', '#fff0a0', '#3a2f55', '#ff6f5a', 'bands'),
  fly('round', '#b9a4ff', '#5a3fc0', '#ffffff', 'eyes'),
  fly('wavy', '#ff6f5a', '#4a1f3a', '#7fd0ff', 'eyes'),
  fly('tail', '#6fe0d4', '#14707c', '#ffffff', 'dots'),
  fly('sharp', '#4f8cff', '#16245e', '#a8ecff', 'bands'),
  fly('tail', '#ff9ad8', '#6a2a8c', '#ffe95a', 'eyes'),
  fly('wavy', '#ffd23e', '#1f5a8c', '#ff6f5a', 'eyes'),
  fly('sharp', '#ff7a3d', '#251d3a', '#ffe95a', 'bands'),
  fly('tail', '#fff4c8', '#b07a14', '#ff5fa2', 'eyes'),
  fly('round', '#ff5a4d', '#2b1d2a', '#2b1d2a', 'dots'),
  fly('sharp', '#c8f06a', '#2f7a3a', '#ffffff', 'eyes'),
  fly('wavy', '#ff9fb4', '#c4203c', '#fff3a8', 'dots'),
  fly('round', '#ffd9e4', '#a5324f', '#7fdc8a', 'bands'),
  fly('wavy', '#e6dcff', '#7a4fd0', '#ffe14d', 'plain'),
  fly('tail', '#8ff0ff', '#b8327a', '#ffffff', 'bands'),
];

/** Points of a smooth closed line through the corners. */
function smoothed(corners: readonly Pair[], steps = 6): readonly Pair[] {
  const n = corners.length;
  const at = (i: number) => corners[(i + n) % n]!;
  return corners.flatMap((_, i) => {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return Array.from({ length: steps }, (_unused, s): Pair => {
      const t = s / steps;
      const spline = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      return [spline(0), spline(1)];
    });
  });
}
export const wingLine = (shape: WingShape, part: 'upper' | 'lower'): readonly Pair[] =>
  smoothed(CORNERS[shape][part]);
/** The same wing, smaller, for the lighter field inside its edge. */
export const inner = (line: readonly Pair[], part: 'upper' | 'lower'): readonly Pair[] => {
  const [cx, cy] = part === 'upper' ? [0.5, 0.45] : [0.42, -0.24];
  return line.map(([x, y]) => [cx + (x - cx) * 0.76, cy + (y - cy) * 0.76]);
};
/** Round marks on the right wings: where, how big, and which of its two colours. */
export function marksOf({ marks }: Butterfly): readonly {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly ring: boolean;
}[] {
  switch (marks) {
    case 'eyes':
      return [
        { x: 0.62, y: 0.56, r: 0.17, ring: true },
        { x: 0.48, y: -0.3, r: 0.13, ring: true },
      ];
    case 'dots':
      return [
        { x: 0.66, y: 0.66, r: 0.09, ring: false },
        { x: 0.76, y: 0.44, r: 0.08, ring: false },
        { x: 0.44, y: 0.5, r: 0.1, ring: false },
        { x: 0.58, y: -0.16, r: 0.08, ring: false },
        { x: 0.46, y: -0.4, r: 0.07, ring: false },
      ];
    case 'bands':
      return [
        { x: 0.38, y: 0.36, r: 0.12, ring: false },
        { x: 0.56, y: 0.5, r: 0.11, ring: false },
        { x: 0.72, y: 0.64, r: 0.09, ring: false },
        { x: 0.4, y: -0.14, r: 0.1, ring: false },
        { x: 0.52, y: -0.32, r: 0.08, ring: false },
      ];
    case 'plain':
      return [
        { x: 0.6, y: 0.54, r: 0.08, ring: false },
        { x: 0.48, y: -0.26, r: 0.07, ring: false },
      ];
  }
}
