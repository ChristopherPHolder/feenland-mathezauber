import { approach } from './motion';

/**
 * How much of a round's time has gone: 0 at the start (and always without a timer), 1 when it has
 * run out. `left` is the share a countdown has left, null when there is none.
 */
export const goneOf = (left: number | null): number =>
  left === null ? 0 : Math.min(1, Math.max(0, 1 - left));

/**
 * Follows the time that has gone, for the thing in a scene that shows it: smoothly while it runs
 * out, and quickly back when the round is over. With calm motion it is simply where it belongs.
 */
export function followGone(now: number, goal: number, dt: number, calm: boolean): number {
  if (calm) return goal;
  const next = approach(now, goal, goal < now ? 4.5 : 3, dt);
  return Math.abs(next - goal) < 0.0005 ? goal : next;
}

/**
 * The part that one of `count` things plays that go one after the other (lamps going out, animals
 * falling asleep): 0 before its turn, 1 after it. All of them are through when `gone` is 1.
 * `overlap` is how many others it shares its time with; 0 is strictly one by one.
 */
export function turnOf(gone: number, n: number, count: number, overlap = 0): number {
  if (gone <= 0 || count <= 0) return 0;
  const from = n / (count + overlap);
  const lasts = (1 + overlap) / (count + overlap);
  return Math.min(1, Math.max(0, (gone - from) / lasts));
}
