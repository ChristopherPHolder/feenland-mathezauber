/**
 * Figures and things as lists of simple shapes, with `y` going down. `Bits` draws such a list flat as
 * SVG, and `solids` makes a toy of it for a 3D world, so both show the same thing.
 */
export interface Bit {
  readonly kind: 'box' | 'ball' | 'line' | 'shape';
  readonly color: string;
  /** The middle; a line goes from here … */
  readonly x: number;
  readonly y: number;
  /** … to there. For the others the width and the height. */
  readonly w: number;
  readonly h: number;
  /** How round a box is, and how thick a line. */
  readonly r: number;
  /** In degrees, to the right. */
  readonly turn: number;
  /** How far it stands out in front of what is behind it, and how thick it is. */
  readonly z: number;
  readonly deep: number;
  /** The corners of a shape; its middle and its size are those of the box round them. */
  readonly points?: readonly Corner[];
}
export type Corner = readonly [x: number, y: number];
export interface More {
  readonly z?: number;
  readonly deep?: number;
  readonly r?: number;
  readonly turn?: number;
}
export const box = (
  color: string,
  x: number,
  y: number,
  w: number,
  h: number,
  more: More = {},
): Bit => ({
  kind: 'box',
  color,
  x,
  y,
  w,
  h,
  r: Math.min(more.r ?? 0.12, w / 2, h / 2),
  turn: more.turn ?? 0,
  z: more.z ?? 0,
  deep: more.deep ?? 0.12,
});
export const ball = (
  color: string,
  x: number,
  y: number,
  w: number,
  h = w,
  more: More = {},
): Bit => ({
  ...box(color, x, y, w, h, more),
  kind: 'ball',
});
export const line = (
  color: string,
  [x, y]: readonly [number, number],
  [toX, toY]: readonly [number, number],
  thick: number,
  more: More = {},
): Bit => ({ ...box(color, x, y, toX, toY, more), kind: 'line', w: toX, h: toY, r: thick });
/** Any flat shape without holes, such as a sail or a mountain. */
export const shape = (color: string, points: readonly Corner[], more: More = {}): Bit => {
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [w, h] = [Math.max(...xs) - left, Math.max(...ys) - top];
  return { ...box(color, left + w / 2, top + h / 2, w, h, more), kind: 'shape', points };
};
/** A smooth outline through these corners. */
export function curve(corners: readonly Corner[], steps = 5): readonly Corner[] {
  const at = (n: number) => corners[(n + corners.length) % corners.length]!;
  return corners.flatMap((_, n) => {
    const [a, b, c, d] = [at(n - 1), at(n), at(n + 1), at(n + 2)];
    return Array.from({ length: steps }, (_, k): Corner => {
      const t = k / steps;
      const one = (i: 0 | 1) =>
        0.5 *
        (2 * b[i] +
          (c[i] - a[i]) * t +
          (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t +
          (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t * t * t);
      return [one(0), one(1)];
    });
  });
}
