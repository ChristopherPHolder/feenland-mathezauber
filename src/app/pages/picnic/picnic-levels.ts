import {
  compareFractions,
  equalSizes,
  equivalent,
  Fraction,
  frac,
  fractionOfSet,
  TICKS,
  unevenSizes,
} from './fractions';
import {
  joinTask,
  measureTask,
  echoMeasure,
  restTask,
  takeTask,
  type MeasureTask,
  type PartsTask,
} from './picnic-parts';
import type { PicnicStage } from './picnic-stages';
import { pick, randomInt, shuffle, type Random } from '../../core/random';
// Re-exported for branches opened before core/random existed; import from core/random instead.
export { shuffle, type Random } from '../../core/random';
export {
  isMastered,
  picnicExample,
  picnicLevels,
  picnicPosition,
  picnicStage,
  picnicStages,
  TOTAL_STAGES,
  type PicnicStage,
} from './picnic-stages';
export { MEASURES, type Measure, type MeasureTask, type PartsTask } from './picnic-parts';

/** What is shared: round foods are cut from the middle, strips from end to end. */
export type Food = 'pie' | 'bar' | 'ribbon' | 'cake';

export const roundFood = (food: Food) => food === 'pie' || food === 'cake';

/** A food drawn already cut: the size of each piece (shares of the whole) and which have jam. */
export interface Drawing {
  readonly food: Food;
  readonly sizes: readonly number[];
  readonly shaded: readonly boolean[];
}

/** Cut the food fairly for everyone on the blanket. */
export interface CutTask {
  readonly kind: 'cut';
  readonly food: Food;
  readonly parts: number;
  /** Cuts already made ("halve the halves"); they stay. */
  readonly preset: readonly number[];
  /** Cut marks on the food: twelve, or sixteen when there are eighths to cut. */
  readonly ticks?: number;
}
/** Is this cut fair? */
export interface FairTask {
  readonly kind: 'fair';
  readonly food: Food;
  readonly sizes: readonly number[];
  readonly fair: boolean;
}
/** Which fraction is the friend's share? */
export interface NameTask {
  readonly kind: 'name';
  readonly food: Food;
  readonly share: Fraction;
  readonly choices: readonly Fraction[];
}
/** Which plate shows the fraction? */
export interface PickTask {
  readonly kind: 'pick';
  readonly share: Fraction;
  readonly plates: readonly Drawing[];
  readonly answer: number;
}
/** Who gets more? Two blankets, the same food on each. */
export interface CompareTask {
  readonly kind: 'compare';
  readonly food: Food;
  readonly left: Fraction;
  readonly right: Fraction;
  /** The food sits under a cloth: only the friends and the fraction show. */
  readonly covered: boolean;
  /** Offer "the same" as an answer. */
  readonly same: boolean;
  /** One side is a half, to measure the other one against. */
  readonly half?: boolean;
}
/** Deal a basket of berries onto plates, then say how many `share` of them is. */
export interface DealTask {
  readonly kind: 'deal';
  readonly share: Fraction;
  readonly total: number;
  /** The handfuls a child may deal to every plate at once. */
  readonly handfuls: readonly number[];
  readonly choices: readonly number[];
  /**
   * The other way round: `share` of the berries lies on the first plates already, the other
   * plates are empty, and the question is how many berries there are in all.
   */
  readonly whole?: boolean;
}

export type Task =
  | CutTask
  | FairTask
  | NameTask
  | PickTask
  | CompareTask
  | DealTask
  | PartsTask
  | MeasureTask;
export type TaskKind = Task['kind'];

/** Six shares, then the big cake. */
export const SHARES = 6;
export const ROUND_LENGTH = SHARES + 1;
/** Three first-try shares in a row bring out the golden spoon: points double until a slip. */
export const GOLDEN_STREAK = 3;

// ---- Task makers ------------------------------------------------------------------------------

const cutTask = (food: Food, parts: number, halved = false): CutTask => ({
  kind: 'cut',
  food,
  parts,
  // "Halve the halves": a round food comes cut top to bottom, a strip across the middle.
  preset: halved ? (roundFood(food) ? [0, TICKS / 2] : [TICKS / 2]) : [],
});

/** Cut marks on a round food with eighths to cut: a mark between any two eighths as well. */
const EIGHTH_TICKS = 16;
/** Only round foods: sixteen marks along a bar would be too close together for a finger. */
const eighthsTask = (food: 'pie' | 'cake', parts: number, given: 1 | 2 | 4): CutTask => ({
  kind: 'cut',
  food,
  parts,
  preset: given === 1 ? [] : Array.from({ length: given }, (_, at) => (at * EIGHTH_TICKS) / given),
  ticks: EIGHTH_TICKS,
});

export const cutTicks = (task: Pick<CutTask, 'ticks'>) => task.ticks ?? TICKS;

function fairTask(random: Random, food: Food, parts: number, fair: boolean): FairTask {
  return {
    kind: 'fair',
    food,
    fair,
    sizes: fair
      ? equalSizes(parts)
      : unevenSizes(parts, randomInt(random, 0, parts - 1), 0.4 + random() * 0.2),
  };
}

/** Wrong answers a child might really give for `share`, never the same amount as it. */
export function nameChoices(random: Random, share: Fraction): Fraction[] {
  const { n, d } = share;
  const units = [2, 3, 4, 5, 6, 8, 10].filter((x) => x !== d);
  const candidates: Fraction[] = isUnitShare(share)
    ? [
        ...units.sort((a, b) => Math.abs(a - d) - Math.abs(b - d)).map((x) => frac(1, x)),
        frac(d - 1, d),
      ]
    : [
        frac(d - n, d),
        frac(n, d + 1),
        frac(n + 1, d),
        frac(n - 1, d),
        frac(1, d),
        frac(n, d - 1),
        frac(n, d + 2),
        frac(1, d + 1),
      ];
  const wrong = candidates
    .filter((f) => f.n > 0 && f.d > 1 && f.n < f.d && !equivalent(f, share))
    .filter(
      (f, index, all) => all.findIndex((other) => other.n === f.n && other.d === f.d) === index,
    )
    .slice(0, 4);
  return shuffle(random, [share, ...shuffle(random, wrong).slice(0, 3)]);
}
const isUnitShare = (f: Fraction) => f.n === 1;

function nameTask(random: Random, food: Food, share: Fraction): NameTask {
  return { kind: 'name', food, share, choices: nameChoices(random, share) };
}

const drawing = (food: Food, sizes: readonly number[], jam: number): Drawing => ({
  food,
  sizes,
  shaded: sizes.map((_, index) => index < jam),
});

/**
 * Four plates: the share cut fairly, the same pieces cut unfairly, the wrong number of pieces,
 * and the wrong number with jam. None of the others is the same amount as the share.
 */
export function pickTask(random: Random, food: Food, share: Fraction): PickTask {
  const { n, d } = share;
  const right = drawing(food, equalSizes(d), n);
  const uneven = drawing(food, unevenSizes(d, randomInt(random, 0, d - 1), 0.5), n);
  const otherD =
    [d + 1, d - 1, d * 2, d + 2].find((x) => x > n && x > 1 && !equivalent(frac(n, x), share)) ??
    d + 1;
  const parts = drawing(food, equalSizes(otherD), n);
  const jam = [n + 1, n - 1, d - n].find((x) => x > 0 && x < d && !equivalent(frac(x, d), share));
  const fourth = jam ? drawing(food, equalSizes(d), jam) : drawing(food, equalSizes(otherD + 1), n);
  const plates = shuffle(random, [right, uneven, parts, fourth]);
  return { kind: 'pick', share, plates, answer: plates.indexOf(right) };
}

function compareTask(
  food: Food,
  left: Fraction,
  right: Fraction,
  covered: boolean,
  same: boolean,
): CompareTask {
  return { kind: 'compare', food, left, right, covered, same };
}

/** Plausible slips for "n⁄d of total": one plate, all of it, one off, the number of plates. */
export function dealChoices(random: Random, share: Fraction, total: number): number[] {
  const answer = fractionOfSet(share, total) ?? 0;
  const plate = total / share.d;
  const wrong = [plate, answer + 1, answer - 1, total - answer, answer + 2, share.d, answer - 2]
    .filter((x) => x > 0 && x !== answer && x <= total)
    .filter((x, index, all) => all.indexOf(x) === index);
  return [answer, ...shuffle(random, wrong).slice(0, 3)].sort((a, b) => a - b);
}

function dealTask(
  random: Random,
  share: Fraction,
  total: number,
  handfuls: readonly number[],
): DealTask {
  return { kind: 'deal', share, total, handfuls, choices: dealChoices(random, share, total) };
}

/** Berries on one plate of a deal once everything is shared out. */
export const onePlate = ({ share, total }: Pick<DealTask, 'share' | 'total'>) => total / share.d;

/** "⅓ of the berries is 4": how many are there in all, with `each` berries on every plate? */
export function wholeTask(random: Random, share: Fraction, each: number): DealTask {
  const total = share.d * each;
  const given = share.n * each;
  const wrong = [
    // Every plate taken for the friends' plates together, one plate too few or too many, and
    // the bottom number added on instead of shared by.
    ...(share.n > 1 ? [given * share.d] : []),
    total - each,
    total + each,
    given + share.d,
    given * 2,
    total + 1,
  ].filter((n, index, all) => n !== total && n !== given && all.indexOf(n) === index);
  const [first, ...rest] = wrong.slice(0, 5);
  const choices = [total, first, ...shuffle(random, rest).slice(0, 2)].sort((a, b) => a - b);
  return { kind: 'deal', share, total, handfuls: [], choices, whole: true };
}

/** A basket for `share` from `min` to `max` berries that shares out evenly. */
function basket(random: Random, share: Fraction, min: number, max: number): number {
  const sizes: number[] = [];
  for (let total = min; total <= max; total++) if (total % share.d === 0) sizes.push(total);
  return pick(random, sizes.length ? sizes : [share.d * 2]);
}

const UNITS = [2, 3, 4, 6, 8].map((d) => frac(1, d));
const NON_UNITS = [
  frac(2, 3),
  frac(3, 4),
  frac(2, 4),
  frac(3, 6),
  frac(4, 6),
  frac(5, 6),
  frac(3, 8),
  frac(5, 8),
  frac(6, 8),
  frac(7, 8),
];
const RIBBONS = [
  frac(1, 2),
  frac(1, 3),
  frac(2, 3),
  frac(1, 4),
  frac(3, 4),
  frac(1, 5),
  frac(2, 5),
  frac(3, 5),
  frac(1, 6),
  frac(5, 6),
  frac(3, 8),
  frac(3, 10),
  frac(7, 10),
];
/** Pairs that are the same amount, and pairs that only look alike. */
export const SAME_PAIRS: readonly [Fraction, Fraction][] = [
  [frac(1, 2), frac(2, 4)],
  [frac(1, 3), frac(2, 6)],
  [frac(1, 2), frac(3, 6)],
  [frac(1, 4), frac(2, 8)],
  [frac(2, 3), frac(4, 6)],
  [frac(3, 4), frac(6, 8)],
  [frac(1, 2), frac(4, 8)],
];
export const NEAR_PAIRS: readonly [Fraction, Fraction][] = [
  [frac(1, 2), frac(2, 6)],
  [frac(2, 4), frac(1, 3)],
  [frac(1, 3), frac(3, 6)],
  [frac(1, 4), frac(3, 8)],
  [frac(2, 3), frac(3, 6)],
  [frac(3, 4), frac(4, 8)],
  [frac(1, 2), frac(3, 8)],
];

/** Less than a half, more than a half and just a half, never a single piece. */
export const AGAINST_HALF = {
  less: [frac(2, 5), frac(3, 8), frac(2, 6), frac(3, 10), frac(4, 10), frac(2, 8)],
  more: [frac(3, 5), frac(5, 8), frac(4, 6), frac(7, 10), frac(6, 10), frac(2, 3), frac(3, 4)],
  same: [frac(2, 4), frac(3, 6), frac(4, 8), frac(5, 10)],
} as const;
type AgainstHalf = keyof typeof AGAINST_HALF;
const HALF = frac(1, 2);

function halfTask(
  random: Random,
  food: Food,
  side: AgainstHalf,
  covered: boolean,
  not?: Fraction,
): CompareTask {
  const other = pick(
    random,
    AGAINST_HALF[side].filter((f) => f.n !== not?.n || f.d !== not.d),
  );
  const [left, right] = random() < 0.5 ? [other, HALF] : [HALF, other];
  return { ...compareTask(food, left, right, covered, true), half: true };
}

/** Two different unit fractions, smaller denominators earlier in the round. */
function unitPair(random: Random, hard: boolean): [Fraction, Fraction] {
  const ds = hard ? [3, 4, 5, 6, 8, 10] : [2, 3, 4, 6, 8];
  const a = pick(random, ds);
  const b = pick(
    random,
    ds.filter((x) => x !== a),
  );
  return [frac(1, a), frac(1, b)];
}

function samePair(random: Random, same: boolean): [Fraction, Fraction] {
  const pair = pick(random, same ? SAME_PAIRS : NEAR_PAIRS);
  return random() < 0.5 ? [pair[0], pair[1]] : [pair[1], pair[0]];
}

/** The same pieces, more or fewer of them: ⅜ or ⅝. */
function samePieces(random: Random): [Fraction, Fraction] {
  const d = pick(random, [4, 5, 6, 8, 10]);
  const [a, b] = shuffle(
    random,
    Array.from({ length: d - 1 }, (_, index) => index + 1),
  );
  return [frac(a, d), frac(b, d)];
}
/** The same number of pieces, cut bigger or smaller: ¾ or ⅜. */
const SAME_COUNT: readonly (readonly [number, number, number])[] = [
  [3, 4, 8],
  [2, 3, 6],
  [2, 3, 5],
  [3, 4, 6],
  [2, 4, 8],
  [3, 5, 10],
  [5, 6, 8],
];
function sameCount(random: Random): [Fraction, Fraction] {
  const [n, a, b] = pick(random, SAME_COUNT);
  return random() < 0.5 ? [frac(n, a), frac(n, b)] : [frac(n, b), frac(n, a)];
}

const foods: Food[] = ['pie', 'bar'];

/** What each level asks: six shares, then the big cake. */
const MAKERS: Readonly<Record<number, (random: Random) => Task[]>> = {
  1: (r) => {
    const fair = shuffle(r, [true, false, r() < 0.5]);
    return [
      cutTask('pie', 2),
      fairTask(r, 'bar', 2, fair[0]),
      cutTask('bar', 2),
      fairTask(r, 'pie', 2, fair[1]),
      cutTask('ribbon', 2),
      fairTask(r, pick(r, foods), 2, fair[2]),
      cutTask('cake', 2),
    ];
  },
  2: (r) => [
    cutTask('pie', 4, true),
    cutTask('bar', 4, true),
    fairTask(r, pick(r, foods), 4, r() < 0.5),
    cutTask('pie', 4),
    cutTask('ribbon', 4),
    cutTask('bar', 4),
    cutTask('cake', 4),
  ],
  3: (r) => [
    cutTask('pie', 3),
    cutTask('bar', 3),
    fairTask(r, pick(r, foods), 3, r() < 0.5),
    cutTask('pie', 6),
    cutTask('ribbon', 3),
    cutTask('bar', 6),
    cutTask('cake', 6),
  ],
  4: (r) => {
    const shares = shuffle(r, UNITS);
    return [
      nameTask(r, 'pie', shares[0]),
      pickTask(r, 'bar', shares[1]),
      nameTask(r, 'bar', shares[2]),
      pickTask(r, 'pie', shares[3]),
      nameTask(r, pick(r, foods), shares[4]),
      pickTask(r, pick(r, foods), shares[0]),
      nameTask(r, 'cake', pick(r, [frac(1, 6), frac(1, 8)])),
    ];
  },
  5: (r) => {
    const shares = shuffle(r, NON_UNITS);
    return [
      nameTask(r, 'pie', shares[0]),
      pickTask(r, 'bar', shares[1]),
      nameTask(r, 'bar', shares[2]),
      pickTask(r, 'pie', shares[3]),
      nameTask(r, pick(r, foods), shares[4]),
      pickTask(r, pick(r, foods), shares[5]),
      nameTask(r, 'cake', pick(r, [frac(5, 6), frac(5, 8), frac(7, 8)])),
    ];
  },
  6: (r) => {
    const shares = shuffle(r, RIBBONS);
    return [
      cutTask('ribbon', pick(r, [3, 4, 6])),
      nameTask(r, 'ribbon', shares[0]),
      pickTask(r, 'ribbon', shares[1]),
      nameTask(r, 'ribbon', shares[2]),
      pickTask(r, 'ribbon', shares[3]),
      nameTask(r, 'ribbon', shares[4]),
      nameTask(r, 'cake', pick(r, [frac(3, 4), frac(2, 3), frac(5, 6)])),
    ];
  },
  7: (r) => [
    ...Array.from({ length: SHARES }, (_, index) => {
      const [left, right] = unitPair(r, index >= 3);
      return compareTask(pick(r, foods), left, right, index >= 3, false);
    }),
    compareTask('cake', frac(1, 6), frac(1, 8), false, false),
  ],
  8: (r) => {
    const same = shuffle(r, [true, true, true, false, false, false]);
    return [
      ...same.map((isSame) => {
        const [left, right] = samePair(r, isSame);
        return compareTask(pick(r, foods), left, right, false, true);
      }),
      compareTask('cake', frac(3, 4), frac(6, 8), false, true),
    ];
  },
  9: (r) => {
    const shares = [frac(1, 2), frac(1, 3), frac(1, 4)];
    return [
      ...Array.from({ length: SHARES }, (_, index) => {
        const share = shares[index % 3];
        return dealTask(r, share, basket(r, share, 4, index < 3 ? 12 : 24), [1, 2]);
      }),
      dealTask(r, frac(1, 4), 24, [1, 2]),
    ];
  },
  10: (r) => {
    const shares = shuffle(r, [
      frac(1, 3),
      frac(1, 4),
      frac(1, 5),
      frac(1, 6),
      frac(1, 10),
      frac(1, 4),
    ]);
    return [
      ...shares.map((share) =>
        dealTask(r, share, basket(r, share, 20, Math.min(60, share.d * 12)), [1, 2, 5]),
      ),
      dealTask(r, frac(1, 5), 60, [1, 2, 5, 10]),
    ];
  },
  11: (r) => {
    const shares = shuffle(r, [
      frac(3, 4),
      frac(2, 3),
      frac(3, 4),
      frac(2, 5),
      frac(2, 3),
      frac(3, 5),
    ]);
    return [
      dealTask(r, frac(3, 4), 12, [1, 2]),
      ...shares.slice(1).map((share) => dealTask(r, share, basket(r, share, 8, 24), [1, 2, 5])),
      dealTask(r, frac(3, 4), 24, [1, 2, 5]),
    ];
  },
  12: (r) => {
    const [left, right] = unitPair(r, true);
    const [sameLeft, sameRight] = samePair(r, r() < 0.5);
    const setShare = pick(r, [frac(2, 3), frac(3, 4), frac(3, 5)]);
    return [
      cutTask(pick(r, foods), pick(r, [3, 4, 6])),
      nameTask(r, pick(r, foods), pick(r, NON_UNITS)),
      compareTask(pick(r, foods), left, right, true, false),
      dealTask(r, pick(r, [frac(1, 5), frac(1, 6), frac(1, 4)]), 60, [1, 2, 5, 10]),
      pickTask(r, 'ribbon', pick(r, RIBBONS)),
      compareTask(pick(r, foods), sameLeft, sameRight, false, true),
      dealTask(r, setShare, basket(r, setShare, 12, 30), [1, 2, 5]),
    ];
  },
  13: (r) => {
    const [first, second] = shuffle(r, [frac(1, 8), frac(3, 8), frac(5, 8), frac(7, 8)]);
    return [
      eighthsTask('pie', 8, 4),
      nameTask(r, 'bar', first),
      eighthsTask('pie', 8, 2),
      fairTask(r, 'pie', 8, r() < 0.5),
      eighthsTask('pie', 4, 1),
      pickTask(r, 'pie', second),
      eighthsTask('cake', 8, 1),
    ];
  },
  14: (r) => {
    const task = (pair: [Fraction, Fraction], food: Food, covered = false) =>
      compareTask(food, pair[0], pair[1], covered, false);
    return [
      task(samePieces(r), 'pie'),
      task(samePieces(r), 'bar'),
      task(sameCount(r), 'pie'),
      task(samePieces(r), pick(r, foods), true),
      task(sameCount(r), pick(r, foods), true),
      task(samePieces(r), pick(r, foods), true),
      task(r() < 0.5 ? [frac(3, 4), frac(3, 8)] : [frac(3, 8), frac(3, 4)], 'cake'),
    ];
  },
  15: (r) => {
    const [first, second] = shuffle(r, [3, 4, 6, 8]);
    return [
      nameTask(r, 'pie', frac(first, first)),
      restTask(r, 'pie'),
      restTask(r, 'bar'),
      nameTask(r, 'bar', frac(second, second)),
      restTask(r, pick(r, foods), true),
      restTask(r, pick(r, foods), true),
      restTask(r, 'cake'),
    ];
  },
  16: (r) => [
    joinTask(r, 'pie'),
    joinTask(r, 'bar'),
    joinTask(r, 'pie', false, true),
    joinTask(r, pick(r, foods), true),
    joinTask(r, pick(r, foods), true, true),
    joinTask(r, pick(r, foods), true),
    joinTask(r, 'cake'),
  ],
  17: (r) => [
    measureTask(r, 'litre', pick(r, [frac(1, 2), frac(1, 4)])),
    measureTask(r, 'hour', pick(r, [frac(1, 2), frac(1, 4), frac(1, 3)])),
    measureTask(r, 'metre', pick(r, [frac(1, 4), frac(1, 5), frac(1, 10)])),
    measureTask(r, 'litre', pick(r, [frac(3, 4), frac(2, 5), frac(3, 10)])),
    measureTask(r, 'hour', pick(r, [frac(3, 4), frac(2, 3)])),
    measureTask(r, 'metre', pick(r, [frac(3, 4), frac(3, 5), frac(7, 10)])),
    pick(r, [
      () => measureTask(r, 'litre', frac(1, 8)),
      () => measureTask(r, 'litre', frac(4, 5)),
      () => measureTask(r, 'hour', frac(5, 6)),
      () => measureTask(r, 'metre', frac(9, 10)),
    ])(),
  ],
  18: (r) => {
    // Seen first, then under a cloth; each kind once in both halves.
    const sides = [shuffle(r, ['less', 'more', 'same']), shuffle(r, ['less', 'more', 'same'])];
    return [
      ...sides.flatMap((three, half) =>
        three.map((side) => halfTask(r, pick(r, foods), side as AgainstHalf, half === 1)),
      ),
      halfTask(r, 'cake', pick(r, ['less', 'more']), false),
    ];
  },
  19: (r) => [
    takeTask(r, 'pie'),
    takeTask(r, 'bar'),
    takeTask(r, pick(r, foods)),
    takeTask(r, pick(r, foods), true),
    takeTask(r, pick(r, foods), true),
    takeTask(r, pick(r, foods), true),
    takeTask(r, 'cake'),
  ],
  20: (r) => {
    const units = shuffle(r, [frac(1, 3), frac(1, 4), frac(1, 5), frac(1, 6)]);
    const several = shuffle(r, [frac(2, 3), frac(3, 4), frac(2, 5), frac(3, 5)]);
    return [
      wholeTask(r, frac(1, 2), randomInt(r, 3, 9)),
      wholeTask(r, units[0], randomInt(r, 3, 5)),
      wholeTask(r, units[1], pick(r, [4, 5, 6, 10])),
      ...several.slice(0, 3).map((share) => wholeTask(r, share, pick(r, [2, 3, 4, 5]))),
      wholeTask(r, several[3], pick(r, [6, 10])),
    ];
  },
};

/** Six shares and the big cake for a level. */
export function createRound(stage: PicnicStage, random: Random = Math.random): Task[] {
  return MAKERS[stage.stage](random);
}

// ---- Second helpings: a missed share comes back ------------------------------------------------

const otherFood = (food: Food, random: Random): Food =>
  food === 'pie' ? 'bar' : food === 'bar' ? 'pie' : pick(random, foods);

/**
 * A share like `task` with fresh numbers or a fresh look, for a child who slipped on it: the same
 * number of friends to cut for, the same fraction to name, pick or deal, the same kind of
 * comparison. Never word for word, so remembering the last tap does not help.
 */
export function echo(task: Task, random: Random = Math.random): Task {
  switch (task.kind) {
    case 'cut': {
      if (!task.ticks)
        return cutTask(otherFood(task.food, random), task.parts, !!task.preset.length);
      // Eighths stay on a pie, but start from other cuts.
      const given = task.preset.length;
      return eighthsTask('pie', task.parts, task.parts === 8 ? (given === 4 ? 2 : 4) : 2);
    }
    case 'fair':
      return fairTask(random, otherFood(task.food, random), task.sizes.length, random() < 0.5);
    case 'name':
      return nameTask(random, otherFood(task.food, random), task.share);
    case 'pick':
      return pickTask(random, task.plates[0].food, task.share);
    case 'compare': {
      if (task.half) {
        const other = task.left.n === 1 && task.left.d === 2 ? task.right : task.left;
        const order = compareFractions(other, HALF);
        const side = order > 0 ? 'more' : order < 0 ? 'less' : 'same';
        return halfTask(random, otherFood(task.food, random), side, task.covered, other);
      }
      const units = task.left.n === 1 && task.right.n === 1;
      const food = otherFood(task.food, random);
      if (units) {
        const hard = [task.left.d, task.right.d].some((d) => d === 5 || d === 10);
        let pair = unitPair(random, hard);
        // A different pair, so it is not the same tap again.
        for (let tries = 0; tries < 6 && sameUnitPair(pair, task); tries++)
          pair = unitPair(random, hard);
        return compareTask(food, pair[0], pair[1], task.covered, task.same);
      }
      const again = (next: (random: Random) => [Fraction, Fraction]) => {
        let pair = next(random);
        for (let tries = 0; tries < 8 && equivalentPair(pair, task); tries++) pair = next(random);
        return compareTask(food, pair[0], pair[1], task.covered, task.same);
      };
      if (!task.same) return again(task.left.d === task.right.d ? samePieces : sameCount);
      const [left, right] = samePair(random, bigger(task) === 'same');
      return compareTask(food, left, right, task.covered, task.same);
    }
    case 'deal': {
      const step = task.share.d;
      if (task.whole) {
        const each = onePlate(task);
        const next = pick(
          random,
          [each - 1, each + 1].filter((n) => n > 1 && n * step <= 60),
        );
        return wholeTask(random, task.share, next);
      }
      // Up to 60 berries, which is all the basket and the plates can hold.
      const options = [-2, -1, 1, 2]
        .map((k) => task.total + k * step)
        .filter((total) => total >= step * 2 && total <= 60);
      return dealTask(
        random,
        task.share,
        options.length ? pick(random, options) : task.total,
        task.handfuls,
      );
    }
    case 'parts': {
      const { op, food, covered, first, share } = task;
      const whole = share.n === share.d;
      for (let tries = 0; ; tries++) {
        const next =
          op === 'rest'
            ? restTask(random, otherFood(food, random), covered)
            : op === 'take'
              ? takeTask(random, otherFood(food, random), covered)
              : joinTask(random, otherFood(food, random), covered, whole);
        if (tries > 8 || next.first.d !== first.d || next.first.n !== first.n) return next;
      }
    }
    case 'measure':
      return echoMeasure(random, task);
  }
}

const equivalentPair = (pair: [Fraction, Fraction], task: CompareTask) =>
  pair.every((f) => [task.left, task.right].some((g) => f.n === g.n && f.d === g.d));

const sameUnitPair = (pair: [Fraction, Fraction], task: CompareTask) =>
  new Set([pair[0].d, pair[1].d, task.left.d, task.right.d]).size === 2;

/**
 * After a slip on share `index`, a share like it comes back two shares later (or the next one,
 * near the end), in place of what was planned there. The big cake and shares that are already a
 * second helping stay. Returns the new round and where the second helping went, if anywhere.
 */
export function revisit(
  tasks: readonly Task[],
  index: number,
  echoes: readonly number[],
  random: Random = Math.random,
): { tasks: Task[]; at: number | null } {
  const last = SHARES - 1;
  const at = [index + 2, index + 1].find(
    (spot) => spot > index && spot <= last && !echoes.includes(spot),
  );
  if (at === undefined || index >= SHARES) return { tasks: [...tasks], at: null };
  const next = [...tasks];
  next[at] = echo(tasks[index], random);
  return { tasks: next, at };
}

/** The right answer of a comparison: which side gets more, or "same". */
export function bigger(task: Pick<CompareTask, 'left' | 'right'>): 'left' | 'right' | 'same' {
  const order = compareFractions(task.left, task.right);
  return order > 0 ? 'left' : order < 0 ? 'right' : 'same';
}

/** The fraction a task is about, for the scene and the spoken status. */
export function taskShare(task: Task): Fraction | null {
  switch (task.kind) {
    case 'cut':
      return frac(1, task.parts);
    case 'fair':
      return frac(1, task.sizes.length);
    case 'compare':
      return null;
    default:
      return task.share;
  }
}

/** How many friends sit at the blanket for a task. */
export function taskFriends(task: Task): number {
  switch (task.kind) {
    case 'cut':
      return task.parts;
    case 'fair':
      return task.sizes.length;
    case 'compare':
      return 2;
    case 'measure':
      // One at each side, so nobody sits behind the glass.
      return 2;
    case 'deal':
      return task.share.d;
    default:
      return Math.min(task.share.d, 8);
  }
}

// ---- Ants (the timer), points and stars -------------------------------------------------------

/** Seconds before the ant line reaches the blanket, for one share. */
export const PICNIC_PACES = [
  { id: 'off', label: 'paceOff', base: 0 },
  { id: 'relaxed', label: 'paceRelaxed', base: 50 },
  { id: 'normal', label: 'paceNormal', base: 32 },
  { id: 'fast', label: 'paceFast', base: 20 },
] as const;

export type PicnicPace = (typeof PICNIC_PACES)[number]['id'];

/** Cutting and dealing take longer than tapping an answer; the big cake gets a little more. */
export function antSeconds(pace: PicnicPace, task: Task, cake = false): number {
  const base = PICNIC_PACES.find((item) => item.id === pace)?.base ?? 0;
  if (!base) return 0;
  const work =
    task.kind === 'cut'
      ? 1.2
      : task.kind === 'deal'
        ? task.whole
          ? 1.1
          : 1.1 + Math.min(0.6, task.total / task.share.d / 25)
        : task.kind === 'fair'
          ? 0.6
          : task.kind === 'measure'
            ? 1
            : 0.8;
  return Math.round(base * work * (cake ? 1.25 : 1));
}

export function parsePicnicPace(value: unknown): PicnicPace {
  return PICNIC_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}

export interface Share {
  readonly firstTry: boolean;
  /** Shared before the ants arrived. */
  readonly crumb: boolean;
  readonly golden: boolean;
  readonly cake: boolean;
}

export const POINTS = { share: 10, firstTry: 10, crumb: 15 } as const;

/** Points for a share: the big cake and the golden spoon double it; the crumb bonus is extra. */
export function sharePoints(share: Share): number {
  const base =
    (POINTS.share + (share.firstTry ? POINTS.firstTry : 0)) *
    (share.cake ? 2 : 1) *
    (share.golden ? 2 : 1);
  return base + (share.crumb ? POINTS.crumb : 0);
}

/** Three stars when every share but one was right first time, two for four of seven. */
export function roundStars(firstTries: number): 1 | 2 | 3 {
  return firstTries >= ROUND_LENGTH - 1 ? 3 : firstTries >= 4 ? 2 : 1;
}
