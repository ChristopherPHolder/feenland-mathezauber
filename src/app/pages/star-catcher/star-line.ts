import type { StarStage } from './star-stages';

export type Random = () => number;

/** A post on the bridge: where it stands and whether its number is written on it. */
export interface Landmark {
  readonly value: number;
  readonly labelled: boolean;
}

/** One bridge: a number line from `min` (0 on most) to `max` with its posts. */
export interface StarLine {
  readonly min: number;
  readonly max: number;
  /** Posts along the bridge, ends included. */
  readonly ticks: readonly Landmark[];
  /** The far post is hidden: the child is told where one step (10 or 100) sits instead. */
  readonly mystery: boolean;
  /** The size of one step on a mystery bridge, written on its second post. */
  readonly unit: number;
  /** Faded posts a landmark card brings back for one star, without numbers. */
  readonly hintTicks: readonly number[];
  /**
   * What is special about it: a `piece` out of the middle of a longer bridge, the same seen
   * through Nova's telescope (`zoom`), posts whose `steps` have to be worked out, `frost` below
   * zero, the `frog` who jumps along it, or the bridge from 0 to 1 cut into `parts`.
   */
  readonly look?: 'piece' | 'zoom' | 'steps' | 'frost' | 'frog' | 'parts';
}

/** On the bridge from 0 to 1 a number is so many of this: halves, thirds, fifths and eighths fit. */
export const WHOLE = 120;

/** How long a bridge is, from its first number to its last. */
export const lengthOf = (line: StarLine) => line.max - line.min;

/** A number as it stands on posts, stars and buttons; `format` writes big ones the local way. */
export function numberText(line: StarLine, value: number, format: (n: number) => string = String) {
  if (line.look === 'parts' && value % WHOLE !== 0) {
    const part = gcd(value, WHOLE);
    return `${value / part}/${WHOLE / part}`;
  }
  if (line.look === 'parts') return String(value / WHOLE);
  return value < 0 ? `−${format(-value)}` : format(value);
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/**
 * One star of a round.
 * - `place`: the star carries a number (or a sum, or "halfway between"): slide Nova there.
 * - `landed`: a star lies on the bridge without a label: pick its number.
 * - `compare`: two stars carry numbers: pick the one that lands further along.
 */
export type StarItem =
  | {
      readonly kind: 'place';
      readonly line: StarLine;
      readonly target: number;
      /** What the star carries: "63", "38 + 25", or the two ends of a middle star. */
      readonly label: string;
      /** For a middle star, the two numbers it sits halfway between. */
      readonly between?: readonly [number, number];
      readonly finale: boolean;
      /** Where the frog sits before its jump. */
      readonly from?: number;
      /** The same number as the star before, looked at closely on a piece of the bridge. */
      readonly closer?: boolean;
      /** A close neighbour of a star that took several tries, back for another go. */
      readonly encore?: boolean;
      /** On the level with every bridge: the level this star comes from. */
      readonly as?: StarStage;
    }
  | {
      readonly kind: 'landed';
      readonly line: StarLine;
      readonly target: number;
      readonly options: readonly number[];
      readonly finale: false;
      readonly encore?: boolean;
      readonly as?: StarStage;
    }
  | {
      readonly kind: 'compare';
      readonly line: StarLine;
      readonly pair: readonly [number, number];
      /** What the two stars carry when it is not their number: "6 × 7". */
      readonly labels?: readonly [string, string];
      readonly finale: false;
      readonly encore?: boolean;
      readonly as?: StarStage;
    };

export const int = (random: Random, min: number, max: number) =>
  min + Math.floor(random() * (max - min + 1));
export const pick = <T>(random: Random, items: readonly T[]): T =>
  items[int(random, 0, items.length - 1)];
export const shuffle = <T>(random: Random, items: readonly T[]): T[] => {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = int(random, 0, index);
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
};

/**
 * `count` numbers spread across [low, high] in steps of `step`: one from each equal slice of the
 * range, so the stars land all over the bridge instead of bunching up. Numbers already in
 * `used` are skipped while others are left; a small pool repeats only once it runs out, and
 * never twice in a row.
 */
export function spread(
  random: Random,
  count: number,
  low: number,
  high: number,
  step = 1,
  used: readonly number[] = [],
): number[] {
  const pool: number[] = [];
  for (let value = Math.ceil(low / step) * step; value <= high; value += step) pool.push(value);
  const picked: number[] = [];
  const taken = new Set(used);
  for (let slice = 0; slice < count; slice++) {
    const from = Math.floor((slice * pool.length) / count);
    const to = Math.max(from + 1, Math.floor(((slice + 1) * pool.length) / count));
    const fresh = pool.slice(from, to).filter((value) => !taken.has(value));
    const anywhere = pool.filter((value) => !taken.has(value));
    const last = picked.at(-1);
    const value = fresh.length
      ? pick(random, fresh)
      : anywhere.length
        ? pick(random, anywhere)
        : pick(
            random,
            pool.filter((v) => v !== last),
          );
    picked.push(value);
    taken.add(value);
    if (taken.size >= pool.length) {
      // A small pool (1 to 9) has run out: let numbers come back, but not the one just shown.
      taken.clear();
      taken.add(value);
    }
  }
  return picked;
}

/** Where a number sits on the bridge, from 0 (left post) to 1 (right post). */
export function share(line: StarLine, value: number): number {
  return Math.max(0, Math.min(1, (value - line.min) / (line.max - line.min)));
}
