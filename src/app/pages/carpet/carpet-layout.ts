import type { CarpetFrame, Loom, Piece } from './carpet-frame';
import type { Hole } from './carpet-tasks';

/**
 * Where everything lies, in pixels of the scene's box: the wooden frame with the carpet, the sign
 * on it, the lantern, and the city behind. The flat scene and the labels use the pixels as they
 * are; the 3D world hangs its things at the same places.
 */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Layout {
  readonly width: number;
  readonly height: number;
  /** Where the sky meets the clouds. */
  readonly horizon: number;
  /** The middle line of the beam the carpet hangs on, and where the posts stand. */
  readonly beam: number;
  readonly posts: readonly [number, number];
  readonly deck: number;
  /** The room for carpet, and one knot in it. */
  readonly loom: Box;
  readonly knot: { readonly width: number; readonly height: number };
  /** Between two pieces that hang apart. */
  readonly gap: number;
  readonly sign: Point;
  /** The candle of the lantern, which hangs from the right post. */
  readonly lantern: Point;
  readonly moth: Point;
  /** One size for lantern, moth and wood. */
  readonly unit: number;
}

const DEFAULT = { width: 366, height: 380 };
const BIGGEST = 54;

export function layoutFor(boxWidth: number, boxHeight: number, loom: Loom, timed = false): Layout {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const unit = Math.max(20, Math.min(46, Math.min(width * 0.09, height * 0.105)));
  const small = height < 330;
  // The time track lies across the top, the sign under it, then the beam.
  const top = timed ? (small ? 42 : 52) : 4;
  const sign = Math.max(15, unit * 0.62);
  const least = top + sign * 2 + 4;
  const deck = height - Math.max(10, unit * 0.5);
  const beam = Math.min(Math.max(least, height * 0.27), height * 0.45);
  const side = Math.max(26, unit * 1.15);
  const inside = Math.min(width - 2 * side, 860);
  const gap = Math.max(8, unit * 0.32);
  const roomWide = inside - gap * (loom.across - 1);
  const roomHigh = deck - beam - unit * 0.9 - gap * (loom.down - 1);
  const across = Math.min(roomWide / loom.room, BIGGEST);
  // The knots of a long carpet are slim, so that it does not become a ribbon.
  const down = Math.min(roomHigh / loom.knots, BIGGEST, Math.max(across * 1.4, 38));
  const wide = across * loom.room + gap * (loom.across - 1);
  const high = down * loom.knots + gap * (loom.down - 1);
  const x = (width - wide) / 2;
  // Low frames hang their carpet in the middle of the room there is.
  const y = beam + unit * 0.3 + Math.max(0, (roomHigh - down * loom.knots) * 0.45);
  const left = Math.max(side * 0.55, x - side * 0.62);
  return {
    width,
    height,
    horizon: height * 0.5,
    beam: y - unit * 0.3,
    posts: [left, width - left],
    deck,
    loom: { x, y, width: wide, height: high },
    knot: { width: across, height: down },
    gap,
    sign: { x: width / 2, y: Math.max(top + sign, y - unit * 0.3 - sign * 0.95) },
    lantern: { x: width - left, y: y - unit * 0.3 - unit * 0.75 },
    moth: { x: left + unit * 0.35, y: y - unit * 0.3 - unit * 0.75 },
    unit,
  };
}

/** Where a piece hangs. */
export function pieceBox(
  { loom, knot, gap }: Layout,
  {
    c,
    r,
    strips,
    knots,
    column,
    row,
  }: Pick<Piece, 'c' | 'r' | 'strips' | 'knots' | 'column' | 'row'>,
  { cut, pieces }: Pick<CarpetFrame, 'cut' | 'pieces'>,
): Box {
  // A carpet in one piece hangs in the middle of the room its pieces need.
  const columns = Math.max(0, ...pieces.map((one) => one.column));
  const rows = Math.max(0, ...pieces.map((one) => one.row));
  const spreadX = cut ? gap * column : (gap * columns) / 2;
  const spreadY = cut ? gap * row : (gap * rows) / 2;
  return {
    x: loom.x + c * knot.width + spreadX,
    y: loom.y + r * knot.height + spreadY,
    width: strips * knot.width,
    height: knots * knot.height,
  };
}
/** Where a hole is, while the carpet hangs in one piece. */
export const holeBox = ({ loom, knot }: Layout, { c, r, strips, knots }: Hole): Box => ({
  x: loom.x + c * knot.width,
  y: loom.y + r * knot.height,
  width: strips * knot.width,
  height: knots * knot.height,
});
/** Where the roll stands: right after the strips that hang. */
export function rollBox(at: Layout, frame: Pick<CarpetFrame, 'pieces' | 'loom'>): Box {
  const { loom, knot, gap, unit } = at;
  const hung = frame.pieces.reduce((sum, { strips }) => sum + strips, 0);
  const width = unit * 1.15;
  const x = Math.min(loom.x + hung * knot.width + gap, at.posts[1] - width - unit * 0.3);
  return { x, y: loom.y, width, height: frame.loom.knots * knot.height };
}
/** The middle of the line after this many strips, while the carpet is still in one piece. */
export const foldX = (at: Layout, line: number, frame: Pick<CarpetFrame, 'pieces'>): number =>
  pieceBox(
    at,
    { c: line, r: 0, strips: 0, knots: 0, column: 0, row: 0 },
    { cut: false, pieces: frame.pieces },
  ).x;

// ---- The city --------------------------------------------------------------------------------------

export interface Tower extends Point {
  /** From the clouds up to the tip of its roof, and half its width. */
  readonly tall: number;
  readonly half: number;
  /** 0 to 2: the shape of its roof. */
  readonly roof: number;
}
/** The towers stand side by side behind the frame, the last one the tallest of all. */
export function cityOf(
  { width, height, horizon }: Pick<Layout, 'width' | 'height' | 'horizon'>,
  towers: number,
): readonly Tower[] {
  const each = width / towers;
  const foot = horizon + height * 0.16;
  return Array.from({ length: towers }, (_, n) => {
    const last = n === towers - 1;
    const tall = height * (last ? 0.6 : 0.4 + 0.12 * Math.abs(Math.sin(n * 2.3 + 1)));
    return {
      x: each * (n + 0.5),
      y: foot + (n % 2 ? height * 0.03 : 0),
      tall,
      half: Math.min(each * 0.3, height * 0.075) * (last ? 1.15 : 1),
      roof: last ? 2 : n % 2,
    };
  });
}

/** Pixels to one unit of the world. */
export const scaleOf = ({ width, height }: Pick<Layout, 'width' | 'height'>): number =>
  Math.min(width, height * 1.3) / 10;
