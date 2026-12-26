import { approach, clamp01 } from './motion';

/*
 * The time of a round as something in the scene that empties, fills or goes out bit by bit. Plain
 * numbers only, so the 3D worlds and the flat scenes count the same.
 */

/**
 * How much of a round's time has gone: 0 at the start (and always without a timer), 1 when it has
 * run out. `left` is the share a countdown has left, null when there is none.
 */
export const goneOf = (left: number | null): number => (left === null ? 0 : clamp01(1 - left));

/**
 * Follows the share of the time that is gone (0 to 1, null without a clock), smoothly though the
 * clock ticks. With the round over or the clock off it runs back to 0, quicker than it came. With
 * calm motion it is simply where it belongs.
 */
export function followGone(
  shown: number,
  gone: number | null,
  dt: number,
  calm: boolean,
  back = 4.5,
): number {
  const goal = clamp01(gone ?? 0);
  if (calm) return goal;
  const next = approach(shown, goal, goal < shown ? back : 3, dt);
  return Math.abs(next - goal) < 0.0005 ? goal : next;
}

/**
 * How far the `n`th of `many` things has come that happen one after the other while the time runs
 * out (lamps going out, animals falling asleep): 0 before its turn, 1 after it. `soft` is how many
 * are on their way at once; 1 is strictly one by one.
 */
export const turnOf = (gone: number, n: number, many: number, soft = 1): number =>
  clamp01((gone * (many - 1 + soft) - n) / soft);
