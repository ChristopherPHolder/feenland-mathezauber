import { equivalent, frac, type Fraction } from './fractions';
import { pick, randomInt, shuffle, type Random } from '../../core/random';
import type { Food } from './picnic-levels';

/**
 * Shares made of several pieces: what is left of a whole, two friends' pieces put together, and
 * what is left when a friend takes some of the pieces that are there.
 * The pieces always have the same size, so only their number changes.
 */
export interface PartsTask {
  readonly kind: 'parts';
  /**
   * `rest`: `first` is gone, how much is left? `join`: `first` and `second` together.
   * `take`: `first` is there and `second` of it goes.
   */
  readonly op: 'rest' | 'join' | 'take';
  readonly food: Food;
  readonly first: Fraction;
  readonly second: Fraction | null;
  /** The answer. */
  readonly share: Fraction;
  readonly choices: readonly Fraction[];
  /** Under a cloth: only the fractions show. */
  readonly covered: boolean;
}

/** What a picnic measures, with its size in the smaller unit. */
export const MEASURES = {
  litre: { total: 1000, sign: 'ml' },
  hour: { total: 60, sign: 'min' },
  metre: { total: 100, sign: 'cm' },
} as const;
export type Measure = keyof typeof MEASURES;

/** A fraction of a litre, an hour or a metre, in millilitres, minutes or centimetres. */
export interface MeasureTask {
  readonly kind: 'measure';
  readonly unit: Measure;
  readonly share: Fraction;
  readonly choices: readonly number[];
}

/** How many pieces: enough to need counting, few enough to see. */
const PIECES = [4, 5, 6, 8] as const;

/** The share and three wrong answers from `slips`, best slips first, never the same amount. */
function choices(random: Random, share: Fraction, slips: readonly Fraction[]): Fraction[] {
  const wrong: Fraction[] = [];
  for (const slip of slips) {
    if (slip.n < 1 || slip.n > slip.d || equivalent(slip, share)) continue;
    if (wrong.some((other) => other.n === slip.n && other.d === slip.d)) continue;
    wrong.push(slip);
    if (wrong.length === 3) break;
  }
  return shuffle(random, [share, ...wrong]);
}

/** Some pieces are eaten: which fraction is left? */
export function restTask(random: Random, food: Food, covered = false): PartsTask {
  const d = pick(random, PIECES);
  // Never half eaten: then what is left and what is gone would be the same answer.
  const eaten = pick(
    random,
    Array.from({ length: d - 1 }, (_, index) => index + 1).filter((n) => n * 2 !== d),
  );
  const left = d - eaten;
  return {
    kind: 'parts',
    op: 'rest',
    food,
    first: frac(eaten, d),
    second: null,
    share: frac(left, d),
    // The part that is gone, one piece off, and the pieces left counted as the whole.
    choices: choices(random, frac(left, d), [
      frac(eaten, d),
      frac(left + 1, d),
      frac(left - 1, d),
      frac(left, d + 1),
      frac(1, left),
      frac(1, d),
    ]),
    covered,
  };
}

/** Two friends put their pieces together. With `whole` they make a whole. */
export function joinTask(random: Random, food: Food, covered = false, whole = false): PartsTask {
  const d = pick(random, PIECES);
  const sum = whole ? d : randomInt(random, 3, d - 1);
  const a = randomInt(random, 1, sum - 1);
  const share = frac(sum, d);
  return {
    kind: 'parts',
    op: 'join',
    food,
    first: frac(a, d),
    second: frac(sum - a, d),
    share,
    // Adding the bottom numbers too, one piece off, or only one friend's pieces.
    choices: choices(random, share, [
      frac(sum, d * 2),
      ...shuffle(random, [frac(sum + 1, d), frac(sum - 1, d)]),
      frac(Math.max(a, sum - a), d),
      frac(sum, d + 1),
      frac(1, d),
    ]),
    covered,
  };
}

/** Some of a food is there, and a friend takes a part of it: how much is still there? */
export function takeTask(random: Random, food: Food, covered = false): PartsTask {
  const d = pick(random, [5, 6, 8] as const);
  const there = randomInt(random, 3, d - 1);
  // Never half of what is there: then both parts would be the same answer.
  const taken = pick(
    random,
    Array.from({ length: there - 1 }, (_, index) => index + 1).filter((n) => n * 2 !== there),
  );
  const share = frac(there - taken, d);
  return {
    kind: 'parts',
    op: 'take',
    food,
    first: frac(there, d),
    second: frac(taken, d),
    share,
    // The part that goes, one piece off, and the pieces that were there counted as the whole.
    choices: choices(random, share, [
      frac(taken, d),
      frac(there - taken, there),
      ...shuffle(random, [frac(share.n + 1, d), frac(share.n - 1, d)]),
      frac(there, d),
      frac(share.n, d + 1),
      frac(1, d),
    ]),
    covered,
  };
}

/** Real slips for a fraction of a measure, the likeliest first; the answer is never among them. */
export function measureChoices(random: Random, unit: Measure, share: Fraction): number[] {
  const { total } = MEASURES[unit];
  const part = total / share.d;
  const answer = part * share.n;
  const slips = [
    // An hour read as if it had a hundred minutes: ¼ h is not 25 minutes.
    ...(unit === 'hour' ? [(100 * share.n) / share.d] : []),
    // One part only, the parts that are missing, and one part too many.
    part,
    total - answer,
    // The bottom number read as a size: ¼ m is not 40 cm.
    (unit === 'litre' ? 100 : 10) * (share.d % 10),
    answer + part,
    answer / 2,
    answer * 2,
    answer - part,
    // A litre or metre with a nought lost on the way.
    ...(unit === 'hour' ? [answer - 5, answer + 5] : [answer / 10]),
  ].filter((n) => Number.isInteger(n) && n > 0 && n < total && n !== answer);
  const [first, ...rest] = [...new Set(slips)].slice(0, 5);
  return [answer, first, ...shuffle(random, rest).slice(0, 2)].sort((a, b) => a - b);
}

export function measureTask(random: Random, unit: Measure, share: Fraction): MeasureTask {
  return { kind: 'measure', unit, share, choices: measureChoices(random, unit, share) };
}

/**
 * A missed measure comes back as the same fraction of another measure; when no other shares out
 * into whole numbers (a third of a litre), as another fraction of the same one.
 */
export function echoMeasure(random: Random, { unit, share }: MeasureTask): MeasureTask {
  const others = (Object.keys(MEASURES) as Measure[]).filter(
    (other) => other !== unit && MEASURES[other].total % share.d === 0,
  );
  if (others.length) return measureTask(random, pick(random, others), share);
  return measureTask(random, unit, frac(share.n > 1 ? 1 : share.d === 8 ? 3 : 2, share.d));
}
