import { pick, randomInt, shuffle, type Random } from '../../core/random';
import {
  bagSize,
  ballsOf,
  EMPTY_BAG,
  FLAVORS,
  GLASSES,
  GUESTS,
  HATS,
  KINDS,
  kindsIn,
  NECKS,
  TOPPINGS,
  type Bag,
  type Kind,
  type PartId,
} from './fair-things';
import type { FairStage, OrderShape, Recipe, WaysThing } from './fair-stages';
import {
  facesOf,
  faceSign,
  fitsPair,
  isFace,
  makeFaces,
  makePair,
  makeSpin,
  makeSure,
  makeTwin,
  makeWhich,
  pairWord,
  roomOf,
  whichBag,
  worstLuck,
  WHEEL_STEPS,
  type FaceSet,
  type FacesTask,
  type PairTask,
  type SpinTask,
  type SureTask,
  type WhichTask,
} from './fair-twists';

// ---- Tasks -----------------------------------------------------------------------------------------

export type Word = 'impossible' | 'possible' | 'certain';
export type Side = 'left' | 'right' | 'same';

/** "A red ball", "a red or a blue ball", or with `not`: "a ball that is not red". */
export interface Wish {
  readonly kinds: readonly Kind[];
  readonly not: boolean;
}

/** One bag and one wish: how likely is it to be drawn? */
export interface WordTask {
  readonly kind: 'word';
  readonly bag: Bag;
  readonly wish: Wish;
  readonly words: readonly Word[];
}
/** One bag: which of two colours is more likely, or are they the same? */
export interface MoreTask {
  readonly kind: 'more';
  readonly bag: Bag;
  readonly left: Kind;
  readonly right: Kind;
}
/** Two bags: from which one is `want` more likely to be drawn? */
export interface BagsTask {
  readonly kind: 'bags';
  readonly bags: readonly [Bag, Bag];
  readonly want: Kind;
}
/** What a bag or a wheel has to be like. Every bag that is like it counts. */
export type Order =
  | { readonly is: 'certain' | 'impossible'; readonly a: Kind }
  /** `a` is more likely than `b`; for `likely` it may not be certain either. */
  | { readonly is: 'more' | 'likely'; readonly a: Kind; readonly b: Kind }
  /** These colours have the same chance. */
  | { readonly is: 'same'; readonly kinds: readonly Kind[] }
  /** `a` is the most likely, and each of the others can happen too. */
  | { readonly is: 'most'; readonly a: Kind; readonly others: readonly Kind[] }
  /** `a` has the same chance as in this other bag, whose balls are of the same colours. */
  | { readonly is: 'like'; readonly a: Kind; readonly model: Bag };
/** Fill the bag to an order, from what lies in it already. */
export interface FillTask {
  readonly kind: 'fill';
  readonly order: Order;
  readonly size: number | null;
  readonly kinds: readonly Kind[];
  readonly start: Bag;
}
/** Repaint the wheel's fields until it meets the order. `fixed` fields stay. */
export interface WheelTask {
  readonly kind: 'wheel';
  readonly order: Order;
  readonly start: readonly Kind[];
  readonly fixed: readonly boolean[];
  /** The colours a tap goes through. */
  readonly paints: readonly Kind[];
}
/** One die: which number, two dice: which sum comes more often? */
export interface DiceTask {
  readonly kind: 'dice';
  readonly dice: 1 | 2;
  readonly left: number;
  readonly right: number;
}
/** One way to put the parts together: which choice for each part, or which lantern on each hook. */
export type Combo = readonly number[];
/** What can be put together. For lanterns and boats there is one row of choices for all places. */
export interface Kit {
  readonly what: WaysThing;
  readonly parts: readonly (readonly PartId[])[];
  /** Hooks in a row (lanterns) or seats in a boat, else the number of parts. */
  readonly places: number;
  /** Things nobody may have. */
  readonly bans?: readonly Combo[];
}
/** Every place takes from the same row of choices, each of them once. */
export const isRow = ({ what }: Pick<Kit, 'what'>): boolean =>
  what === 'lanterns' || what === 'boats';
/** Find every way that is not on the shelf yet. */
export interface WaysTask extends Kit {
  readonly kind: 'ways';
  readonly given: readonly Combo[];
  readonly open: boolean;
}
/** How many ways are there? */
export interface CountTask extends Kit {
  readonly kind: 'count';
  readonly options: readonly number[];
}
export type Task =
  | WordTask
  | WhichTask
  | PairTask
  | SureTask
  | SpinTask
  | FacesTask
  | MoreTask
  | BagsTask
  | FillTask
  | WheelTask
  | DiceTask
  | WaysTask
  | CountTask;
export type TaskKind = Task['kind'];
export type Answer = Word | Side | number;

export const MOST_BALLS = 12;

// ---- Chances ---------------------------------------------------------------------------------------

export const fulfils = ({ kinds, not }: Wish, kind: Kind): boolean => kinds.includes(kind) !== not;

/** The one word that fits. "Certain" only when nothing else can happen, "impossible" only at 0. */
export function wordFor(bag: Bag, wish: Wish): Word {
  const good = KINDS.reduce((sum, kind) => sum + (fulfils(wish, kind) ? bag[kind] : 0), 0);
  if (good === 0) return 'impossible';
  return good === bagSize(bag) ? 'certain' : 'possible';
}

/** Compares two shares, `a` of `all` with `b` of `every`, without rounding. */
export function compareShares(a: number, all: number, b: number, every: number): Side {
  const difference = a * every - b * all;
  return difference === 0 ? 'same' : difference > 0 ? 'left' : 'right';
}

/** All the ways the dice can fall for a number or sum. */
export function diceWays(dice: 1 | 2, sum: number): readonly (readonly number[])[] {
  if (dice === 1) return sum >= 1 && sum <= 6 ? [[sum]] : [];
  return [1, 2, 3, 4, 5, 6].flatMap((first) =>
    sum - first >= 1 && sum - first <= 6 ? [[first, sum - first]] : [],
  );
}

/** Whether a filled bag or a painted wheel (as its counts) is what was ordered. */
export function meets(order: Order, bag: Bag): boolean {
  const all = bagSize(bag);
  if (all === 0) return false;
  switch (order.is) {
    case 'certain':
      return bag[order.a] === all;
    case 'impossible':
      return bag[order.a] === 0;
    case 'more':
      return bag[order.a] > bag[order.b];
    case 'likely':
      return bag[order.a] > bag[order.b] && bag[order.a] < all;
    case 'same':
      return order.kinds.every((kind) => bag[kind] === bag[order.kinds[0]]);
    case 'most':
      return order.others.every((kind) => bag[kind] > 0 && bag[order.a] > bag[kind]);
    case 'like':
      return (
        compareShares(bag[order.a], all, order.model[order.a], bagSize(order.model)) === 'same'
      );
  }
}

export const countFields = (fields: readonly Kind[]): Bag => {
  const bag = { ...EMPTY_BAG };
  for (const kind of fields) bag[kind]++;
  return bag;
};

// ---- Combinations ------------------------------------------------------------------------------------

export const comboKey = (combo: Combo): string => combo.join('-');
export const sameCombo = (a: Combo, b: Combo): boolean => comboKey(a) === comboKey(b);

/** The same boat whoever sits on the left. */
export const seated = ({ what }: Kit, combo: Combo): Combo =>
  what === 'boats' ? [...combo].sort((a, b) => a - b) : combo;
export const isBanned = ({ bans }: Kit, combo: Combo): boolean =>
  !!bans?.some((ban) => sameCombo(ban, combo));

/** Every way, in the order that misses none: the first part stays while the others go through. */
export function allCombos(kit: Kit): readonly Combo[] {
  const { what, parts, places } = kit;
  const rows = Array.from({ length: places }, (_, n) => parts[isRow(kit) ? 0 : n]);
  let found: Combo[] = [[]];
  for (const row of rows)
    found = found.flatMap((combo) =>
      row.flatMap((_, choice) => {
        // A lantern hangs on one hook only, and nobody sits in a boat twice.
        if (isRow(kit) && combo.includes(choice)) return [];
        // Fox and bunny are the same boat as bunny and fox.
        if (what === 'boats' && combo.some((other) => other > choice)) return [];
        return [[...combo, choice]];
      }),
    );
  return found.filter((combo) => !isBanned(kit, combo));
}

/** The part a choice stands for. */
export const partOf = (kit: Kit, place: number, choice: number): PartId =>
  kit.parts[isRow(kit) ? 0 : place][choice];

/**
 * Whether the child went about it in an order: some part keeps each of its choices until all
 * that goes with it is done, so no choice is left and taken up again later.
 */
export function inOrder(found: readonly Combo[]): boolean {
  if (found.length < 4) return false;
  return found[0].some((_, place) => {
    const run = found.map((combo) => combo[place]);
    const changes = run.filter((choice, n) => n > 0 && choice !== run[n - 1]).length;
    const kinds = new Set(run).size;
    return kinds > 1 && kinds < run.length && changes === kinds - 1;
  });
}

// ---- Answers and slips ---------------------------------------------------------------------------------

/** The one right answer of a turn that is answered with a button; null where something is built. */
export function answerOf(task: Task): Answer | null {
  switch (task.kind) {
    case 'word':
      return wordFor(task.bag, task.wish);
    case 'which':
      return whichBag(task);
    case 'pair':
      return pairWord(task);
    case 'sure':
      return worstLuck(task).length;
    case 'spin':
      return compareShares(roomOf(task, task.left), 1, roomOf(task, task.right), 1);
    case 'faces':
      return compareShares(facesOf(task.left).length, 1, facesOf(task.right).length, 1);
    case 'more':
      return compareShares(task.bag[task.left], 1, task.bag[task.right], 1);
    case 'bags': {
      const [a, b] = task.bags;
      return compareShares(a[task.want], bagSize(a), b[task.want], bagSize(b));
    }
    case 'dice':
      return compareShares(
        diceWays(task.dice, task.left).length,
        1,
        diceWays(task.dice, task.right).length,
        1,
      );
    case 'count':
      return allCombos(task).length;
    default:
      return null;
  }
}

/** The buttons of such a turn, in the order they stand. */
export function answersOf(task: Task): readonly Answer[] {
  switch (task.kind) {
    case 'word':
    case 'pair':
      return task.words;
    case 'which':
    case 'more':
    case 'bags':
    case 'spin':
    case 'faces':
    case 'dice':
      return ['left', 'same', 'right'];
    case 'sure':
    case 'count':
      return task.options;
    default:
      return [];
  }
}

/** The rule to think about after a slip. Each says what a word or a chance means, never the answer. */
export type Help =
  | 'helpCertain'
  | 'helpPossible'
  | 'helpImpossible'
  | 'helpMore'
  | 'helpSame'
  | 'helpShare'
  | 'helpOneBag'
  | 'helpWhich'
  | 'helpPairSure'
  | 'helpPairSome'
  | 'helpPairNever'
  | 'helpWorst'
  | 'helpTwinColour'
  | 'helpLike'
  | 'helpWidth'
  | 'helpFaces'
  | 'helpDie'
  | 'helpDice'
  | 'helpSize'
  | 'helpNotCertain'
  | 'helpEach'
  | 'helpWheel'
  | 'helpTwin'
  | 'helpTwinRow'
  | 'helpTwinBoat'
  | 'helpBan'
  | 'helpMissing'
  | 'helpMissingBoat'
  | 'helpSum'
  | 'helpCount'
  | 'helpCountRow';

/** What to think about after a wrong button. */
export function helpFor(task: Task, answer: Answer): Help {
  switch (task.kind) {
    case 'word':
      return answer === 'certain'
        ? 'helpCertain'
        : answer === 'possible'
          ? 'helpPossible'
          : 'helpImpossible';
    case 'which':
      return 'helpWhich';
    case 'pair':
      return answer === 'certain'
        ? 'helpPairSure'
        : answer === 'possible'
          ? 'helpPairSome'
          : 'helpPairNever';
    case 'sure':
      return task.want === null ? 'helpTwinColour' : 'helpWorst';
    case 'spin':
      return 'helpWidth';
    case 'faces':
      return 'helpFaces';
    case 'more':
      return answer === 'same' ? 'helpSame' : 'helpMore';
    case 'bags': {
      const [a, b] = task.bags;
      // The classic slip: the bag with more balls of the colour, whatever else is in it.
      const moreBalls = compareShares(a[task.want], 1, b[task.want], 1);
      return answer === moreBalls ? 'helpShare' : 'helpOneBag';
    }
    case 'dice':
      return task.dice === 1 ? 'helpDie' : 'helpDice';
    case 'count':
      if (task.what === 'lanterns') return 'helpCountRow';
      return answer === task.parts.reduce((sum, row) => sum + row.length, 0)
        ? 'helpSum'
        : 'helpCount';
    default:
      return 'helpMore';
  }
}

/** What is still wrong with a bag or a wheel, or null when it is as ordered. */
export function helpForOrder(order: Order, bag: Bag, wheel = false): Help | null {
  if (meets(order, bag)) return null;
  switch (order.is) {
    case 'certain':
      return 'helpCertain';
    case 'impossible':
      return 'helpImpossible';
    case 'same':
      return wheel ? 'helpWheel' : 'helpSame';
    case 'likely':
      if (bag[order.a] > 0 && bag[order.a] === bagSize(bag)) return 'helpNotCertain';
      return 'helpMore';
    case 'more':
      return 'helpMore';
    case 'most':
      return order.others.some((kind) => bag[kind] === 0) ? 'helpEach' : 'helpMore';
    case 'like':
      return 'helpLike';
  }
}

// ---- Making tasks ----------------------------------------------------------------------------------

const bagOf = (...entries: readonly (readonly [Kind, number])[]): Bag => {
  const bag = { ...EMPTY_BAG };
  for (const [kind, count] of entries) bag[kind] += count;
  return bag;
};

function makeWord(recipe: Extract<Recipe, { kind: 'word' }>, random: Random): WordTask {
  const [a, b, c, d] = shuffle(random, KINDS);
  const some = (min: number, max: number) => randomInt(random, min, max);
  const words: readonly Word[] =
    recipe.words === 2 ? ['impossible', 'certain'] : ['impossible', 'possible', 'certain'];
  const task = (bag: Bag, kinds: readonly Kind[], not = false): WordTask => ({
    kind: 'word',
    bag,
    wish: { kinds, not },
    words,
  });
  switch (recipe.shape) {
    // Only this colour is in the bag.
    case 'all':
      return task(bagOf([a, some(4, 7)]), [a]);
    // This colour is not in it, however many others are.
    case 'absent':
      return task(bagOf([a, some(2, 4)], [b, some(1, 3)]), [c]);
    // One of two colours, and only these two are there.
    case 'either':
      return task(bagOf([a, some(2, 4)], [b, some(1, 4)]), [a, b]);
    // "Not red", from a bag of red balls only.
    case 'notOnly':
      return task(bagOf([a, some(4, 7)]), [a], true);
    // "Not red", from a bag without any red ball.
    case 'notIn':
      return task(bagOf([a, some(2, 3)], [b, some(1, 3)], [d, some(1, 2)]), [c], true);
    // Nearly all of them: likely, but not certain.
    case 'most':
      return task(bagOf([a, some(6, 8)], [b, 1]), [a]);
    // One in many: rare, but not impossible.
    case 'one':
      return task(bagOf([a, 1], [b, some(3, 4)], [c, some(2, 4)]), [a]);
    // "Not red", and a few red ones are in it.
    case 'notSome':
      return task(bagOf([a, some(1, 2)], [b, some(2, 4)], [c, some(1, 3)]), [a], true);
  }
}

function makeMore(recipe: Extract<Recipe, { kind: 'more' }>, random: Random): MoreTask {
  const [a, b, c] = shuffle(random, KINDS);
  const low = randomInt(random, 1, recipe.kinds === 3 ? 3 : 4);
  const high = low + recipe.gap;
  // The third colour is often the most of all: it is not asked about.
  const third = recipe.kinds === 3 ? randomInt(random, 2, Math.max(2, 11 - low - high)) : 0;
  const bag = bagOf([a, high], [b, low], [c, Math.min(5, third)]);
  const [left, right] = random() < 0.5 ? [a, b] : [b, a];
  return { kind: 'more', bag, left, right };
}

/** Pairs of bags as [wanted, others]; the better one first. */
const BAG_PAIRS: Readonly<
  Record<
    Extract<Recipe, { kind: 'bags' }>['shape'],
    readonly (readonly [readonly [number, number], readonly [number, number]])[]
  >
> = {
  // As many balls in both bags: more wanted ones is better.
  count: [
    [
      [4, 2],
      [2, 4],
    ],
    [
      [5, 1],
      [3, 3],
    ],
    [
      [4, 1],
      [1, 4],
    ],
    [
      [5, 2],
      [2, 5],
    ],
  ],
  // As many wanted ones in both: fewer others is better.
  others: [
    [
      [3, 1],
      [3, 5],
    ],
    [
      [2, 1],
      [2, 5],
    ],
    [
      [3, 2],
      [3, 6],
    ],
    [
      [4, 1],
      [4, 5],
    ],
  ],
  // The worse bag holds more wanted balls: only its share is smaller.
  trap: [
    [
      [3, 1],
      [4, 6],
    ],
    [
      [2, 1],
      [4, 6],
    ],
    [
      [3, 1],
      [5, 6],
    ],
    [
      [2, 1],
      [3, 6],
    ],
    [
      [3, 2],
      [4, 8],
    ],
    [
      [4, 1],
      [5, 7],
    ],
    [
      [4, 2],
      [5, 7],
    ],
  ],
  // The small bag holds nothing else: there it is certain.
  sure: [
    [
      [2, 0],
      [5, 3],
    ],
    [
      [3, 0],
      [6, 2],
    ],
    [
      [2, 0],
      [6, 1],
    ],
    [
      [3, 0],
      [7, 2],
    ],
  ],
  // Twice as many of everything: the same share.
  same: [
    [
      [2, 1],
      [4, 2],
    ],
    [
      [1, 1],
      [3, 3],
    ],
    [
      [1, 2],
      [2, 4],
    ],
    [
      [1, 3],
      [2, 6],
    ],
    [
      [2, 2],
      [5, 5],
    ],
  ],
};

function makeBags(recipe: Extract<Recipe, { kind: 'bags' }>, random: Random): BagsTask {
  const [want, other] = shuffle(random, KINDS);
  const pair = pick(random, BAG_PAIRS[recipe.shape]).map(([good, rest]) =>
    bagOf([want, good], [other, rest]),
  );
  const [a, b] = random() < 0.5 ? pair : [...pair].reverse();
  return { kind: 'bags', bags: [a, b], want };
}

/** The colours an order offers. */
function orderFor(shape: OrderShape, kinds: readonly Kind[]): Order {
  const [a, b, c] = kinds;
  switch (shape) {
    case 'certain':
    case 'impossible':
      return { is: shape, a };
    case 'more':
    case 'likely':
      return { is: shape, a, b };
    case 'same':
      return { is: 'same', kinds };
    case 'most':
      return { is: 'most', a, others: [b, c] };
  }
}

/** Every bag of exactly `size` balls of these colours. */
export function bagsOfSize(kinds: readonly Kind[], size: number): readonly Bag[] {
  const [first, ...rest] = kinds;
  if (!rest.length) return [bagOf([first, size])];
  return Array.from({ length: size + 1 }, (_, n) =>
    bagsOfSize(rest, size - n).map((bag) => ({ ...bag, [first]: n })),
  ).flat();
}

function makeFill(recipe: Extract<Recipe, { kind: 'fill' }>, random: Random): FillTask {
  const size = recipe.size ?? null;
  // Two colours have the same chance in 6 balls, three in 9.
  const three =
    recipe.order === 'most' ||
    recipe.order === 'impossible' ||
    (recipe.order === 'same' && size !== null && size % 3 === 0 && size % 2 !== 0);
  const kinds = shuffle(random, KINDS).slice(0, three ? 3 : 2);
  const order = orderFor(recipe.order, kinds);
  // Something lies in the bag already, and it is not yet what was ordered.
  const least = Math.min(4, (size ?? 5) - 1);
  const starts = bagsOfSize(kinds, randomInt(random, 3, least)).filter(
    (bag) => !meets(order, bag) && kindsIn(bag).length > 1,
  );
  return {
    kind: 'fill',
    order,
    size,
    kinds: KINDS.filter((k) => kinds.includes(k)),
    start: pick(random, starts),
  };
}

function makeWheel(recipe: Extract<Recipe, { kind: 'wheel' }>, random: Random): WheelTask {
  const colors = shuffle(random, KINDS);
  const paints = colors.slice(0, recipe.friends);
  const nobody = colors[recipe.friends];
  const fixedCount = recipe.fixed ?? 0;
  const free = recipe.fields - fixedCount;
  const order: Order =
    recipe.order === 'likely'
      ? { is: 'likely', a: paints[0], b: paints[1] }
      : { is: 'same', kinds: paints };
  // Every colour shows at the start, so it is clear what a tap can paint.
  const starts = bagsOfSize(paints, free).filter(
    (bag) => !meets(order, bag) && kindsIn(bag).length === paints.length,
  );
  const balls = ballsOf(pick(random, starts));
  const spots = shuffle(random, [
    ...balls.map((kind) => ({ kind, fixed: false })),
    ...Array.from({ length: fixedCount }, () => ({ kind: nobody, fixed: true })),
  ]);
  return {
    kind: 'wheel',
    order,
    start: spots.map(({ kind }) => kind),
    fixed: spots.map(({ fixed }) => fixed),
    paints: KINDS.filter((kind) => paints.includes(kind)),
  };
}

function makeDice(recipe: Extract<Recipe, { kind: 'dice' }>, random: Random): DiceTask {
  const flip = (left: number, right: number): DiceTask => {
    const turned = random() < 0.5;
    return {
      kind: 'dice',
      dice: recipe.dice,
      left: turned ? right : left,
      right: turned ? left : right,
    };
  };
  if (recipe.dice === 1) {
    // The six is thought to be rare; it is a side like the others.
    return flip(6, randomInt(random, 1, 5));
  }
  const sums = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const pairs = sums.flatMap((a) =>
    sums.filter((b) => b !== a).map((b) => ({ a, b, gap: gapOf(a, b) })),
  );
  const fits = pairs.filter(({ a, b, gap }) =>
    recipe.pair === 'same'
      ? gap === 0 && a < b && a > 2
      : recipe.pair === 'far'
        ? gap >= 4
        : gap === 2 || gap === 3,
  );
  const { a, b } = pick(random, fits);
  return flip(a, b);
}
const gapOf = (a: number, b: number) => diceWays(2, a).length - diceWays(2, b).length;

/** The parts of a thing, `sizes` choices of each. */
function makeKit(what: WaysThing, sizes: readonly number[], random: Random): Kit {
  const some = (all: readonly PartId[], size: number) => {
    const chosen = shuffle(random, all).slice(0, size);
    return all.filter((part) => chosen.includes(part));
  };
  if (isRow({ what })) {
    const [places, choices] = sizes;
    return { what, parts: [some(what === 'boats' ? GUESTS : KINDS, choices)], places };
  }
  const shelves: readonly (readonly PartId[])[] =
    what === 'cones' ? [FLAVORS, TOPPINGS] : [HATS, GLASSES, NECKS];
  return { what, parts: sizes.map((size, n) => some(shelves[n], size)), places: sizes.length };
}

function makeWays(recipe: Extract<Recipe, { kind: 'ways' }>, random: Random): WaysTask {
  const plain = makeKit(recipe.what, recipe.sizes, random);
  const kit = recipe.bans ? { ...plain, bans: pickBans(plain, recipe.bans, random) } : plain;
  const given = shuffle(random, allCombos(kit)).slice(0, recipe.given);
  return { kind: 'ways', ...kit, given, open: recipe.open ?? false };
}

/** Things nobody may have, no two with a part in common, so each flavour keeps some topping. */
function pickBans(kit: Kit, count: number, random: Random): readonly Combo[] {
  const bans: Combo[] = [];
  for (const combo of shuffle(random, allCombos(kit)))
    if (bans.length < count && bans.every((ban) => ban.every((part, n) => part !== combo[n])))
      bans.push(combo);
  return bans;
}

function makeCount(recipe: Extract<Recipe, { kind: 'count' }>, random: Random): CountTask {
  const kit = makeKit(recipe.what, recipe.sizes, random);
  const right = allCombos(kit).length;
  const sum = recipe.sizes.reduce((total, size) => total + size, 0);
  // Added instead of combined, one choice forgotten or taken twice, or the order left out.
  const slips = [
    sum,
    recipe.what === 'lanterns' ? 1 : right - recipe.sizes[recipe.sizes.length - 1],
    recipe.what === 'lanterns' ? recipe.sizes[0] : right + recipe.sizes[recipe.sizes.length - 1],
    right + 1,
    right - 1,
    right + 2,
  ];
  const wrong = [...new Set(slips)].filter((n) => n > 1 && n !== right).slice(0, 3);
  return {
    kind: 'count',
    ...kit,
    options: [right, ...wrong].sort((a, b) => a - b),
  };
}

/** Makes a task from its recipe. */
export function makeTask(recipe: Recipe, random: Random = Math.random): Task {
  switch (recipe.kind) {
    case 'word':
      return makeWord(recipe, random);
    case 'which':
      return makeWhich(recipe, random);
    case 'pair':
      return makePair(recipe, random);
    case 'sure':
      return makeSure(recipe, random);
    case 'twin':
      return makeTwin(recipe, random);
    case 'spin':
      return makeSpin(recipe, random);
    case 'faces':
      return makeFaces(recipe, random);
    case 'more':
      return makeMore(recipe, random);
    case 'bags':
      return makeBags(recipe, random);
    case 'fill':
      return makeFill(recipe, random);
    case 'wheel':
      return makeWheel(recipe, random);
    case 'dice':
      return makeDice(recipe, random);
    case 'ways':
      return makeWays(recipe, random);
    case 'count':
      return makeCount(recipe, random);
  }
}

/** Two turns with the same key would be the same question. */
export function taskKey(task: Task): string {
  switch (task.kind) {
    case 'word':
      return `word:${ballsOf(task.bag).join()}:${task.wish.not}:${task.wish.kinds.join()}`;
    case 'which':
      return `which:${task.bags.map((bag) => ballsOf(bag).join()).join('|')}`;
    case 'pair':
      return `pair:${ballsOf(task.bag).join()}:${task.pair.join()}`;
    case 'sure':
      return `sure:${ballsOf(task.bag).join()}:${task.want}:${task.need}`;
    case 'spin':
      return `spin:${[task.left, task.right].sort().join()}:${task.widths.join()}`;
    case 'faces':
      return `faces:${[task.left, task.right].map(faceSign).sort().join('|')}`;
    case 'more':
      return `more:${ballsOf(task.bag).join()}`;
    case 'bags':
      return `bags:${task.want}:${task.bags
        .map((bag) => ballsOf(bag).join())
        .sort()
        .join('|')}`;
    case 'fill':
      return `fill:${JSON.stringify(task.order)}:${task.size}`;
    case 'wheel':
      return `wheel:${JSON.stringify(task.order)}:${task.start.length}`;
    case 'dice':
      return `dice:${task.dice}:${[task.left, task.right].sort((a, b) => a - b).join()}`;
    case 'ways':
      return `ways:${JSON.stringify(task.parts)}:${task.places}:${task.given.map(comboKey).sort().join()}:${task.bans?.map(comboKey).join() ?? ''}`;
    case 'count':
      return `count:${task.what}:${JSON.stringify(task.parts)}`;
  }
}

// ---- Draws -------------------------------------------------------------------------------------------

/**
 * Balls drawn, spins and rolls after the child has answered: what the bars grow from. They are
 * really random and only shown; no draw ever changes an answer, a star or a point.
 */
export interface Draw {
  /** The bar that grows; for two bags each draw takes a ball from both, so there may be two. */
  readonly bars: readonly number[];
  /** The balls that came out, one per bag. */
  readonly kinds: readonly Kind[];
  /** The field the wheel stopped at. */
  readonly field: number;
  readonly dice: readonly number[];
}
/** What a bar stands for: a colour (from one of two bags), a number, or everything else. */
export interface Bar {
  readonly kind: Kind | null;
  readonly number: number | null;
  readonly side: 'left' | 'right' | null;
  /** Two balls that are what was wished for, or a group of the die's numbers. */
  readonly mark?: 'hit' | FaceSet;
}

/** Draws in one go: enough to see something, few enough for a surprise. */
export function drawsAtOnce(task: Task): number {
  switch (task.kind) {
    case 'ways':
    case 'count':
    case 'which':
      return 0;
    case 'dice':
    case 'faces':
      return 30;
    // Not by chance at all: the worst luck there can be.
    case 'sure':
      return worstLuck(task).length;
    default:
      return 10;
  }
}
/** The bars stay readable up to here; the worst luck is shown once. */
export const mostDraws = (task: Task): number =>
  task.kind === 'sure' ? 0 : task.kind === 'dice' || task.kind === 'faces' ? 120 : 100;

/** The bars of a turn. `built` is the bag the child filled, or the wheel as a bag. */
export function barsOf(task: Task, built: Bag = EMPTY_BAG): readonly Bar[] {
  const colors = (kinds: readonly Kind[]): readonly Bar[] =>
    KINDS.filter((kind) => kinds.includes(kind)).map((kind) => ({
      kind,
      number: null,
      side: null,
    }));
  switch (task.kind) {
    case 'word':
      return colors([...kindsIn(task.bag), ...task.wish.kinds]);
    case 'more':
    case 'sure':
      return colors(kindsIn(task.bag));
    case 'pair':
      return [{ ...REST, mark: 'hit' }, REST];
    case 'spin':
      return colors(task.fields);
    case 'faces':
      return [{ ...REST, mark: task.left }, { ...REST, mark: task.right }, REST];
    case 'bags':
      return sides(task.want);
    case 'fill':
      return task.order.is === 'like' ? sides(task.order.a) : colors(task.kinds);
    case 'wheel':
      return colors([...task.paints, ...kindsIn(built)]);
    case 'dice':
      return [
        { kind: null, number: task.left, side: null },
        { kind: null, number: task.right, side: null },
        { kind: null, number: null, side: null },
      ];
    case 'which':
    case 'ways':
    case 'count':
      return [];
  }
}
/** The bar for everything else. */
const REST: Bar = { kind: null, number: null, side: null };
const sides = (kind: Kind): readonly Bar[] =>
  (['left', 'right'] as const).map((side) => ({ kind, number: null, side }));

/** Draws `count` times, every time from the full bag: each ball goes back in. */
export function drawFrom(
  task: Task,
  count: number,
  fields: readonly Kind[],
  built: Bag,
  random: Random = Math.random,
): readonly Draw[] {
  const bars = barsOf(task, built);
  const barFor = (kind: Kind) => bars.findIndex((bar) => bar.kind === kind);
  /** A ball from each of two bags; those of the wanted colour count. */
  const both = (none: Draw, bags: readonly Bag[], want: Kind): Draw => {
    const kinds = bags.map((bag) => pick(random, ballsOf(bag)));
    return { ...none, kinds, bars: [0, 1].filter((side) => kinds[side] === want) };
  };
  const one = (n: number): Draw => {
    const none: Draw = { bars: [], kinds: [], field: -1, dice: [] };
    switch (task.kind) {
      case 'pair': {
        const balls = ballsOf(task.bag);
        const first = randomInt(random, 0, balls.length - 1);
        const second = (first + randomInt(random, 1, balls.length - 1)) % balls.length;
        const kinds = [balls[first], balls[second]];
        return { ...none, kinds, bars: [fitsPair(task.pair, kinds[0], kinds[1]) ? 0 : 1] };
      }
      case 'sure': {
        const kind = worstLuck(task)[n];
        return { ...none, kinds: [kind], bars: [barFor(kind)] };
      }
      case 'spin': {
        const step = randomInt(random, 1, WHEEL_STEPS);
        let from = 0;
        const field = task.widths.findIndex((width) => (from += width) >= step);
        const kind = task.fields[field];
        return { ...none, field, kinds: [kind], bars: [barFor(kind)] };
      }
      case 'faces': {
        const value = randomInt(random, 1, 6);
        const hits = [task.left, task.right].flatMap((set, side) =>
          isFace(set, value) ? [side] : [],
        );
        return { ...none, dice: [value], bars: hits.length ? hits : [2] };
      }
      case 'word':
      case 'more': {
        const kind = pick(random, ballsOf(task.bag));
        return { ...none, kinds: [kind], bars: [barFor(kind)] };
      }
      case 'fill': {
        const { order } = task;
        if (order.is === 'like') return both(none, [order.model, built], order.a);
        const kind = pick(random, ballsOf(built));
        return { ...none, kinds: [kind], bars: [barFor(kind)] };
      }
      case 'bags':
        return both(none, task.bags, task.want);
      case 'wheel': {
        const field = randomInt(random, 0, fields.length - 1);
        return { ...none, field, kinds: [fields[field]], bars: [barFor(fields[field])] };
      }
      case 'dice': {
        const dice = Array.from({ length: task.dice }, () => randomInt(random, 1, 6));
        const sum = dice.reduce((total, value) => total + value, 0);
        return { ...none, dice, bars: [sum === task.left ? 0 : sum === task.right ? 1 : 2] };
      }
      default:
        return none;
    }
  };
  return Array.from({ length: count }, (_, n) => one(n));
}

/** How high each bar is after these draws. */
export function tallyOf(bars: number, draws: readonly Draw[]): readonly number[] {
  const heights = Array.from({ length: bars }, () => 0);
  for (const draw of draws) for (const bar of draw.bars) heights[bar]++;
  return heights;
}

export type DrawLine =
  | 'drawAlways'
  | 'drawNever'
  | 'drawSome'
  | 'drawAllLucky'
  | 'drawNoneLucky'
  | 'drawLikeIt'
  | 'drawEven'
  | 'drawSurprise';
/** What there is to say about the draws: a word, and the two numbers to compare. */
export interface DrawNews {
  readonly line: DrawLine;
  readonly a: number;
  readonly b: number;
}

/** Compares the draws with what the bag says. A surprise is a surprise, never a mistake. */
export function newsOf(
  task: Task,
  draws: readonly Draw[],
  built: Bag = EMPTY_BAG,
): DrawNews | null {
  const all = draws.length;
  if (!all) return null;
  const bars = barsOf(task, built);
  const heights = tallyOf(bars.length, draws);
  const of = (kind: Kind) => heights[bars.findIndex((bar) => bar.kind === kind)] ?? 0;
  const word = (hits: number, truth: Word): DrawNews => {
    const line: DrawLine =
      truth === 'certain'
        ? 'drawAlways'
        : truth === 'impossible'
          ? 'drawNever'
          : hits === 0
            ? 'drawNoneLucky'
            : hits === all
              ? 'drawAllLucky'
              : 'drawSome';
    return { line, a: hits, b: all };
  };
  /** Two chances, `ahead` when the first one is the greater. */
  const compare = (a: number, b: number, ahead: boolean): DrawNews => {
    // One in five of these two apart is still what chance does all the time. Other draws (most
    // sums of two dice) do not count here: 7 and 1 are never "about the same".
    const even = Math.abs(a - b) <= Math.max(2, (a + b) * 0.2);
    if (ahead) return { line: a > b ? 'drawLikeIt' : 'drawSurprise', a, b };
    return { line: even ? 'drawEven' : 'drawSurprise', a, b };
  };
  const sides = (answer: Side, a: number, b: number): DrawNews =>
    answer === 'right' ? compare(b, a, true) : compare(a, b, answer === 'left');
  switch (task.kind) {
    case 'word': {
      const hits = draws.filter((draw) => fulfils(task.wish, draw.kinds[0])).length;
      return word(hits, wordFor(task.bag, task.wish));
    }
    case 'pair':
      return word(heights[0], pairWord(task));
    case 'more':
    case 'spin':
      return sides(answerOf(task) as Side, of(task.left), of(task.right));
    case 'bags':
    case 'faces':
    case 'dice':
      return sides(answerOf(task) as Side, heights[0], heights[1]);
    case 'fill':
    case 'wheel': {
      const { order } = task;
      switch (order.is) {
        case 'certain':
        case 'impossible':
          return word(of(order.a), order.is);
        case 'more':
        case 'likely':
          return compare(of(order.a), of(order.b), true);
        case 'most':
          return compare(of(order.a), Math.max(...order.others.map(of)), true);
        case 'same': {
          const counts = order.kinds.map(of);
          return compare(Math.max(...counts), Math.min(...counts), false);
        }
        case 'like':
          return compare(heights[0], heights[1], false);
      }
    }
  }
  return null;
}

// ---- A round ------------------------------------------------------------------------------------------

/** The turns of a round, how each is made, and for each: null, or the turn it is the second chance for. */
export interface RoundPlan {
  readonly tasks: readonly Task[];
  readonly recipes: readonly Recipe[];
  readonly comebackOf: readonly (number | null)[];
}
export const MAX_COMEBACKS = 2;

/** Makes a task whose key is not in `used`, as far as the recipe has that many. */
function fresh(recipe: Recipe, used: readonly Task[], random: Random): Task {
  const keys = new Set(used.map(taskKey));
  let task = makeTask(recipe, random);
  for (let tries = 0; tries < 60 && keys.has(taskKey(task)); tries++)
    task = makeTask(recipe, random);
  return task;
}

export function createRound(stage: FairStage, random: Random = Math.random): RoundPlan {
  const last = stage.turns.length - 1;
  const recipes = stage.mixed
    ? [...shuffle(random, stage.turns.slice(0, last)), stage.turns[last]]
    : stage.turns;
  const tasks: Task[] = [];
  for (const recipe of recipes) tasks.push(fresh(recipe, tasks, random));
  return { tasks, recipes, comebackOf: tasks.map(() => null) };
}

/**
 * Brings the kind of turn at `index` back once, with other balls or parts, just before the big
 * wish. A second chance does not come back again, and neither does the big wish.
 */
export function withComeback(
  plan: RoundPlan,
  index: number,
  random: Random = Math.random,
): RoundPlan {
  const last = plan.tasks.length - 1;
  const comebacks = plan.comebackOf.filter((of) => of !== null).length;
  if (index >= last || comebacks >= MAX_COMEBACKS) return plan;
  if (plan.comebackOf[index] !== null || plan.comebackOf.includes(index)) return plan;
  const recipe = plan.recipes[index];
  const task = fresh(recipe, plan.tasks, random);
  const before = <T>(list: readonly T[], item: T): readonly T[] => [
    ...list.slice(0, last),
    item,
    list[last],
  ];
  return {
    tasks: before(plan.tasks, task),
    recipes: before(plan.recipes, recipe),
    comebackOf: before(plan.comebackOf, index),
  };
}

// ---- The lantern, points and stars -------------------------------------------------------------------

/** Seconds the lantern burns, for a middling turn. */
export const FAIR_PACES = [
  { id: 'off', label: 'paceOff', base: 0 },
  { id: 'relaxed', label: 'paceRelaxed', base: 50 },
  { id: 'normal', label: 'paceNormal', base: 30 },
  { id: 'fast', label: 'paceFast', base: 18 },
] as const;
export type FairPace = (typeof FAIR_PACES)[number]['id'];

const PACE_SHARE: Readonly<Record<TaskKind, number>> = {
  word: 0.7,
  which: 1,
  pair: 1.1,
  sure: 1.4,
  spin: 1.1,
  faces: 1.1,
  more: 0.7,
  bags: 1,
  fill: 1.4,
  wheel: 1.4,
  dice: 1.1,
  ways: 1,
  count: 1.2,
};
/** Every thing the child has to put together gives the lantern this much more. */
const BUILD_SHARE = 0.35;

export function lanternSeconds(pace: FairPace, task: Task): number {
  const base = FAIR_PACES.find((item) => item.id === pace)?.base ?? 0;
  const builds = task.kind === 'ways' ? allCombos(task).length - task.given.length : 0;
  return Math.round(base * (PACE_SHARE[task.kind] + builds * BUILD_SHARE));
}
export function parseFairPace(value: unknown): FairPace {
  return FAIR_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}

export const POINTS = { guest: 10, firstTry: 10, order: 10, spark: 15 } as const;

export interface Served {
  readonly firstTry: boolean;
  /** Done while the lantern burned: the bonus spark is kept. */
  readonly inTime: boolean;
  /** Found every way in an order, not by luck. */
  readonly ordered: boolean;
  readonly finale: boolean;
}
/** The big wish pays double, but not the bonus spark. What is drawn afterwards never pays. */
export function fairPoints(served: Served): number {
  const guest =
    POINTS.guest + (served.firstTry ? POINTS.firstTry : 0) + (served.ordered ? POINTS.order : 0);
  return guest * (served.finale ? 2 : 1) + (served.inTime ? POINTS.spark : 0);
}

/**
 * Three stars when all but one of the round's guests were served on the first try, two for half
 * of them. A second chance won counts for the turn it came back for. The lantern never takes a
 * star, and neither does a draw.
 */
export function roundStars(firstTries: number, turns: number): 1 | 2 | 3 {
  return firstTries >= turns - 1 ? 3 : firstTries >= Math.ceil(turns / 2) ? 2 : 1;
}
export const isMastered = (stage: FairStage, stars: number): boolean => stars >= stage.masteryStars;
