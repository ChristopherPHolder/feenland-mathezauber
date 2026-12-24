import { TICKS } from './fractions';

/** A point on the cutting board, as shares of its width and height (0 to 1). */
export interface BoardPoint {
  readonly x: number;
  readonly y: number;
}

/** A round food's radius as a share of the board, which is the food's box plus 12 of 124 units each side. */
const PIE_RADIUS = 50 / 124;
/** A stroke this far out (in pie radii) aims the knife at a mark. */
const AIM = 0.35;
/** A stroke that starts this far out and dips this close to the middle cuts where it started too. */
const RIM = 0.5;
const MIDDLE = 0.3;

/** The mark nearest a point on a round food (0 is the top) and how far out it is, in radii. */
export function roundMarkAt(
  point: BoardPoint,
  ticks = TICKS,
): { readonly mark: number; readonly reach: number } {
  const dx = point.x - 0.5;
  const dy = point.y - 0.5;
  const angle = (Math.atan2(dx, -dy) + Math.PI * 2) % (Math.PI * 2);
  return {
    mark: Math.round((angle / (Math.PI * 2)) * ticks) % ticks,
    reach: Math.hypot(dx, dy) / PIE_RADIUS,
  };
}

/** The mark nearest a point along a bar or ribbon, whose marks sit at (4 + 112·m/12) of 120. */
export function stripMarkAt(point: BoardPoint, ticks = TICKS): number {
  const mark = Math.round(((point.x * 120 - 4) * ticks) / 112);
  return Math.min(ticks - 1, Math.max(1, mark));
}

/**
 * The marks a knife stroke cuts at. On a pie or cake the knife cuts along a radius: where the
 * stroke ends, if that is out toward the rim, and also where it started when it came in from the
 * rim through the middle (a swipe right across cuts both ends). Along a bar or ribbon the knife
 * cuts where the stroke ends. The top of a round food (mark 0) is always cut already.
 */
export function strokeCuts(round: boolean, path: readonly BoardPoint[], ticks = TICKS): number[] {
  if (!path.length) return [];
  const end = path[path.length - 1];
  if (!round) return [stripMarkAt(end, ticks)];
  const start = roundMarkAt(path[0], ticks);
  const last = roundMarkAt(end, ticks);
  const closest = Math.min(...path.map((point) => roundMarkAt(point).reach));
  const marks: number[] = [];
  if (last.reach >= AIM) marks.push(last.mark);
  if (start.reach >= RIM && closest < MIDDLE) marks.push(start.mark);
  return [...new Set(marks)].filter((mark) => mark > 0);
}
