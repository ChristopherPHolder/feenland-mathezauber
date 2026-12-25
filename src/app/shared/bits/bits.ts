/**
 * Figures and things as lists of simple shapes, with `y` going down. `Bits` draws such a list flat as
 * SVG, and `solids` makes a toy of it for a 3D world, so both show the same thing.
 */
export interface Bit {
  readonly kind: 'box' | 'ball' | 'line';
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
}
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
