import { pick, randomInt, shuffle, type Random } from '../../core/random';
import type { PairShape, Recipe } from './fair-stages';
import type { FillTask, Side, Word } from './fair-tasks';
import { ballsOf, bagSize, EMPTY_BAG, KINDS, kindsIn, type Bag, type Kind } from './fair-things';

/*
 * Turns that turn a known one round: from the balls back to the bag, two balls at once, how many
 * balls to be certain, a bag of another size, a wheel with wide and narrow fields, and a die asked
 * about several numbers. `fair-tasks.ts` plays them like all the others.
 */

/** Balls that came out of one of two bags, each put back before the next: from which bag? */
export interface WhichTask {
  readonly kind: 'which';
  readonly bags: readonly [Bag, Bag];
  readonly drawn: readonly Kind[];
}
/** Two balls at once: how likely is the wish? `null` is any ball: "at least one is red". */
export interface PairTask {
  readonly kind: 'pair';
  readonly bag: Bag;
  readonly pair: readonly [Kind, Kind | null];
  readonly words: readonly Word[];
}
/** How many balls to take out, none going back, to be certain? `want` is null for two alike. */
export interface SureTask {
  readonly kind: 'sure';
  readonly bag: Bag;
  readonly want: Kind | null;
  readonly need: 1 | 2;
  readonly options: readonly number[];
}
/** A wheel whose fields are `widths` twelfths wide: which of two colours is more likely? */
export interface SpinTask {
  readonly kind: 'spin';
  readonly fields: readonly Kind[];
  readonly widths: readonly number[];
  readonly left: Kind;
  readonly right: Kind;
}
/** Numbers of a die that belong together. */
export type FaceSet =
  | { readonly is: 'even' | 'odd' }
  | { readonly is: 'over' | 'under' | 'one'; readonly n: number };
export interface FacesTask {
  readonly kind: 'faces';
  readonly left: FaceSet;
  readonly right: FaceSet;
}

/** Every wheel with wide and narrow fields is cut into this many steps, one peg each. */
export const WHEEL_STEPS = 12;

const bagWith = (...entries: readonly (readonly [Kind, number])[]): Bag => {
  const bag = { ...EMPTY_BAG };
  for (const [kind, count] of entries) bag[kind] += count;
  return bag;
};
type Shaped<K extends Recipe['kind']> = Extract<Recipe, { kind: K }>;

// ---- Which bag was it? ------------------------------------------------------------------------------

/** Whether these balls can have come out of this bag, each put back before the next. */
export const canGive = (bag: Bag, drawn: readonly Kind[]): boolean =>
  drawn.every((kind) => bag[kind] > 0);

export function whichBag({ bags, drawn }: WhichTask): Side {
  const [left, right] = bags.map((bag) => canGive(bag, drawn));
  return left && right ? 'same' : left ? 'left' : 'right';
}

export function makeWhich({ shape }: Shaped<'which'>, random: Random): WhichTask {
  const [a, b, c, d] = shuffle(random, KINDS);
  const some = (min: number, max: number) => randomInt(random, min, max);
  const of = (good: Bag, other: Bag, drawn: readonly Kind[]): WhichTask => ({
    kind: 'which',
    bags: random() < 0.5 ? [good, other] : [other, good],
    drawn: shuffle(random, drawn),
  });
  switch (shape) {
    // One colour came out that only one of the bags holds.
    case 'plain':
      return of(
        bagWith([a, some(1, 3)], [b, some(1, 3)], [c, some(1, 2)]),
        bagWith([a, some(1, 3)], [b, some(2, 4)], ...(random() < 0.5 ? [[d, 1] as const] : [])),
        [a, b, c],
      );
    // The bag that looks like the drawn balls lacks one of them.
    case 'trap':
      return of(
        bagWith([a, 1], [b, 1], [c, 1], [d, some(3, 5)]),
        bagWith([a, some(4, 5)], [b, some(1, 3)], [d, some(1, 2)]),
        [a, a, b, c],
      );
    // It looks more like one of them, but both can have given it.
    case 'both':
      return of(
        bagWith([a, some(3, 5)], [b, some(1, 2)], [c, some(0, 1)]),
        bagWith([a, 1], [b, some(3, 5)], [d, some(0, 2)]),
        [a, a, b, ...(random() < 0.5 ? [a] : [b])],
      );
  }
}

// ---- Two balls at once ------------------------------------------------------------------------------

export const fitsPair = ([a, b]: PairTask['pair'], x: Kind, y: Kind): boolean =>
  b === null ? x === a || y === a : (x === a && y === b) || (x === b && y === a);

/** Tries every two balls of the bag. */
export function pairWord({ bag, pair }: Pick<PairTask, 'bag' | 'pair'>): Word {
  const balls = ballsOf(bag);
  let good = 0;
  let all = 0;
  balls.forEach((x, n) => {
    for (const y of balls.slice(n + 1)) {
      all++;
      if (fitsPair(pair, x, y)) good++;
    }
  });
  return good === 0 ? 'impossible' : good === all ? 'certain' : 'possible';
}

export function makePair({ shape }: { readonly shape: PairShape }, random: Random): PairTask {
  const [a, b, c] = shuffle(random, KINDS);
  const some = (min: number, max: number) => randomInt(random, min, max);
  const task = (bag: Bag, pair: PairTask['pair']): PairTask => ({
    kind: 'pair',
    bag,
    pair,
    words: ['impossible', 'possible', 'certain'],
  });
  switch (shape) {
    case 'twoSure':
      return task(bagWith([a, some(3, 6)]), [a, a]);
    case 'twoSome':
      return task(bagWith([a, some(2, 4)], [b, some(1, 3)]), [a, a]);
    // The colour is there, but only once.
    case 'twoNever':
      return task(bagWith([a, 1], [b, some(2, 4)], [c, some(0, 2)]), [a, a]);
    // Only these two balls are left.
    case 'mixSure':
      return task(bagWith([a, 1], [b, 1]), [a, b]);
    case 'mixSome':
      return task(bagWith([a, some(1, 4)], [b, some(2, 4)]), [a, b]);
    case 'mixNever':
      return task(bagWith([a, some(3, 4)], [c, some(1, 3)]), [a, b]);
    // The one other ball cannot be drawn twice.
    case 'oneSure':
      return task(bagWith([a, some(3, 6)], [b, 1]), [a, null]);
    case 'oneSome':
      return task(bagWith([a, some(2, 3)], [b, some(3, 4)]), [a, null]);
  }
}

// ---- How many to be certain? ------------------------------------------------------------------------

/** The unluckiest order: everything that does not help comes first. Its length is the answer. */
export function worstLuck({ bag, want, need }: Omit<SureTask, 'kind' | 'options'>): Kind[] {
  if (want === null) {
    const kinds = kindsIn(bag);
    return [...kinds, kinds.find((kind) => bag[kind] > 1) ?? kinds[0]];
  }
  return [
    ...ballsOf(bag).filter((kind) => kind !== want),
    ...Array.from({ length: need }, () => want),
  ];
}

export function makeSure({ colors, need }: Shaped<'sure'>, random: Random): SureTask {
  const kinds = shuffle(random, KINDS).slice(0, colors);
  const some = (min: number, max: number) => randomInt(random, min, max);
  const twins = need === 'twins';
  const counts = kinds.map((_, n) =>
    twins ? some(2, 4) : n === 0 ? some(2, 4) : colors === 3 ? some(1, 2) : some(1, 4),
  );
  const bag = bagWith(...kinds.map((kind, n) => [kind, counts[n]] as const));
  const want = twins ? null : kinds[0];
  const task = { bag, want, need: twins ? 2 : need } as const;
  const right = worstLuck(task).length;
  const all = bagSize(bag);
  // The last ball of the bad luck forgotten, or the wrong balls counted; never more than there are.
  const slips = shuffle(random, [all, counts[0], right + 1, right + 2, right - 2]).filter(
    (n) => n > 0 && n <= all && n !== right && n !== right - 1,
  );
  const wrong = [...new Set([...(right > 1 ? [right - 1] : []), ...slips])].slice(0, 3);
  return { kind: 'sure', ...task, options: [right, ...wrong].sort((x, y) => x - y) };
}

// ---- A bag of another size --------------------------------------------------------------------------

/** Wished for and others in the bag beside, and how many balls the child's bag gets. */
const TWINS: Readonly<Record<Shaped<'twin'>['shape'], readonly (readonly number[])[]>> = {
  // Everything twice or three times.
  grow: [
    [1, 2, 6],
    [2, 1, 6],
    [1, 3, 8],
    [3, 1, 8],
    [1, 2, 9],
    [2, 1, 9],
    [2, 3, 10],
    [3, 2, 10],
  ],
  // The smallest bag that is just as good.
  shrink: [
    [4, 2, 3],
    [2, 4, 3],
    [6, 2, 4],
    [2, 6, 4],
    [6, 3, 3],
    [3, 6, 3],
    [6, 4, 5],
    [4, 6, 5],
  ],
  // Half as much again: first smaller, then bigger.
  stretch: [
    [2, 4, 9],
    [4, 2, 9],
    [2, 6, 12],
    [6, 2, 12],
  ],
};

export function makeTwin({ shape }: Shaped<'twin'>, random: Random): FillTask {
  const [a, b] = shuffle(random, KINDS);
  const [good, others, size] = pick(random, TWINS[shape]);
  const kinds = KINDS.filter((kind) => kind === a || kind === b);
  // A ball or a few lie in it already, and not in the shares that are wanted.
  const lying = randomInt(random, 1, Math.min(3, size - 1));
  const starts = Array.from({ length: lying + 1 }, (_, n) =>
    bagWith([a, n], [b, lying - n]),
  ).filter((bag) => bag[a] * (good + others) !== good * lying);
  return {
    kind: 'fill',
    order: { is: 'like', a, model: bagWith([a, good], [b, others]) },
    size,
    kinds,
    start: pick(random, starts),
  };
}

// ---- Wide and narrow fields -------------------------------------------------------------------------

/** Twelfths of the wheel for the colour with more room, the one with less, and the others. */
const SPINS: Readonly<
  Record<Shaped<'spin'>['shape'], readonly (readonly (readonly number[])[])[]>
> = {
  // One field each, or the same number: only the width counts.
  plain: [
    [[6], [2], [4]],
    [[5], [3], [4]],
    [[4], [2], [6]],
    [[4, 1], [2, 1], [4]],
    [[3, 2], [1, 2], [4]],
  ],
  // More fields, but less room.
  trap: [
    [[5], [1, 1, 1], [2, 2]],
    [[4], [1, 1, 1], [3, 2]],
    [[6], [1, 2, 1], [1, 1]],
    [[3, 3], [1, 1, 1], [3]],
    [[5], [2, 2], [3]],
    [[4], [1, 2], [5]],
    [[5], [2, 1], [4]],
  ],
  same: [
    [[4], [2, 2], [4]],
    [[3], [1, 1, 1], [3, 3]],
    [[4], [1, 1, 2], [2, 2]],
    [[3], [2, 1], [6]],
    [[5], [2, 3], [2]],
  ],
};

/** How many twelfths of the wheel a colour has. */
export const roomOf = ({ fields, widths }: Pick<SpinTask, 'fields' | 'widths'>, kind: Kind) =>
  fields.reduce((sum, field, n) => sum + (field === kind ? widths[n] : 0), 0);

export function makeSpin({ shape }: Shaped<'spin'>, random: Random): SpinTask {
  const [a, b, c] = shuffle(random, KINDS);
  const cut = pick(random, SPINS[shape]);
  const slices = cut.flatMap((widths, n) => widths.map((width) => ({ kind: [a, b, c][n], width })));
  // Two fields of a colour side by side would look like one wide field.
  const apart = (list: typeof slices) =>
    list.every(({ kind }, n) => kind !== list[(n + 1) % list.length].kind);
  let round = shuffle(random, slices);
  while (!apart(round)) round = shuffle(random, slices);
  const [left, right] = random() < 0.5 ? [a, b] : [b, a];
  return {
    kind: 'spin',
    fields: round.map(({ kind }) => kind),
    widths: round.map(({ width }) => width),
    left,
    right,
  };
}

// ---- Groups of a die's numbers ----------------------------------------------------------------------

const SIDES = [1, 2, 3, 4, 5, 6] as const;
export const isFace = (set: FaceSet, value: number): boolean => {
  switch (set.is) {
    case 'even':
      return value % 2 === 0;
    case 'odd':
      return value % 2 === 1;
    case 'over':
      return value > set.n;
    case 'under':
      return value < set.n;
    case 'one':
      return value === set.n;
  }
};
/** The sides of the die that count. */
export const facesOf = (set: FaceSet): readonly number[] =>
  SIDES.filter((value) => isFace(set, value));

/** The same in every language, for the bubble and the bars. */
export function faceSign(set: FaceSet): string {
  switch (set.is) {
    case 'even':
      return '2, 4 …';
    case 'odd':
      return '1, 3 …';
    case 'over':
      return `> ${set.n}`;
    case 'under':
      return `< ${set.n}`;
    case 'one':
      return `${set.n}`;
  }
}

const FACE_SETS: readonly FaceSet[] = [
  { is: 'even' },
  { is: 'odd' },
  ...[2, 3, 4].map((n) => ({ is: 'over', n }) as const),
  ...[3, 4, 5].map((n) => ({ is: 'under', n }) as const),
  ...SIDES.map((n) => ({ is: 'one', n }) as const),
];

export function makeFaces({ shape }: Shaped<'faces'>, random: Random): FacesTask {
  const pairs = FACE_SETS.flatMap((left) =>
    FACE_SETS.filter((right) => right.is !== left.is).map((right) => ({
      left,
      right,
      gap: Math.abs(facesOf(left).length - facesOf(right).length),
    })),
  ).filter(({ gap }) => (shape === 'same' ? gap === 0 : shape === 'near' ? gap === 1 : gap > 1));
  const { left, right } = pick(random, pairs);
  return { kind: 'faces', left, right };
}
