import type { Clues } from './dig-lines';
import type { Glaze } from './dig-pictures';

/**
 * Where the wall is on the screen, in pixels. The 3D world, the flat scene, the numbers and the
 * buttons over them use these same places, so a finger on a square is a finger on that square.
 */
export interface DigLayout {
  readonly width: number;
  readonly height: number;
  /** One square of the wall. */
  readonly cell: number;
  /** The upper left corner of the squares. */
  readonly left: number;
  readonly top: number;
  /** The numbers beside the rows and above the columns take this much, in squares. */
  readonly beside: number;
  readonly above: number;
  /** The ground the wall stands on. */
  readonly ground: number;
  /** How tall a meerkat is, and where they stand. */
  readonly tall: number;
  readonly stands: readonly { readonly x: number; readonly y: number }[];
}
const DEFAULT = { width: 366, height: 400 };
/** What the time track takes off the top. */
export const trackInset = (height: number): number => (height < 300 ? 42 : 60);
/** The stone round the squares and the numbers, in squares. */
export const RIM = 0.24;
const LARGEST = 88;
/** The room one number takes, in squares. */
export const NUMBER = { wide: 0.44, high: 0.54 } as const;

const most = (clues: Clues['rows']) => Math.max(...clues.map((clue) => clue?.length ?? 1));

export function digLayout(
  boxWidth: number,
  boxHeight: number,
  clues: Clues,
  { timed = false }: { timed?: boolean } = {},
): DigLayout {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const inset = timed ? trackInset(height) : 0;
  const high = height - inset;
  const columns = clues.columns.length;
  const rows = clues.rows.length;
  const beside = Math.max(0.9, most(clues.rows) * NUMBER.wide + 0.3);
  const above = Math.max(0.9, most(clues.columns) * NUMBER.high + 0.24);
  const wide = columns + beside + RIM * 2;
  const tallWall = rows + above + RIM * 2;
  // The meerkats stand beside the wall where there is room, or else in front of it.
  const fit = (strip: number) =>
    Math.min(LARGEST, (width - 8) / wide, (high - strip - 6) / tallWall);
  const beyond = Math.max(9, high * (high < 300 ? 0.05 : 0.09));
  const roomy = (width - wide * fit(beyond)) / 2 > Math.max(44, high * 0.13);
  const strip = roomy ? beyond : Math.max(20, Math.min(110, high * 0.17));
  const cell = fit(strip);
  const spare = high - strip - tallWall * cell;
  const wallTop = inset + spare * 0.55;
  const ground = wallTop + tallWall * cell;
  const free = (width - wide * cell) / 2;
  const tall = roomy ? Math.min(free * 1.5, high * 0.42, 230) : strip * 1.02;
  const foot = Math.min(height - strip * 0.12, ground + strip * (roomy ? 0.6 : 0.92));
  const edge = roomy ? free / 2 : tall * 0.42;
  return {
    width,
    height,
    cell,
    left: width / 2 - (wide * cell) / 2 + (RIM + beside) * cell,
    top: wallTop + (RIM + above) * cell,
    beside,
    above,
    ground,
    tall,
    stands: roomy
      ? [
          { x: edge, y: foot },
          { x: width - edge, y: foot },
        ]
      : [
          { x: edge, y: foot },
          { x: width - edge, y: foot },
          { x: width / 2, y: foot },
        ],
  };
}
/** The upper left corner of a square. */
export const squareSpot = ({ left, top, cell }: DigLayout, columns: number, n: number) => ({
  x: left + (n % columns) * cell,
  y: top + Math.floor(n / columns) * cell,
});
/** The square under a finger, or null beside the wall. */
export function squareUnder(
  { left, top, cell }: DigLayout,
  { rows, columns }: Clues,
  x: number,
  y: number,
): number | null {
  const column = Math.floor((x - left) / cell);
  const row = Math.floor((y - top) / cell);
  if (column < 0 || row < 0 || column >= columns.length || row >= rows.length) return null;
  return row * columns.length + column;
}

export interface NumberSpot {
  readonly way: 'row' | 'column';
  readonly n: number;
  /** The number, or null where the wind has worn it away. */
  readonly value: number | null;
  /** The colour of its stones, on a wall in two colours. */
  readonly glaze: Glaze | null;
  /** All the stones of the line together, wherever they lie. */
  readonly round: boolean;
  readonly x: number;
  readonly y: number;
}
/** The middle of every number: the rows' end at the wall, the columns' stand on it. */
export function numberSpots(
  { left, top, cell }: DigLayout,
  { rows, columns, tones, round }: Clues,
): readonly NumberSpot[] {
  const spots = (way: 'row' | 'column', clues: Clues['rows']) => {
    const side = way === 'row' ? 'rows' : 'columns';
    return clues.flatMap((clue, n) =>
      (clue ?? [null]).map((value, k, { length }) => {
        const back = length - 1 - k;
        // A round number needs a little more room to the edge.
        const single = value !== null && round?.[side][n] === true;
        const room = single ? 0.06 : 0;
        const [x, y] =
          way === 'row'
            ? [-0.42 - room - back * NUMBER.wide, n + 0.5]
            : [n + 0.5, -0.44 - room - back * NUMBER.high];
        const tone = tones?.[side][n]?.[k];
        return {
          way,
          n,
          value,
          glaze: tones && tone ? tones.glazes[tone - 1]! : null,
          round: single,
          x: left + x * cell,
          y: top + y * cell,
        };
      }),
    );
  };
  return [...spots('row', rows), ...spots('column', columns)];
}
