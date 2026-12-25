import type { Cell } from './robots-parts';
import type { Belly } from './robots-solver';
import { FEET_HIGH, HEAD_HIGH, RIM } from './robots-figure';

/**
 * Where the robot is on the screen, in pixels. The 3D world, the flat scene and the buttons over them
 * use these same places, so a finger on a square is a finger on that square at every size.
 */
export interface RobotLayout {
  readonly width: number;
  readonly height: number;
  /** One square of the belly. */
  readonly cell: number;
  /** The upper left corner of the belly. */
  readonly left: number;
  readonly top: number;
  /** How much of its full size the head has. */
  readonly head: number;
  /** Where the robot stands: below the picture when there is no room for the feet. */
  readonly floor: number;
}
const DEFAULT = { width: 366, height: 400 };
/** What the time track takes off the top. */
export const trackInset = (height: number): number => (height < 300 ? 40 : 52);
/** A square a small finger can hit; the head and the feet give way before it gets smaller. */
const COMFY = 46;
const LARGEST = 78;
const ARMS = 1.7;

export function robotLayout(
  boxWidth: number,
  boxHeight: number,
  belly: Pick<Belly, 'width' | 'height'>,
  { timed = false }: { timed?: boolean } = {},
): RobotLayout {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const inset = timed ? trackInset(height) : 0;
  const high = height - inset;
  const body = belly.height + RIM * 2;
  const whole = high / (body + HEAD_HIGH + FEET_HIGH + 0.35);
  // Only the upper half of the head, and no feet.
  const tight = high / (body + 1.15);
  const cell = Math.min(
    LARGEST,
    (width - 8) / (belly.width + RIM * 2 + ARMS),
    Math.max(whole, Math.min(COMFY, tight)),
  );
  const rest = high - body * cell;
  const head = Math.max(0.5, Math.min(1, (rest * 0.74) / (HEAD_HIGH * cell)));
  const above = Math.min(rest - 4, (HEAD_HIGH * head + 0.15) * cell);
  const below = Math.min(rest - above, FEET_HIGH * cell);
  // What is left over goes above and below, a little more above.
  const spare = rest - above - below;
  const top = inset + spare * 0.62 + above + RIM * cell;
  return {
    width,
    height,
    cell,
    left: width / 2 - (belly.width * cell) / 2,
    top,
    head,
    floor: top + (belly.height + RIM + FEET_HIGH) * cell,
  };
}
/** The middle of the belly. */
export const centerOf = (
  { left, top, cell }: RobotLayout,
  { width, height }: Pick<Belly, 'width' | 'height'>,
) => ({ x: left + (width * cell) / 2, y: top + (height * cell) / 2 });
export const cellSpot = ({ left, top, cell }: RobotLayout, [x, y]: Cell) => ({
  x: left + x * cell,
  y: top + y * cell,
});

// ---- The bench with the parts ------------------------------------------------------------------------------

export interface BenchLayout {
  /** One square of a part on the bench, in pixels. */
  readonly cell: number;
  /** Every part has a place in which it can turn. */
  readonly slots: readonly { readonly x: number; readonly y: number; readonly size: number }[];
}
/** Air round a part, in squares, and the bench's own edge, in pixels. */
const AIR = 0.35;
const EDGE = 7;
/** Lays the parts out in one, two or three rows, whichever makes them biggest. */
export function benchLayout(
  boxWidth: number,
  boxHeight: number,
  reaches: readonly number[],
  { largest = LARGEST, edge = EDGE }: { largest?: number; edge?: number } = {},
): BenchLayout {
  const width = (boxWidth || 300) - edge * 2;
  const height = (boxHeight || 120) - edge * 2;
  const sizes = reaches.map((reach) => Math.max(2, reach) + AIR);
  const total = (list: readonly number[]) => list.reduce((sum, size) => sum + size, 0);
  let best: { cell: number; rows: readonly (readonly number[])[] } | null = null;
  for (let count = 1; count <= Math.min(3, sizes.length); count++) {
    const rows: number[][] = [[]];
    const share = total(sizes) / count;
    for (const size of sizes) {
      const row = rows.at(-1)!;
      if (rows.length < count && row.length && total(row) + size / 2 > share) rows.push([size]);
      else row.push(size);
    }
    const cell = Math.min(
      largest,
      width / Math.max(...rows.map(total)),
      height / total(rows.map((row) => Math.max(...row))),
    );
    if (!best || cell > best.cell + 0.5) best = { cell, rows };
  }
  const { cell, rows } = best!;
  const highs = rows.map((row) => Math.max(...row) * cell);
  // What is left over goes evenly between the parts.
  const down = (height - total(highs)) / (rows.length + 1);
  let top = down;
  const slots = rows.flatMap((row, n) => {
    const high = highs[n]!;
    const between = Math.min(cell, (width - total(row) * cell) / (row.length + 1));
    let left = (width - total(row) * cell - between * (row.length - 1)) / 2;
    const line = row.map((share) => {
      const size = share * cell;
      const slot = { x: edge + left, y: edge + top + (high - size) / 2, size };
      left += size + between;
      return slot;
    });
    top += high + down;
    return line;
  });
  return { cell, slots };
}
