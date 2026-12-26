import type { BookShape } from './firework-shapes';

// How the book's shapes are drawn. The names alone are in `firework-shapes.ts`, which is part of
// the start download; the drawing comes with the game.

export interface ShapePoint {
  readonly x: number;
  readonly y: number;
  /** 0–1 along the outline, for rainbow colouring and staggered sparkle. */
  readonly t: number;
}

const TAU = Math.PI * 2;

/** A round head with two pointed ears. */
function catHead(): [number, number][] {
  const rim = (degrees: number): [number, number] => {
    const a = (degrees * Math.PI) / 180;
    return [0.8 * Math.cos(a), 0.72 * Math.sin(a) - 0.22];
  };
  const chin = Array.from({ length: 13 }, (_, i) => rim(20 - (i * 220) / 12));
  return [...chin, [-0.74, 0.95], rim(118), rim(90), rim(62), [0.74, 0.95]];
}

/** Corners of the shapes drawn with straight strokes, closed back to the first one. */
const CORNERS: Partial<Record<BookShape, readonly (readonly [number, number])[]>> = {
  cat: catHead(),
  rocket: [
    [0, 1],
    [0.34, 0.5],
    [0.34, -0.3],
    [0.72, -0.75],
    [0.3, -0.62],
    [0.16, -0.95],
    [0, -0.66],
    [-0.16, -0.95],
    [-0.3, -0.62],
    [-0.72, -0.75],
    [-0.34, -0.3],
    [-0.34, 0.5],
  ],
};

/** A point `t` of the way round a closed line of corners, evenly by length. */
function along(corners: readonly (readonly [number, number])[], t: number): [number, number] {
  const sides = corners.map((from, i) => {
    const to = corners[(i + 1) % corners.length];
    return { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) };
  });
  let left = t * sides.reduce((sum, side) => sum + side.length, 0);
  for (const { from, to, length } of sides) {
    if (left <= length) {
      const f = left / length;
      return [from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f];
    }
    left -= length;
  }
  return [corners[0][0], corners[0][1]];
}

/** A point on the shape's outline at `t` in [0, 1), inside roughly [-1, 1] on both axes. */
function at(shape: BookShape, t: number): [number, number] {
  const a = t * TAU;
  switch (shape) {
    case 'ring':
      return [Math.cos(a), Math.sin(a)];
    case 'heart': {
      const x = 16 * Math.sin(a) ** 3;
      const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
      return [x / 17, y / 17 + 0.1];
    }
    case 'star': {
      const r = 0.45 + 0.55 * Math.abs(Math.cos((5 * a) / 2)) ** 1.6;
      return [r * Math.sin(a), r * Math.cos(a)];
    }
    case 'flower': {
      const r = 0.55 + 0.45 * Math.abs(Math.cos(3 * a));
      return [r * Math.cos(a), r * Math.sin(a)];
    }
    case 'moon': {
      // The outer arc of a crescent from tip to tip, then the flatter inner arc back.
      const tip = (50 / 360) * TAU;
      if (t < 0.6) {
        const b = tip + (t / 0.6) * (TAU - 2 * tip);
        return [Math.cos(b) + 0.15, Math.sin(b)];
      }
      const [x, y] = [Math.cos(tip) - 0.5, Math.sin(tip)];
      const inner = Math.atan2(y, x);
      const b = TAU - inner - ((t - 0.6) / 0.4) * (TAU - 2 * inner);
      const r = Math.hypot(x, y);
      return [0.65 + r * Math.cos(b), r * Math.sin(b)];
    }
    case 'clover': {
      const r = Math.abs(Math.cos(2 * a)) * 0.9 + 0.1;
      return [r * Math.cos(a), r * Math.sin(a)];
    }
    case 'butterfly': {
      const r = Math.exp(Math.sin(a)) - 2 * Math.cos(4 * a);
      return [(r * Math.cos(a)) / 3, (r * Math.sin(a)) / 3 - 0.2];
    }
    case 'diamond': {
      const r = 1 / (Math.abs(Math.cos(a)) * 1.25 + Math.abs(Math.sin(a)));
      return [r * Math.cos(a), r * Math.sin(a)];
    }
    case 'spiral': {
      const r = 0.12 + 0.88 * t;
      const b = t * TAU * 2.2;
      return [r * Math.cos(b), r * Math.sin(b)];
    }
    case 'crown': {
      // Five points along the top, a flat band below.
      const corners: [number, number][] = [
        [-1, -0.6],
        [-1, 0.7],
        [-0.55, 0.15],
        [-0.25, 0.85],
        [0, 0.2],
        [0.25, 0.85],
        [0.55, 0.15],
        [1, 0.7],
        [1, -0.6],
        [-1, -0.6],
      ];
      const scaled = t * (corners.length - 1);
      const i = Math.min(corners.length - 2, Math.floor(scaled));
      const f = scaled - i;
      return [
        corners[i][0] + (corners[i + 1][0] - corners[i][0]) * f,
        corners[i][1] + (corners[i + 1][1] - corners[i][1]) * f,
      ];
    }
    case 'snowflake': {
      // Six spokes, out and back.
      const spoke = Math.floor(t * 6);
      const along = 1 - Math.abs((t * 6 - spoke) * 2 - 1);
      const b = (spoke / 6) * TAU + Math.PI / 2;
      return [Math.cos(b) * along, Math.sin(b) * along];
    }
    case 'sun': {
      const r = 0.7 + (Math.cos(12 * a) > 0.6 ? 0.3 : 0);
      return [r * Math.cos(a), r * Math.sin(a)];
    }
    case 'drop':
      // Pointed on top, round below.
      return [0.72 * Math.sin(a) * Math.sin(a / 2) ** 1.6, 0.95 * Math.cos(a)];
    case 'cloud': {
      // Five round puffs over a flat floor.
      if (t < 0.8) {
        const k = t / 0.8;
        const c = Math.PI * 1.02 - k * Math.PI * 1.04;
        const r = 0.8 + 0.2 * Math.abs(Math.sin(k * Math.PI * 4));
        return [r * Math.cos(c), 0.85 * r * Math.sin(c) - 0.35];
      }
      return [0.8 - ((t - 0.8) / 0.2) * 1.6, -0.4];
    }
    case 'ribbon':
      return [Math.cos(a), Math.sin(2 * a) * 0.55];
    case 'leaf': {
      // Two bows from tip to tip, leaning over, then the vein and the stalk.
      if (t >= 0.75) {
        const veins = [
          [-0.55, -0.55],
          [0.3, 0.3],
          [-0.95, -0.95],
        ] as const;
        return along(veins, ((t - 0.75) / 0.25) * 0.84);
      }
      const b = Math.PI + (t / 0.75) * TAU;
      const w = 0.62 * Math.sin(b) * Math.abs(Math.sin(b)) ** 0.2;
      const l = Math.cos(b);
      return [(l + w) * 0.7 + 0.15, (l - w) * 0.7 + 0.15];
    }
    case 'fish':
      // The body closes into a tail that opens again.
      return [Math.cos(a) - Math.sin(a) ** 2 / Math.SQRT2, Math.cos(a) * Math.sin(a) * 1.3];
    case 'mushroom': {
      if (t < 0.55) {
        const c = Math.PI - (t / 0.55) * Math.PI;
        return [Math.cos(c), Math.sin(c) * 0.95];
      }
      return along(
        [
          [1, 0],
          [0.3, -0.08],
          [0.4, -0.9],
          [-0.4, -0.9],
          [-0.3, -0.08],
          [-1, 0],
        ],
        ((t - 0.55) / 0.45) * 0.62,
      );
    }
    case 'cat':
    case 'rocket':
      return along(CORNERS[shape]!, t);
  }
}

/** `count` sparks spread evenly along a shape's outline. */
export function shapePoints(shape: BookShape, count: number): ShapePoint[] {
  return Array.from({ length: count }, (_, i) => {
    const t = i / count;
    const [x, y] = at(shape, t);
    return { x, y, t };
  });
}

/** An SVG path through the shape's outline, in a 100 × 100 box, for the book and the 2D sky. */
export function shapePath(shape: BookShape, count = 72): string {
  const points = shapePoints(shape, count).map(
    ({ x, y }) => `${(50 + x * 44).toFixed(1)} ${(50 - y * 44).toFixed(1)}`,
  );
  return `M${points.join('L')}${shape === 'spiral' || shape === 'snowflake' ? '' : 'Z'}`;
}
