import type { Grid } from './snow-field';

/**
 * Where the snowfield is on the screen, in pixels. The 3D world, the flat scene, the letters and the
 * buttons over them use these same places, so a finger on a square is a finger on that square.
 */
export interface SnowLayout {
  readonly width: number;
  readonly height: number;
  /** One square: as wide as this, and a little lower, because we look at it from the front. */
  readonly cell: number;
  readonly high: number;
  /** The lower left corner of the field. */
  readonly left: number;
  readonly bottom: number;
  /** Where the snow ends and the village begins. */
  readonly horizon: number;
  /** The strip on top for the biscuits and the call. */
  readonly bar: number;
  /** How far up the field the path runs, in squares, and where the two teams wait on it. */
  readonly lane: number;
  readonly home: number;
  readonly den: number;
}
/** How steeply we look down at the field. */
export const PITCH = (52 * Math.PI) / 180;
const DEPTH = Math.sin(PITCH);
/** What stands up is that much shorter on the screen. */
export const UPRIGHT = Math.cos(PITCH);
const DEFAULT = { width: 366, height: 400 };
/** What the time track takes off the top. */
export const trackInset = (height: number): number => (height < 300 ? 42 : 60);
/** The numbers beside the field and the letters below it, in squares. */
export const BESIDE = 0.66;
export const BELOW = 0.72;
const EDGE = 0.26;
/** The path of the dogs, below the letters. */
const PATH = 1.25;
const LARGEST = 92;

export function snowLayout(
  boxWidth: number,
  boxHeight: number,
  { columns, rows }: Grid,
  { timed = false, edge = false }: { timed?: boolean; edge?: boolean } = {},
): SnowLayout {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const inset = timed ? trackInset(height) : 0;
  // The numbers at the edge are never under the strip.
  const bar = edge ? 40 : height < 300 ? 32 : 44;
  // Numbers at the edge need as much room on the other two sides.
  const [side, over] = edge ? [BESIDE, BESIDE] : [EDGE, EDGE];
  const wide = columns + BESIDE + side;
  const deep = (rows + over + BELOW + PATH) * DEPTH;
  const top = inset + bar + 4;
  const cell = Math.min(LARGEST, (width - 8) / wide, (height - top - 4) / deep);
  const high = cell * DEPTH;
  // What is left over goes to the village first, and then below the path.
  const spare = height - top - 4 - deep * cell;
  const horizon = top + Math.min(spare * 0.62, height * 0.2);
  const left = (width - wide * cell) / 2 + BESIDE * cell;
  const lane = -(BELOW + PATH * 0.85);
  const room = left / cell - BESIDE;
  return {
    width,
    height,
    cell,
    high,
    left,
    bottom: horizon + (rows + over) * high,
    horizon,
    bar: inset + 3,
    lane,
    home: room > 1 ? -BESIDE - 0.5 : -0.1,
    den: columns + (room > 1 ? 0.6 : -0.45),
  };
}
/** A place on the field, counted in squares from its lower left corner, on the screen. */
export const project = ({ left, bottom, cell, high }: SnowLayout, x: number, y: number) => ({
  x: left + x * cell,
  y: bottom - y * high,
});
/** The upper left corner of a square. */
export const squareSpot = (at: SnowLayout, { columns }: Grid, n: number) =>
  project(at, n % columns, Math.floor(n / columns) + 1);

/** The way of a dog: down to the path, along it to the letter, and then up. In squares. */
export type Place = readonly [x: number, y: number];
export function wayTo(from: Place, to: Place, lane: number): readonly Place[] {
  const way: Place[] = [from, [from[0], lane], [to[0], lane], to];
  return way.filter(([x, y], n) => !n || x !== way[n - 1]![0] || y !== way[n - 1]![1]);
}
/** Where the dog is after a share of its way, and which way it looks. */
export function alongWay(
  way: readonly Place[],
  share: number,
): { readonly x: number; readonly y: number; readonly dx: number; readonly dy: number } {
  const long = way.slice(1).map(([x, y], n) => Math.hypot(x - way[n]![0], y - way[n]![1]));
  let left = Math.max(0, Math.min(1, share)) * long.reduce((sum, one) => sum + one, 0);
  for (const [n, one] of long.entries()) {
    const [from, to] = [way[n]!, way[n + 1]!];
    if (left <= one || n === long.length - 1) {
      const k = one ? Math.min(1, left / one) : 1;
      const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
      return { x: from[0] + dx * k, y: from[1] + dy * k, dx: Math.sign(dx), dy: Math.sign(dy) };
    }
    left -= one;
  }
  return { x: way[0]![0], y: way[0]![1], dx: 0, dy: 0 };
}
