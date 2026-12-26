import { pick, randomInt, shuffle, type Random } from '../../core/random';
import { GONDOLA_ORDER, type GondolaTrick } from './gondola-levels';

/**
 * The Mountain Gondola: every cabin holds exactly ten. A sum is solved by filling the cabin to
 * ten first (bridging through ten), going back down to ten first, taking from a full ten, or
 * sending a full express cabin and letting a bunny hop off (compensation).
 *
 * Everything here is pure: levels, the item generator (every item crosses a ten), the split
 * check, answer feedback, scoring and stars. The page and the scenes only draw what it says.
 */

/** Up the mountain adds; down the mountain takes away. */
export type GondolaKind = 'add' | 'sub';
/** How concrete the cabins look: bunnies, full tens as "10" cabins, or numbers only. */
export type Representation = 'bunnies' | 'tens' | 'numbers';
export interface GondolaItem {
  readonly kind: GondolaKind;
  readonly a: number;
  readonly b: number;
}

/** What a level plays with; its card (group, trick and example) is in `gondola-levels.ts`. */
interface StageRules {
  readonly representation: Representation;
  /** Turns in a round, the big summit cabin included. */
  readonly turns: number;
  /** Four answer buttons (true) or the number pad. */
  readonly choices: boolean;
  /** The child may swap which group sits in the cabin (either order). */
  readonly swap?: boolean;
  /** Taking everything from a full ten is accepted (13 − 9 = 1 + 3). */
  readonly takeTen?: boolean;
  /** Gusti offers the express: a full cabin, then bunnies hop off or back on. */
  readonly express?: boolean;
  /** Three stars are needed to master the level. */
  readonly strict?: boolean;
  /**
   * Head sums: a turn opens on the answer, with the cabins only as help ("Use the cabins").
   * The mountain master checks that the trick works without splitting first.
   */
  readonly head?: boolean;
  /** A tour: every cabin starts with the bunnies the last one ended with. */
  readonly tour?: boolean;
  /** The first number and the result are known; the child finds out how many got on or off. */
  readonly missing?: boolean;
  /** Every item the level may ask, before shuffling. */
  readonly pool: () => GondolaItem[];
  /** The harder items the big summit cabin picks from. */
  readonly bigPool: () => GondolaItem[];
}

export type GondolaStage = StageRules & (typeof GONDOLA_ORDER)[number];

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => from + index);
const add = (a: number, b: number): GondolaItem => ({ kind: 'add', a, b });
const sub = (a: number, b: number): GondolaItem => ({ kind: 'sub', a, b });

/** The most bunnies the cable has room for: twelve full cabins and some over. */
const MOST = 125;

/** a + b where the ones of b fill the cabin past ten, leaving at least one bunny over. */
export function crossesUp(a: number, b: number, most = 99) {
  const ones = a % 10;
  return ones >= 1 && b % 10 >= 1 && ones + (b % 10) >= 11 && a + b <= most;
}
/** a − b where the ones of b are more than the loose ones of a, and a full ten is there to open. */
export function crossesDown(a: number, b: number) {
  const ones = a % 10;
  return ones >= 1 && b % 10 > ones && Math.floor(a / 10) > Math.floor(b / 10) && a - b >= 1;
}
export function crosses(item: GondolaItem) {
  return item.kind === 'add' ? crossesUp(item.a, item.b, MOST) : crossesDown(item.a, item.b);
}

const singleAdds = () =>
  range(2, 9).flatMap((a) =>
    range(2, 9)
      .filter((b) => a + b >= 11)
      .map((b) => add(a, b)),
  );
const teenSubs = (subtrahends: readonly number[]) =>
  range(11, 18).flatMap((a) => subtrahends.filter((b) => crossesDown(a, b)).map((b) => sub(a, b)));
const bigUps = () =>
  range(12, 89).flatMap((a) =>
    range(2, 9)
      .filter((b) => crossesUp(a, b))
      .map((b) => add(a, b)),
  );
const bigDowns = () =>
  range(21, 98).flatMap((a) =>
    range(2, 9)
      .filter((b) => crossesDown(a, b))
      .map((b) => sub(a, b)),
  );
const bigBigs = (min = 12) =>
  range(min, 79).flatMap((a) =>
    range(12, 69)
      .filter((b) => crossesUp(a, b))
      .map((b) => add(a, b)),
  );
const nines = (ones: readonly number[]) =>
  range(12, 89).flatMap((a) => ones.filter((b) => crossesUp(a, b)).map((b) => add(a, b)));
const expressBigs = () => [
  ...range(12, 79).flatMap((a) => [19, 29].filter((b) => crossesUp(a, b)).map((b) => add(a, b))),
  ...range(21, 98).flatMap((a) => [9, 19].filter((b) => crossesDown(a, b)).map((b) => sub(a, b))),
];

/** Two-digit take away two-digit across a ten: the tens ride down whole. */
const bigTakes = () =>
  range(31, 98).flatMap((a) =>
    range(12, 69)
      .filter((b) => crossesDown(a, b))
      .map((b) => sub(a, b)),
  );
/** Sums that go past a hundred; half of them with only one digit to add. */
const overHundreds = () => [
  ...range(92, 99).flatMap((a) =>
    range(2, 9)
      .filter((b) => a + b > 100 && crossesUp(a, b, MOST))
      .map((b) => add(a, b)),
  ),
  ...range(56, 89).flatMap((a) =>
    range(12, 45)
      .filter((b) => a + b > 100 && crossesUp(a, b, 119))
      .map((b) => add(a, b)),
  ),
];
/** From just over a hundred back below it. */
const underHundreds = () =>
  range(101, 108).flatMap((a) => [
    ...range(2, 9)
      .filter((b) => crossesDown(a, b))
      .map((b) => sub(a, b)),
    ...range(12, 48)
      .filter((b) => crossesDown(a, b))
      .map((b) => sub(a, b)),
  ]);
/** Whatever can follow on a big tour, up or down. */
const tourSums = () =>
  range(12, 89).flatMap((a) =>
    [...range(4, 9), ...range(14, 39)].flatMap((b) => [
      ...(crossesUp(a, b) ? [add(a, b)] : []),
      ...(crossesDown(a, b) && a - b >= 12 ? [sub(a, b)] : []),
    ]),
  );

const RULES: Readonly<Record<number, StageRules>> = {
  1: {
    representation: 'bunnies',
    turns: 8,
    choices: true,
    pool: () => range(2, 9).map((b) => add(9, b)),
    bigPool: () => range(4, 9).map((b) => add(8, b)),
  },
  2: {
    representation: 'bunnies',
    turns: 8,
    choices: true,
    pool: () => range(3, 9).map((b) => add(8, b)),
    bigPool: () => range(5, 9).map((b) => add(7, b)),
  },
  3: {
    representation: 'bunnies',
    turns: 10,
    choices: true,
    pool: () => [...range(5, 9).map((b) => add(7, b)), ...range(5, 9).map((b) => add(6, b))],
    bigPool: () => range(6, 9).map((b) => add(5, b)),
  },
  4: {
    representation: 'bunnies',
    turns: 10,
    choices: true,
    swap: true,
    pool: singleAdds,
    bigPool: () => singleAdds().filter((item) => item.a < item.b && item.a <= 5),
  },
  5: {
    representation: 'bunnies',
    turns: 10,
    choices: true,
    pool: () => teenSubs(range(2, 8)),
    bigPool: () => teenSubs([7, 8]).filter((item) => item.a % 10 >= 4),
  },
  6: {
    representation: 'bunnies',
    turns: 10,
    choices: true,
    takeTen: true,
    pool: () => teenSubs([7, 8, 9]),
    bigPool: () => teenSubs([9]),
  },
  7: {
    representation: 'tens',
    turns: 8,
    choices: false,
    pool: bigUps,
    bigPool: () => bigUps().filter((item) => item.a >= 60 && item.b >= 7),
  },
  8: {
    representation: 'tens',
    turns: 8,
    choices: false,
    takeTen: true,
    pool: bigDowns,
    bigPool: () => bigDowns().filter((item) => item.a >= 60 && item.b >= 7),
  },
  9: {
    representation: 'tens',
    turns: 8,
    choices: false,
    pool: () => bigBigs(),
    bigPool: () => bigBigs(40),
  },
  10: {
    representation: 'numbers',
    turns: 8,
    choices: false,
    express: true,
    pool: () => nines([9, 8]),
    bigPool: () => nines([19]),
  },
  11: {
    representation: 'numbers',
    turns: 8,
    choices: false,
    express: true,
    takeTen: true,
    pool: expressBigs,
    bigPool: () => expressBigs().filter((item) => item.b === 29 || item.b === 19),
  },
  12: {
    representation: 'numbers',
    turns: 8,
    choices: false,
    swap: true,
    takeTen: true,
    express: true,
    strict: true,
    head: true,
    pool: () => [
      ...singleAdds(),
      ...teenSubs(range(2, 9)),
      ...bigUps(),
      ...bigDowns(),
      ...bigBigs(),
      ...expressBigs(),
    ],
    bigPool: () => bigBigs(40),
  },
  13: {
    representation: 'numbers',
    turns: 8,
    choices: true,
    swap: true,
    head: true,
    pool: singleAdds,
    bigPool: () => singleAdds().filter((item) => item.a + item.b >= 15),
  },
  14: {
    representation: 'bunnies',
    turns: 10,
    choices: true,
    takeTen: true,
    pool: () => [...singleAdds(), ...teenSubs(range(2, 9))],
    bigPool: () => [...singleAdds(), ...teenSubs([6, 7, 8])].filter((item) => item.a % 10 >= 5),
  },
  15: {
    representation: 'bunnies',
    turns: 8,
    choices: true,
    takeTen: true,
    tour: true,
    pool: () => [...singleAdds(), ...teenSubs(range(2, 9))],
    bigPool: () => [...singleAdds(), ...teenSubs(range(2, 9))],
  },
  16: {
    representation: 'tens',
    turns: 8,
    choices: false,
    takeTen: true,
    pool: bigTakes,
    bigPool: () => bigTakes().filter((item) => item.a >= 70 && item.b % 10 >= 7),
  },
  17: {
    representation: 'tens',
    turns: 8,
    choices: false,
    pool: overHundreds,
    bigPool: () => overHundreds().filter((item) => item.b >= 25 && item.a + item.b >= 111),
  },
  18: {
    representation: 'tens',
    turns: 8,
    choices: false,
    takeTen: true,
    pool: underHundreds,
    bigPool: () => underHundreds().filter((item) => item.b >= 25),
  },
  19: {
    representation: 'numbers',
    turns: 8,
    choices: false,
    missing: true,
    pool: () => [...bigUps(), ...bigDowns()].filter((item) => item.b >= 3),
    bigPool: () => [...bigUps(), ...bigDowns()].filter((item) => item.a >= 60 && item.b >= 7),
  },
  20: {
    representation: 'numbers',
    turns: 8,
    choices: false,
    takeTen: true,
    express: true,
    tour: true,
    pool: tourSums,
    bigPool: tourSums,
  },
};

/** The levels in the order they are played. */
export const gondolaStages: readonly GondolaStage[] = GONDOLA_ORDER.map((card) => ({
  ...card,
  ...RULES[card.stage],
}));

export function gondolaStage(id: string | null | undefined): GondolaStage | undefined {
  const match = /^gondola-([1-9]\d*)$/.exec(id ?? '');
  return match ? gondolaStages.find((stage) => stage.stage === Number(match[1])) : undefined;
}

/** Where a level sits in the list, counting from 1: the number a child sees. */
export function gondolaPosition(stage: GondolaStage): number {
  return gondolaStages.indexOf(stage) + 1;
}

const same = (x: GondolaItem, y: GondolaItem) => x.kind === y.kind && x.a === y.a && x.b === y.b;

/**
 * A round of items, easiest-first order not needed: every item crosses a ten, none repeats,
 * and the last one is the big summit cabin from the harder pool. On the either-order level
 * about half the sums show the smaller group first, so the child decides who sits in the cabin.
 */
export function createRound(stage: GondolaStage, random: Random = Math.random): GondolaItem[] {
  if (stage.tour) return tourRound(stage, random);
  const pool = shuffle(random, stage.pool().filter(crosses));
  const normal = spread(stage, pool, random).slice(0, stage.turns - 1);
  const bigs = shuffle(
    random,
    stage.bigPool().filter((item) => crosses(item) && !normal.some((used) => same(used, item))),
  );
  const big = bigs[0] ?? pool.find((item) => !normal.some((used) => same(used, item)))!;
  return [...normal, big];
}

/** The number a sum ends with. */
export function result(item: GondolaItem) {
  return item.kind === 'add' ? item.a + item.b : item.a - item.b;
}

/** A tour: the way up first, then every sum goes on from the last answer, up and down in turn. */
function tourRound(stage: GondolaStage, random: Random): GondolaItem[] {
  const pool = shuffle(random, stage.pool());
  const ways = (from: number, kind: GondolaKind) =>
    pool.filter((item) => item.a === from && item.kind === kind);
  for (;;) {
    const tour = [
      pick(
        random,
        pool.filter((item) => item.kind === 'add' && item.a <= 48),
      ),
    ];
    while (tour.length < stage.turns) {
      const last = tour[tour.length - 1];
      const from = result(last);
      const fresh = (item: GondolaItem) => !tour.some((used) => used.b === item.b);
      const turned = ways(from, last.kind === 'add' ? 'sub' : 'add');
      // Up and down in turn; the numbers that ride differ while there are any left.
      const next = turned.find(fresh) ?? turned.find((item) => item.b !== last.b);
      if (!next || tour.some((used) => same(used, next))) break;
      tour.push(next);
    }
    if (tour.length === stage.turns) return tour;
  }
}

/** On a tour, a sum that starts with the bunnies of the cabin before: the child remembers them. */
export function carriesOn(stage: GondolaStage, items: readonly GondolaItem[], index: number) {
  return !!stage.tour && index > 0 && result(items[index - 1]) === items[index].a;
}

/** What the child is asked for: the result, or how many got on or off. */
export function asked(stage: GondolaStage, item: GondolaItem) {
  return stage.missing ? item.b : result(item);
}

/** Levels that go up as often as down, and levels with one-digit sums as often as bigger ones. */
const UP_AND_DOWN: readonly GondolaTrick[] = ['upDown', 'missing'];
const SMALL_AND_BIG: readonly GondolaTrick[] = ['overHundred', 'underHundred'];

/** Keeps a mixed level varied: no two neighbours of the same kind of sum when it can help. */
function spread(stage: GondolaStage, pool: GondolaItem[], random: Random): GondolaItem[] {
  if (UP_AND_DOWN.includes(stage.trick) || SMALL_AND_BIG.includes(stage.trick)) {
    // The same number of each, in any order.
    const first = SMALL_AND_BIG.includes(stage.trick)
      ? (item: GondolaItem) => item.b < 10
      : (item: GondolaItem) => item.kind === 'add';
    const half = Math.ceil(stage.turns / 2);
    return shuffle(random, [
      ...pool.filter(first).slice(0, half),
      ...pool.filter((item) => !first(item)).slice(0, stage.turns - 1 - half),
    ]);
  }
  if (stage.trick !== 'master') return pool;
  const buckets = [
    pool.filter((item) => item.a < 10 && item.kind === 'add'),
    pool.filter((item) => item.a < 20 && item.kind === 'sub'),
    pool.filter((item) => item.a >= 10 && item.b < 10 && item.kind === 'add'),
    pool.filter((item) => item.a >= 20 && item.b % 10 !== 9 && item.kind === 'sub'),
    pool.filter((item) => item.b >= 12 && item.b % 10 !== 9),
    pool.filter((item) => item.b % 10 === 9),
  ];
  const picked: GondolaItem[] = [];
  for (let index = 0; picked.length < stage.turns; index++) {
    const bucket = buckets[index % buckets.length];
    const item = bucket.find((candidate) => !picked.some((used) => same(used, candidate)));
    if (item) picked.push(item);
    if (index > 200) break;
  }
  return shuffle(random, picked);
}

/** What a turn looks like: full tens and loose ones on each side. */
export interface TurnShape {
  readonly kind: GondolaKind;
  readonly answer: number;
  /** Full tens of the first number: up the cable (adding) or parked full cabins (taking away). */
  readonly tens: number;
  /** Bunnies in the boarding cabin (adding) or the loose group (taking away). */
  readonly cabin: number;
  /** Full tens of the second number: they ride whole. */
  readonly groupTens: number;
  /** The group being split: waiting bunnies (adding) or bunnies needed below (taking away). */
  readonly group: number;
  /** How many of the group go first to make the ten. */
  readonly fill: number;
  /** The ten reached on the way: a child who stops there answers this. */
  readonly ten: number;
}

export function shapeOf(item: GondolaItem): TurnShape {
  const tens = Math.floor(item.a / 10);
  const cabin = item.a % 10;
  const groupTens = Math.floor(item.b / 10);
  const group = item.b % 10;
  if (item.kind === 'add') {
    return {
      kind: 'add',
      answer: item.a + item.b,
      tens,
      cabin,
      groupTens,
      group,
      fill: 10 - cabin,
      ten: 10 * (tens + groupTens + 1),
    };
  }
  return {
    kind: 'sub',
    answer: item.a - item.b,
    tens,
    cabin,
    groupTens,
    group,
    fill: cabin,
    ten: 10 * (tens - groupTens),
  };
}

/** The same sum with the two groups swapped: the other one sits in the cabin. */
export function swapped(item: GondolaItem): GondolaItem {
  return { ...item, a: item.b, b: item.a };
}
export function canSwap(stage: GondolaStage, item: GondolaItem) {
  return !!stage.swap && item.kind === 'add' && item.a < 10 && item.b < 10;
}
/** The express fits sums whose ones are close below a ten: +9, +8, +19, +29, −9, −19. */
export function canExpress(stage: GondolaStage, item: GondolaItem) {
  return !!stage.express && (item.b % 10 === 9 || (item.kind === 'add' && item.b % 10 === 8));
}
export function canTakeTen(stage: GondolaStage, item: GondolaItem) {
  return !!stage.takeTen && item.kind === 'sub';
}

/** The express: how many full cabins it sends, and how many bunnies hop off (−) or on (+). */
export function expressMove(item: GondolaItem) {
  const cabins = Math.ceil(item.b / 10);
  return { cabins, fix: item.kind === 'add' ? item.b - 10 * cabins : 10 * cabins - item.b };
}

export type SplitResult = 'fill' | 'tooMany' | 'tooFew';

/** Checks a split of the group: `first` bunnies go first. Only the ten-making split fits. */
export function checkSplit(shape: TurnShape, first: number): SplitResult {
  return first === shape.fill ? 'fill' : first > shape.fill ? 'tooMany' : 'tooFew';
}

/** Which of the usual mistakes a wrong answer looks like. */
export type AnswerSlip =
  | 'stopAtTen'
  | 'wrongWay'
  | 'keptTens'
  | 'onlyFill'
  | 'onlyRest'
  | 'plusMinus'
  | 'other';

export type Move = 'fill' | 'takeTen' | 'express';

export function classifyAnswer(item: GondolaItem, move: Move, value: number): AnswerSlip {
  const shape = shapeOf(item);
  if (value === shape.ten && move !== 'express') return 'stopAtTen';
  // Looked at the wrong sign: up instead of down, or down instead of up.
  if (value === (item.kind === 'add' ? item.a - item.b : item.a + item.b)) return 'plusMinus';
  if (move === 'express' && value === shape.answer - 2 * expressMove(item).fix) return 'wrongWay';
  if (
    item.kind === 'sub' &&
    value === 10 * (shape.tens - shape.groupTens) + shape.group - shape.cabin
  )
    return 'keptTens';
  return 'other';
}

/** The missing number: only the bunnies who made the ten were counted, or only the others. */
export function classifyMissing(item: GondolaItem, value: number): AnswerSlip {
  const { fill, group } = shapeOf(item);
  return value === fill ? 'onlyFill' : value === group - fill ? 'onlyRest' : 'other';
}

/**
 * Four answer buttons: the answer and three numbers that come from real slips (stopping at the
 * ten, one off, two off, a ten off), in counting order. The answer's place in that order is
 * drawn first, evenly from the places that can be filled, and the slips are picked around it.
 * A round ten may lead either side (the one below or above the answer; one of them is where a
 * child who stops at the ten lands), so neither the place nor a round number gives it away.
 */
export function answerChoices(item: GondolaItem, random: Random = Math.random): number[] {
  const { answer } = shapeOf(item);
  const fits = (n: number) => n >= 1 && n <= 99 && n !== answer;
  const roundBelow = 10 * Math.floor(answer / 10);
  const rounds = [roundBelow, roundBelow + 10];
  const side = (sign: 1 | -1) =>
    shuffle(
      random,
      [1, 2, 3, 10].map((step) => answer + sign * step).filter((n) => fits(n) && n % 10 !== 0),
    );
  const below = side(-1);
  const above = side(1);
  const places = [0, 1, 2, 3].filter((place) => place <= below.length && 3 - place <= above.length);
  const place = places[randomInt(random, 0, places.length - 1)];
  const picked = [...below.slice(0, place), ...above.slice(0, 3 - place)];
  // Half the time one round ten replaces the slip next to the answer on a side that has slips.
  const sides = [place > 0 && fits(rounds[0]) ? 0 : -1, place < 3 && fits(rounds[1]) ? 1 : -1];
  const open = sides.filter((s) => s >= 0);
  if (open.length && random() < 0.5) {
    const s = open[randomInt(random, 0, open.length - 1)];
    picked[s === 0 ? 0 : place] = rounds[s];
  }
  return [answer, ...picked].sort((x, y) => x - y);
}

/** A worked example with other numbers than this turn, for the picture card after two slips. */
export interface RuleCard {
  readonly kind: 'fill' | 'down' | 'teen' | 'tens';
  readonly a: number;
  readonly b: number;
}

/** Sums and fills all differ, so at most two cards can clash with a turn and one is always left. */
const FILL_CARDS: readonly RuleCard[] = [
  { kind: 'fill', a: 8, b: 4 },
  { kind: 'fill', a: 7, b: 6 },
  { kind: 'fill', a: 9, b: 6 },
  { kind: 'fill', a: 6, b: 5 },
];
const DOWN_CARDS: readonly RuleCard[] = [
  { kind: 'down', a: 12, b: 5 },
  { kind: 'down', a: 14, b: 6 },
  { kind: 'down', a: 15, b: 9 },
  { kind: 'down', a: 13, b: 4 },
];
const TEEN_CARDS: readonly RuleCard[] = [
  { kind: 'teen', a: 10, b: 3 },
  { kind: 'teen', a: 10, b: 6 },
  { kind: 'teen', a: 10, b: 8 },
];
const TENS_CARDS: readonly RuleCard[] = [
  { kind: 'tens', a: 40, b: 7 },
  { kind: 'tens', a: 70, b: 2 },
  { kind: 'tens', a: 30, b: 5 },
];

/**
 * The picture card for this turn's step. It is chosen by the step and the turn's kind, never
 * by the answer, and skips any card whose numbers would show this turn's sum or result.
 */
export function ruleCard(item: GondolaItem, step: 'split' | 'answer' | 'missing'): RuleCard {
  const shape = shapeOf(item);
  const deck =
    step !== 'answer'
      ? item.kind === 'add'
        ? FILL_CARDS
        : DOWN_CARDS
      : item.a + item.b >= 20 || item.a >= 20
        ? TENS_CARDS
        : TEEN_CARDS;
  const shows = (card: RuleCard) => {
    const values =
      card.kind === 'fill'
        ? [card.a + card.b, 10 - card.a]
        : card.kind === 'down'
          ? [card.a - card.b, card.a % 10]
          : [card.a + card.b];
    return (
      values.includes(shape.answer) ||
      values.includes(shape.fill) ||
      (step === 'missing' && card.b === shape.group) ||
      (card.a === item.a && card.b === item.b)
    );
  };
  return deck.find((card) => !shows(card)) ?? deck[0];
}

/** Three first-try turns in a row turn the next cabin into the golden express. */
export const GOLDEN_STREAK = 3;
/** Three quick first-try turns in a row put the snow tarp over the cabins. */
export const TARP_STREAK = 3;
/** A first split slower than this (seconds) keeps the bunnies visible: it looks like counting. */
export function quickSplit(shape: TurnShape, seconds: number) {
  return seconds <= (shape.tens || shape.groupTens ? 14 : 9);
}

export interface TurnScore {
  /** The split was right on the first try. */
  readonly firstTry: boolean;
  /** The split took one drag or one tap. */
  readonly oneMove: boolean;
  /** The cocoa was still warm. */
  readonly cocoa: boolean;
  /** A clever trick: take from the ten, the express, or the bigger group in the cabin. */
  readonly clever: boolean;
  readonly vip: boolean;
  readonly golden: boolean;
  readonly big: boolean;
  /** Solved in the head, without splitting with the cabins (mountain master). */
  readonly head?: boolean;
}

export const POINTS = {
  ride: 10,
  firstTry: 10,
  oneMove: 5,
  cocoa: 15,
  clever: 10,
  vip: 20,
  head: 20,
} as const;

/** Points for a delivered turn: the ride and its bonuses, doubled by the golden express or the big cabin. */
export function turnPoints(score: TurnScore): number {
  const base =
    POINTS.ride +
    (score.firstTry ? POINTS.firstTry : 0) +
    (score.oneMove ? POINTS.oneMove : 0) +
    (score.clever ? POINTS.clever : 0) +
    (score.vip ? POINTS.vip : 0) +
    (score.head ? POINTS.head : 0);
  const doubled = base * (score.golden ? 2 : 1) * (score.big ? 2 : 1);
  return doubled + (score.cocoa ? POINTS.cocoa : 0);
}

/**
 * Round stars from clean turns (split and answer right on the first try, and on the mountain
 * master solved in the head): 8 of 10 (or 6 of 8) earn three, half earn two. Sums that come
 * back for another ride do not count, so `turns` is the level's own count.
 */
export function roundStars(firstTries: number, turns: number): 1 | 2 | 3 {
  const share = firstTries / turns;
  return share >= 0.75 ? 3 : share >= 0.5 ? 2 : 1;
}

export function isMastered(stage: GondolaStage, stars: number) {
  return stars >= (stage.strict ? 3 : 2);
}

/** A missed sum comes back after this many other cabins (or just before the summit cabin). */
export const ENCORE_GAP = 2;
/** At most this many missed sums come back in one round, so a round stays short. */
export const MAX_ENCORES = 3;

/** The round's sums, each marked whether it is a missed sum coming back. */
export interface Queue {
  readonly items: readonly GondolaItem[];
  readonly encore: readonly boolean[];
}

/**
 * Puts the sum at `index` back into the round, `ENCORE_GAP` cabins later and always before the
 * big summit cabin, which stays last; on a tour right before it, so that only one cabin loses the
 * thread. A sum that is itself an encore, the summit cabin, and any
 * sum once the round has `MAX_ENCORES` already, do not come back.
 */
export function queueEncore(queue: Queue, index: number, gap = ENCORE_GAP): Queue | null {
  const last = queue.items.length - 1;
  const used = queue.encore.filter(Boolean).length;
  if (index >= last || queue.encore[index] || used >= MAX_ENCORES) return null;
  const at = Math.min(index + 1 + gap, last);
  const items = [...queue.items];
  const encore = [...queue.encore];
  items.splice(at, 0, queue.items[index]);
  encore.splice(at, 0, true);
  return { items, encore };
}

/** How fast the snow cloud drifts in: seconds per turn, longer on two-digit levels. */
export const GONDOLA_PACES = [
  { id: 'off', label: 'paceOff', seconds: 0 },
  { id: 'relaxed', label: 'paceRelaxed', seconds: 30 },
  { id: 'normal', label: 'paceNormal', seconds: 18 },
  { id: 'fast', label: 'paceFast', seconds: 10 },
] as const;

export type GondolaPace = (typeof GONDOLA_PACES)[number]['id'];

export function cloudSeconds(pace: GondolaPace, stage: GondolaStage): number {
  const base = GONDOLA_PACES.find((item) => item.id === pace)!.seconds;
  return stage.representation === 'bunnies' ? base : Math.round(base * 1.6);
}

export function parseGondolaPace(value: unknown): GondolaPace {
  return GONDOLA_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}

/** The sum as text, with the school's minus sign. */
export function sumText(item: GondolaItem) {
  return `${item.a} ${item.kind === 'add' ? '+' : '−'} ${item.b}`;
}
