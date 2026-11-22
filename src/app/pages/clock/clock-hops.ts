import { addMinutes, minuteOf, minutesBetween, wrapDay } from './clock-time';

/**
 * Building the hops on a "how long?" time line, the strategy the levels teach: hop to the full
 * hour first, then on one whole hour at a time, then the rest. Counting on goes from the start
 * to the end; "how long ago?" counts back from now (the end) to the start.
 *
 * The child taps where each hop lands, types how long the hop is, and adds the hops at the end.
 * Everything here is pure; the page keeps the hops placed so far.
 */

export type HopWay = 'on' | 'back';

export interface HopLine {
  readonly way: HopWay;
  /** Where the hopping begins: the start when counting on, the end when counting back. */
  readonly from: number;
  /** The right stops in hopping order, `from` first and the far end last. */
  readonly stops: readonly number[];
  /**
   * The times the child may tap, in time order: every full hour between the two times and the
   * far end. The right next stop is always one of them, never the only one until the last hop.
   */
  readonly targets: readonly number[];
}

/** A hop the child has placed: where it lands, and the size typed for it once it is right. */
export interface PlacedHop {
  readonly to: number;
  readonly size: number | null;
}

export type HopTap = 'right' | 'fullHour' | 'hourByHour' | 'behind';

/** The full hours strictly between `start` and `end`, going forward. */
function fullHoursBetween(start: number, end: number): number[] {
  const hours: number[] = [];
  const total = minutesBetween(start, end);
  let step = (60 - minuteOf(start)) % 60 || 60;
  while (step < total) {
    hours.push(addMinutes(start, step));
    step += 60;
  }
  return hours;
}

/** The time line for a turn from `start` to `end`. */
export function hopLine(start: number, end: number, way: HopWay = 'on'): HopLine {
  const hours = fullHoursBetween(start, end);
  const on = way === 'on';
  const from = wrapDay(on ? start : end);
  const far = wrapDay(on ? end : start);
  return {
    way,
    from,
    stops: [from, ...(on ? hours : [...hours].reverse()), far],
    targets: on ? [...hours, far] : [far, ...hours],
  };
}

/** Minutes from the line's start (left end) to `time`, for drawing to scale. */
export function lineOffset(line: HopLine, time: number): number {
  const left = line.way === 'on' ? line.from : line.stops.at(-1)!;
  return minutesBetween(left, time);
}

/** The line's length in minutes. */
export function lineLength(line: HopLine): number {
  return minutesBetween(line.stops[0], line.stops.at(-1)!);
}

/** Where the hopping stands after `placed` hops. */
export function hopAt(line: HopLine, placed: number): number {
  return line.stops[Math.min(placed, line.stops.length - 1)];
}

/** The targets still ahead of the hopping, so the child can tap them. */
export function openTargets(line: HopLine, placed: number): number[] {
  if (placed >= line.stops.length - 1) return [];
  const at = hopAt(line, placed);
  const travelled =
    line.way === 'on' ? minutesBetween(line.from, at) : minutesBetween(at, line.from);
  return line.targets.filter((target) => {
    const ahead =
      line.way === 'on' ? minutesBetween(line.from, target) : minutesBetween(target, line.from);
    return ahead > travelled;
  });
}

/**
 * Checks a tap on `target` as the next landing. A hop that skips the full hour from a time
 * between hours is told "full hour first"; a hop over more than one whole hour (or past the
 * last full hour straight to the end) is told "one hour at a time".
 */
export function tapHop(line: HopLine, placed: number, target: number): HopTap {
  if (!openTargets(line, placed).includes(target)) return 'behind';
  if (target === line.stops[placed + 1]) return 'right';
  return minuteOf(hopAt(line, placed)) !== 0 ? 'fullHour' : 'hourByHour';
}

/** How long the hop that lands on stop `index + 1` is, in minutes. */
export function hopSize(line: HopLine, index: number): number {
  const a = line.stops[index];
  const b = line.stops[index + 1];
  return line.way === 'on' ? minutesBetween(a, b) : minutesBetween(b, a);
}

/** Whether every hop is placed and sized, so all that is left is adding them. */
export function hopsDone(line: HopLine, hops: readonly PlacedHop[]): boolean {
  return hops.length === line.stops.length - 1 && hops.every((hop) => hop.size !== null);
}

/** The kind of hop, for the rule a wrong size gets: a whole hour, or counting in fives. */
export function hopKind(line: HopLine, index: number): 'hour' | 'count' {
  const a = line.stops[index];
  const b = line.stops[index + 1];
  return minuteOf(a) === 0 && minuteOf(b) === 0 ? 'hour' : 'count';
}
