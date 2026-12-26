import type { MessageKey } from '../../core/messages';
import { stagesFrom } from '../../core/level-cards';
import { scalesLevels } from './scales-cards';
export { scalesLevels, TOTAL_STAGES } from './scales-cards';
import { Dial, eitherPan, fewestWeights, sum, Unit } from './scales-math';
import { pick, randomInt, shuffle, type Random } from '../../core/random';
// Re-exported for branches opened before core/random existed; import from core/random instead.
export { type Random } from '../../core/random';

/** Everything that can sit on a pan or go into the pot. */
export type ItemId =
  | 'pumpkin'
  | 'melon'
  | 'cabbage'
  | 'potatoes'
  | 'cheese'
  | 'flour'
  | 'carrots'
  | 'apples'
  | 'butter'
  | 'berries'
  | 'honey'
  | 'nuts'
  | 'pillow'
  | 'rock'
  | 'salt'
  | 'water'
  | 'milk'
  | 'juice';

export const LIQUIDS: readonly ItemId[] = ['water', 'milk', 'juice'];

/**
 * One thing on a pan: an ingredient, a brass weight, a mystery box whose weight the child
 * works out, or a labelled sack (three sacks of 4 kg for 3 × 4).
 */
export type Load =
  | { readonly kind: 'item'; readonly item: ItemId; readonly amount: number }
  | { readonly kind: 'weight'; readonly amount: number }
  | { readonly kind: 'mystery'; readonly amount: number }
  | { readonly kind: 'sack'; readonly amount: number };

export type Side = 'left' | 'right';

/** Heavier or lighter by the tilt, or a ✓/✗ sentence about two things on the pans. */
export interface CompareTask {
  readonly kind: 'compare';
  readonly unit: 'kg';
  readonly left: Load & { kind: 'item' };
  readonly right: Load & { kind: 'item' };
  readonly ask: 'heavier' | 'lighter' | 'claim';
  /** For a ✓/✗ sentence: "the left one is heavier than the right one". */
  readonly claim: Side;
  /** Weights are written on the things and Bramble holds the beam until the child answers. */
  readonly labelled: boolean;
}

/**
 * Three or four things nobody has weighed: the child puts two at a time on the pans until they know
 * which is the heaviest (or lightest) of all.
 */
export interface OrderTask {
  readonly kind: 'order';
  readonly unit: 'kg';
  readonly things: readonly (Load & { kind: 'item' })[];
  readonly ask: 'heaviest' | 'lightest';
}

/** One of `item` weighs as much as `count` of `as`. */
export interface TradeFact {
  readonly item: ItemId;
  readonly count: number;
  readonly as: ItemId;
}

/** The child taps weights onto one pan until both sides weigh the same. */
export interface BalanceTask {
  readonly kind: 'balance';
  readonly unit: Unit;
  readonly left: readonly Load[];
  readonly right: readonly Load[];
  /** The pan the child's weights go on. */
  readonly side: Side;
  /** The weights on offer, biggest first; there are always as many of each as needed. */
  readonly sizes: readonly number[];
  /** What the child must add to make it level. Never shown. */
  readonly need: number;
  /** What goes into the pot once it is level. */
  readonly item: ItemId;
  /** Both pans hold weights and the sum is written as an equation, 7 + □ = 4 + 5. */
  readonly equation: boolean;
  /** Parts of a kilogram stand on the food (¾ kg) or on the weights (½ kg); the rest is grams. */
  readonly parts?: 'food' | 'weights';
  /** There are no weights, only honey jars: what each big thing weighs in smaller ones. */
  readonly trade?: readonly TradeFact[];
  /** Each weight is there once and may lie on either pan. */
  readonly either?: boolean;
}

/** A mystery box (or a few of the same) sits on a pan: the child types what one weighs. */
export interface MissingTask {
  readonly kind: 'missing';
  readonly unit: 'kg' | 'dag';
  readonly left: readonly Load[];
  readonly right: readonly Load[];
  readonly answer: number;
}

/** The item sits on a kitchen scale: the child reads the needle and types the amount. */
export interface DialTask {
  readonly kind: 'dial';
  readonly unit: 'kg' | 'g';
  readonly dial: Dial;
  readonly amount: number;
  readonly item: ItemId;
}

/**
 * A measuring jug with marks up its side: the child reads how much is in it or, when there is a
 * `target` line, how much still has to go in.
 */
export interface JugTask {
  readonly kind: 'jug';
  readonly unit: 'ml';
  readonly dial: Dial;
  readonly amount: number;
  readonly target: number | null;
  readonly item: ItemId;
}

/** Pour from the jugs to fill the pot up to the line. Amounts are in millilitres. */
export interface PourTask {
  readonly kind: 'pour';
  readonly unit: 'l' | 'ml';
  readonly target: number;
  readonly jugs: readonly number[];
  /** How much the pot holds, for drawing its line and water. */
  readonly capacity: number;
  readonly item: ItemId;
}

export type Task =
  | CompareTask
  | OrderTask
  | BalanceTask
  | MissingTask
  | DialTask
  | JugTask
  | PourTask;
export type TaskKind = Task['kind'];

export interface ScalesStage {
  readonly stage: number;
  readonly group: MessageKey;
  /** The worked example on the level card and the hub card. */
  readonly example: string;
  readonly masteryStars: 2 | 3;
  /** Makes recipe line `index` (the last one is the feast dish). */
  readonly make: (random: Random, index: number) => Task;
  /** A harder feast dish for a child who already has three stars on this level. */
  readonly master?: (random: Random) => Task;
}

/** Six recipe lines, then the feast dish. */
export const LINES = 6;
export const ROUND_LENGTH = LINES + 1;
/** Three first-try lines in a row make the pot glow gold: points double until a slip. */
export const HEARTY_STREAK = 3;
/** The most weights a pan holds, and the most pours into the pot. */
export const MAX_PIECES = 12;

const weight = (amount: number): Load => ({ kind: 'weight', amount });
const mystery = (amount: number): Load => ({ kind: 'mystery', amount });
const item = (id: ItemId, amount: number) => ({ kind: 'item' as const, item: id, amount });

// ---- Heavier or lighter ------------------------------------------------------------------------

/** Things to compare, with what they really weigh: big is not always heavy. */
const COMPARE_ITEMS: readonly { readonly item: ItemId; readonly kg: number }[] = [
  { item: 'pillow', kg: 1 },
  { item: 'honey', kg: 2 },
  { item: 'cabbage', kg: 3 },
  { item: 'melon', kg: 4 },
  { item: 'cheese', kg: 5 },
  { item: 'rock', kg: 7 },
  { item: 'pumpkin', kg: 9 },
];
/** Big but light against small but heavy, for the feast's tricky sentence. */
const SURPRISES: readonly [ItemId, ItemId][] = [
  ['pillow', 'rock'],
  ['pillow', 'honey'],
  ['cabbage', 'rock'],
];
const SACKS: readonly ItemId[] = ['flour', 'potatoes', 'apples', 'carrots'];

function compareTask(random: Random, index: number): CompareTask {
  const feast = index === LINES;
  const labelled = index === 4 || index === 5;
  const asks = ['heavier', 'heavier', 'lighter', 'claim', 'heavier', 'lighter', 'claim'] as const;
  const ask = asks[index] ?? 'heavier';
  let left: CompareTask['left'];
  let right: CompareTask['right'];
  if (labelled) {
    const [a, b] = shuffle(random, SACKS);
    const first = randomInt(random, 2, 19);
    let second = randomInt(random, 2, 19);
    while (second === first) second = randomInt(random, 2, 19);
    left = item(a, first);
    right = item(b, second);
  } else if (feast) {
    const [light, heavy] = pick(random, SURPRISES);
    const kg = (id: ItemId) => COMPARE_ITEMS.find((entry) => entry.item === id)!.kg;
    [left, right] =
      random() < 0.5
        ? [item(light, kg(light)), item(heavy, kg(heavy))]
        : [item(heavy, kg(heavy)), item(light, kg(light))];
  } else {
    const [a, b] = shuffle(random, COMPARE_ITEMS);
    left = item(a.item, a.kg);
    right = item(b.item, b.kg);
  }
  return {
    kind: 'compare',
    unit: 'kg',
    left,
    right,
    ask,
    claim: random() < 0.5 ? 'left' : 'right',
    labelled,
  };
}

/** The side a compare task wants tapped, or whether its sentence is true. */
export function compareAnswer(task: CompareTask): Side | 'yes' | 'no' {
  const heavier: Side = task.left.amount > task.right.amount ? 'left' : 'right';
  const lighter: Side = heavier === 'left' ? 'right' : 'left';
  if (task.ask === 'heavier') return heavier;
  if (task.ask === 'lighter') return lighter;
  return task.claim === heavier ? 'yes' : 'no';
}

/** Three things, then four; the feast hides the lightest in something big. */
function orderTask(random: Random, index: number): OrderTask {
  const count = index < 3 ? 3 : 4;
  const ask = index === 0 || (index < LINES && index % 2 === 0) ? 'heaviest' : 'lightest';
  for (;;) {
    const things = shuffle(random, COMPARE_ITEMS).slice(0, count);
    if (index === LINES && !(['pillow', 'rock'] as const).every((id) => has(things, id))) continue;
    return { kind: 'order', unit: 'kg', things: things.map((one) => item(one.item, one.kg)), ask };
  }
}
const has = (things: readonly { readonly item: ItemId }[], id: ItemId) =>
  things.some((thing) => thing.item === id);

/** Which of the things an order task wants, by index. */
export function orderAnswer(task: OrderTask): number {
  const amounts = task.things.map((thing) => thing.amount);
  return amounts.indexOf((task.ask === 'heaviest' ? Math.max : Math.min)(...amounts));
}

// ---- Balancing with weights ---------------------------------------------------------------------

const KG_ITEMS: readonly ItemId[] = ['pumpkin', 'melon', 'potatoes', 'cheese', 'flour', 'cabbage'];
/** Light things, weighed in dekagrams. */
const DEKA_ITEMS: readonly ItemId[] = ['butter', 'berries', 'honey', 'nuts', 'carrots', 'apples'];
const GRAM_ITEMS: readonly ItemId[] = ['butter', 'berries', 'honey', 'nuts', 'flour', 'apples'];

function itemBalance(
  unit: Unit,
  sizes: readonly number[],
  need: number,
  id: ItemId,
  side: Side = 'right',
): BalanceTask {
  const pan = [item(id, need)];
  return {
    kind: 'balance',
    unit,
    left: side === 'right' ? pan : [],
    right: side === 'right' ? [] : pan,
    side,
    sizes,
    need,
    item: id,
    equation: false,
  };
}

const BLOCKS = [5, 1] as const;
const KILOS = [10, 5, 2, 1] as const;
const GRAMS = [500, 200, 100] as const;
const EQUATION_SIZES = [5, 2, 1] as const;
/** The book's weight set (p. 145). A kilogram is 100 dag. */
const DEKAS = [50, 20, 10, 5, 2, 1] as const;
const KILO = 100;

function blockTask(random: Random, index: number): BalanceTask {
  const need =
    index === LINES ? randomInt(random, 16, 20) : randomInt(random, 4 + index, 9 + index * 2);
  return itemBalance('block', BLOCKS, need, pick(random, KG_ITEMS));
}

function kiloTask(random: Random, index: number): BalanceTask {
  const need =
    index === LINES ? randomInt(random, 21, 30) : randomInt(random, 3 + index, 9 + index * 2);
  return itemBalance('kg', KILOS, need, pick(random, KG_ITEMS), random() < 0.3 ? 'left' : 'right');
}

function gramTask(random: Random, index: number): BalanceTask {
  const need =
    index === LINES
      ? pick(random, [1100, 1200, 1300, 1400, 1500])
      : index === 3
        ? 1000
        : randomInt(random, 2, 9) * 100;
  return itemBalance('g', GRAMS, need, pick(random, GRAM_ITEMS));
}

const QUARTERS = [1000, 500, 250] as const;

/** ¾ kg with weights in grams; then the food says 1250 g and the weights say ¼, ½ and 1 kg. */
function partsTask(random: Random, index: number): BalanceTask {
  const [from, to] =
    index === LINES ? [13, 15] : index < 2 ? [1, 6] : index < 4 ? [5, 11] : [2, 11];
  let quarters = randomInt(random, from, to);
  while (quarters % 4 === 0) quarters = randomInt(random, from, to);
  return {
    ...itemBalance('g', QUARTERS, quarters * 250, pick(random, GRAM_ITEMS)),
    parts: index === 4 || index === 5 ? 'weights' : 'food',
  };
}

const BIG_THINGS: readonly ItemId[] = ['pumpkin', 'potatoes', 'flour'];
const MIDDLE_THINGS: readonly ItemId[] = ['melon', 'cheese', 'cabbage'];
const SMALL_THINGS: readonly ItemId[] = ['honey', 'butter', 'salt'];

/**
 * One pumpkin weighs three honey jars, so how many jars level two pumpkins? Later some jars already
 * stand beside them, and in the end the pumpkin is told in melons and the melon in jars.
 */
function tradeTask(random: Random, index: number): BalanceTask {
  const [big, middle, small] = [BIG_THINGS, MIDDLE_THINGS, SMALL_THINGS].map((things) =>
    pick(random, things),
  );
  let trade: TradeFact[];
  let pan: Load[];
  if (index >= 4) {
    const a = randomInt(random, 2, 3);
    const b = randomInt(random, 2, a === 2 ? 4 : 3);
    trade = [
      { item: big, count: a, as: middle },
      { item: middle, count: b, as: small },
    ];
    pan = [item(big, a * b), ...(index === LINES ? [item(middle, b)] : [])];
  } else {
    const bigs = randomInt(random, 2, 3);
    const each = randomInt(random, 2, bigs === 2 ? 4 : 3);
    trade = [{ item: big, count: each, as: small }];
    const beside = index < 2 ? 0 : randomInt(random, 1, 2);
    pan = [
      ...Array.from({ length: bigs }, () => item(big, each)),
      ...Array.from({ length: beside }, () => item(small, 1)),
    ];
  }
  return {
    kind: 'balance',
    unit: 'thing',
    left: pan,
    right: [],
    side: 'right',
    sizes: [1],
    need: sum(pan.map((load) => load.amount)),
    item: big,
    equation: false,
    trade,
  };
}

/** Bramble's few weights, one of each, for the level where they may lie on either pan. */
const FEW_WEIGHTS: Readonly<Record<2 | 3 | 4, readonly (readonly number[])[]>> = {
  2: [
    [3, 1],
    [5, 1],
    [5, 2],
    [10, 2],
    [10, 1],
    [9, 3],
  ],
  3: [
    [9, 3, 1],
    [10, 5, 2],
    [10, 5, 1],
    [10, 3, 1],
  ],
  4: [[27, 9, 3, 1]],
};

/** 2 kg = 3 kg − 1 kg: no pile on the empty pan alone can level it. */
function eitherTask(random: Random, index: number): BalanceTask {
  const count = index === LINES ? 4 : index < 2 ? 2 : 3;
  const pieces = index === 2 || index === 3 ? 2 : count;
  for (;;) {
    const sizes = pick(random, FEW_WEIGHTS[count]);
    const need = randomInt(random, 1, sum(sizes));
    const way = eitherPan(need, sizes);
    if (!way?.across.length || way.mine.length + way.across.length !== pieces) continue;
    if (onOnePan(need, sizes)) continue;
    const side = random() < 0.3 ? 'left' : 'right';
    return { ...itemBalance('kg', sizes, need, pick(random, KG_ITEMS), side), either: true };
  }
}

/** Whether some of these weights, each used once, make `need` on one pan alone. */
export function onOnePan(need: number, sizes: readonly number[]): boolean {
  if (!sizes.length) return need === 0;
  const [first, ...rest] = sizes;
  return onOnePan(need, rest) || onOnePan(need - first, rest);
}

/** 82 dag = 50 + 20 + 10 + 2: whole tens first, one line a whole kilogram, then any number. */
function dekaTask(random: Random, index: number): BalanceTask {
  const lay = (need: number) => itemBalance('dag', DEKAS, need, pick(random, DEKA_ITEMS));
  if (index === 0) return lay(randomInt(random, 2, 9) * 10);
  if (index === 3) return lay(KILO);
  if (index < 3) return lay(randomInt(random, 11, 49));
  for (;;) {
    const need = randomInt(random, 51, 99);
    // The feast dish takes five weights or more.
    if (index < LINES || fewestWeights(need, DEKAS)!.length >= 5) return lay(need);
  }
}

/** 72 dag + □ = 1 kg: tens, then fives, then any number, and two weights for the feast. */
function fillTask(random: Random, index: number): BalanceTask {
  const parts =
    index === LINES
      ? [randomInt(random, 2, 5) * 10, randomInt(random, 1, 3) * 10 + randomInt(random, 1, 9)]
      : index < 2
        ? [randomInt(random, 1, 9) * 10]
        : index < 4
          ? [randomInt(random, 2, 18) * 5]
          : [randomInt(random, 21, 89)];
  const fixed = parts.map(weight);
  const side: Side = random() < 0.65 ? 'left' : 'right';
  const kilo = [weight(KILO)];
  return {
    kind: 'balance',
    unit: 'dag',
    left: side === 'left' ? fixed : kilo,
    right: side === 'left' ? kilo : fixed,
    side,
    sizes: DEKAS,
    need: KILO - sum(parts),
    item: 'salt',
    equation: true,
  };
}

/** 7 + □ = 4 + 5: weights on both pans, the child fills the gap on one side. */
function equationTask(random: Random, index: number): BalanceTask {
  const top = index === LINES ? 20 : 12 + index;
  for (;;) {
    const b = randomInt(random, 2, 9);
    const c = randomInt(random, 2, Math.min(9, top - b));
    const whole = b + c;
    const a = randomInt(random, 1, whole - 1);
    const need = whole - a;
    if (need > 9) continue;
    // Either 7 + □ = 4 + 5, or 4 + 5 = 7 + □ with the gap on the right pan.
    const side: Side = random() < 0.65 ? 'left' : 'right';
    const fixed = [weight(a)];
    const other = [weight(b), weight(c)];
    return {
      kind: 'balance',
      unit: 'kg',
      left: side === 'left' ? fixed : other,
      right: side === 'left' ? other : fixed,
      side,
      sizes: EQUATION_SIZES,
      need,
      item: 'salt',
      equation: true,
    };
  }
}

// ---- Mystery boxes -------------------------------------------------------------------------------

function missingTask(random: Random, index: number): MissingTask {
  const form = index === LINES ? 2 : index % 4;
  for (;;) {
    let left: Load[];
    let right: Load[];
    let answer: number;
    if (form === 0) {
      // □ + 6 = 15
      const whole = randomInt(random, 8, 20);
      const a = randomInt(random, 2, whole - 2);
      answer = whole - a;
      left = [mystery(answer), weight(a)];
      right = [weight(whole)];
    } else if (form === 1) {
      // 6 + □ = 4 + 9
      const b = randomInt(random, 3, 10);
      const c = randomInt(random, 2, 10);
      const a = randomInt(random, 1, b + c - 1);
      answer = b + c - a;
      left = [weight(a), mystery(answer)];
      right = [weight(b), weight(c)];
    } else if (form === 2) {
      // 3 + 5 + □ = 12 + 2
      const c = randomInt(random, 8, 14);
      const d = randomInt(random, 1, 20 - c);
      const a = randomInt(random, 1, 6);
      const b = randomInt(random, 1, 6);
      answer = c + d - a - b;
      left = [weight(a), weight(b), mystery(answer)];
      right = [weight(c), weight(d)];
    } else {
      // Two boxes that weigh the same: □ + □ = 14
      answer = randomInt(random, 3, 10);
      left = [mystery(answer), mystery(answer)];
      right = [weight(answer * 2)];
    }
    if (answer < 1 || answer > 15 || sum([...left, ...right].map((l) => l.amount)) > 40) continue;
    return random() < 0.4
      ? { kind: 'missing', unit: 'kg', left: right, right: left, answer }
      : { kind: 'missing', unit: 'kg', left, right, answer };
  }
}

/** 3 × 4 = □ + 2: three sacks of 4 kg against a box and a weight. */
function timesTask(random: Random, index: number): MissingTask {
  const n = randomInt(random, 2, index === LINES ? 5 : 4);
  const m = randomInt(random, 2, index === LINES ? 6 : 5);
  const sacks: Load[] = Array.from({ length: n }, () => ({ kind: 'sack', amount: m }) as const);
  if (index === LINES) {
    // The feast turns it round: 3 × □ = 12, three boxes against one weight.
    return {
      kind: 'missing',
      unit: 'kg',
      left: Array.from({ length: n }, () => mystery(m)),
      right: [weight(n * m)],
      answer: m,
    };
  }
  const c = randomInt(random, 1, Math.min(9, n * m - 1));
  return {
    kind: 'missing',
    unit: 'kg',
    left: sacks,
    right: [mystery(n * m - c), weight(c)],
    answer: n * m - c,
  };
}

/**
 * The recipe card in dekagrams (book pp. 147–148): how heavy is one of several equal boxes, twice
 * the recipe, and what is left of a kilogram. The feast puts two of them together.
 */
function dekaRecipeTask(random: Random, index: number): MissingTask {
  const line = (left: readonly Load[], right: readonly Load[], answer: number): MissingTask => ({
    kind: 'missing',
    unit: 'dag',
    left,
    right,
    answer,
  });
  const same = (count: number, load: Load) => Array.from({ length: count }, () => load);
  if (index === LINES) {
    // □ + □ + 40 dag = 1 kg
    const rest = randomInt(random, 1, 4) * 20;
    const box = (KILO - rest) / 2;
    return line([...same(2, mystery(box)), weight(rest)], [weight(KILO)], box);
  }
  switch (index % 3) {
    case 0: {
      // □ + □ + □ + □ = 12 dag
      const count = randomInt(random, 2, 5);
      const box = randomInt(random, 2, index ? 9 : 5);
      return line(same(count, mystery(box)), [weight(count * box)], box);
    }
    case 1: {
      // Twice the recipe: 24 dag + 24 dag = □
      // Doubling never crosses a ten: the book does that a chapter later.
      const pack = randomInt(random, 1, index > 1 ? 4 : 2) * 10 + randomInt(random, 0, 4);
      return line(same(2, { kind: 'sack', amount: pack }), [mystery(pack * 2)], pack * 2);
    }
    default: {
      // □ + 40 dag = 1 kg
      const used = index > 2 ? randomInt(random, 21, 79) : randomInt(random, 2, 8) * 10;
      return line([mystery(KILO - used), weight(used)], [weight(KILO)], KILO - used);
    }
  }
}

// ---- Reading a dial ------------------------------------------------------------------------------

const KG_DIALS: readonly Dial[] = [
  { max: 10, step: 1, label: 5 },
  { max: 10, step: 1, label: 2 },
  { max: 20, step: 1, label: 5 },
  { max: 20, step: 2, label: 10 },
];
/** Easiest first: 100 g steps numbered two ways, then 50 g steps, then quarters of a kilo. */
const GRAM_DIALS: readonly Dial[] = [
  { max: 1000, step: 100, label: 500 },
  { max: 1000, step: 100, label: 200 },
  { max: 500, step: 50, label: 100 },
  { max: 1000, step: 50, label: 250 },
];

/** A needle on a mark, and never on a written number, so the child counts marks. */
function dialValue(random: Random, dial: Dial): number {
  const marks = dial.max / dial.step;
  for (;;) {
    const value = randomInt(random, 1, marks - 1) * dial.step;
    if (value % dial.label !== 0) return value;
  }
}

function kiloDial(random: Random, index: number): DialTask {
  const dial = index === LINES ? KG_DIALS[3] : KG_DIALS[Math.min(3, Math.floor(index / 2))];
  return {
    kind: 'dial',
    unit: 'kg',
    dial,
    amount: dialValue(random, dial),
    item: pick(random, KG_ITEMS),
  };
}

/** The master scales for three-star players: only the big numbers are written. */
const MASTER_DIALS = {
  kg: { max: 50, step: 5, label: 25 },
  g: { max: 2000, step: 200, label: 1000 },
} as const satisfies Record<'kg' | 'g', Dial>;

function masterDial(unit: 'kg' | 'g') {
  return (random: Random): DialTask => ({
    kind: 'dial',
    unit,
    dial: MASTER_DIALS[unit],
    amount: dialValue(random, MASTER_DIALS[unit]),
    item: pick(random, unit === 'kg' ? KG_ITEMS : GRAM_ITEMS),
  });
}

function gramDial(random: Random, index: number): DialTask {
  const dial =
    index === LINES
      ? { max: 2000, step: 100, label: 500 }
      : GRAM_DIALS[Math.min(3, Math.floor((index + 1) / 2))];
  return {
    kind: 'dial',
    unit: 'g',
    dial,
    amount: dialValue(random, dial),
    item: pick(random, GRAM_ITEMS),
  };
}

// ---- Pouring -------------------------------------------------------------------------------------

const potFor = (target: number) => Math.max(2000, Math.ceil((target + 600) / 1000) * 1000);

function litreTask(random: Random, index: number): PourTask {
  // Eight amounts for six lines, so a missed line can come back with a new one.
  const target = index === LINES ? pick(random, [3500, 4500]) : randomInt(random, 1, 8) * 500;
  return {
    kind: 'pour',
    unit: 'l',
    target,
    jugs: [1000, 500],
    capacity: potFor(target),
    item: pick(random, LIQUIDS),
  };
}

function millilitreTask(random: Random, index: number): PourTask {
  const target = index === LINES ? randomInt(random, 9, 12) * 250 : randomInt(random, 1, 8) * 250;
  return {
    kind: 'pour',
    unit: 'ml',
    target,
    jugs: [1000, 500, 250],
    capacity: potFor(target),
    item: pick(random, LIQUIDS),
  };
}

/** Easiest first: 100 ml marks numbered two ways, then 50 ml marks, then up to two litres. */
const JUG_SCALES: readonly Dial[] = [
  { max: 1000, step: 100, label: 200 },
  { max: 1000, step: 100, label: 500 },
  { max: 500, step: 50, label: 100 },
  { max: 1000, step: 50, label: 250 },
  { max: 2000, step: 100, label: 500 },
];

/** How much is in the jug; on every second line and the feast, how much is missing to the line. */
function jugTask(random: Random, index: number): JugTask {
  const dial = JUG_SCALES[index === LINES ? 4 : [0, 1, 0, 2, 1, 3][index]];
  const missing = index === LINES || index === 2 || index === 4;
  let amount = dialValue(random, dial);
  let target: number | null = null;
  if (missing) {
    const top = dial.max / dial.step;
    while (amount > dial.max - 2 * dial.step) amount = dialValue(random, dial);
    target = randomInt(random, amount / dial.step + 2, top) * dial.step;
  }
  // Milk is as pale as the glass, so nobody would see how high it stands.
  const liquid = pick(random, ['water', 'juice'] as const);
  return { kind: 'jug', unit: 'ml', dial, amount, target, item: liquid };
}

/** What the child types for a jug: what is in it, or what is missing up to the line. */
export const jugAnswer = (task: JugTask) =>
  task.target === null ? task.amount : task.target - task.amount;

// ---- The levels -----------------------------------------------------------------------------------

const MIXED = [
  kiloTask,
  kiloDial,
  gramTask,
  gramDial,
  equationTask,
  missingTask,
  timesTask,
  litreTask,
  millilitreTask,
  partsTask,
  tradeTask,
  jugTask,
];

export const scalesStages = stagesFrom<ScalesStage>(scalesLevels, [
  {
    stage: 1,
    masteryStars: 2,
    make: compareTask,
  },
  {
    stage: 2,
    masteryStars: 2,
    make: blockTask,
  },
  { stage: 3, masteryStars: 2, make: kiloTask },
  {
    stage: 4,
    masteryStars: 2,
    make: kiloDial,
    master: masterDial('kg'),
  },
  { stage: 5, masteryStars: 2, make: gramTask },
  {
    stage: 6,
    masteryStars: 2,
    make: gramDial,
    master: masterDial('g'),
  },
  {
    stage: 7,
    masteryStars: 2,
    make: equationTask,
  },
  { stage: 8, masteryStars: 2, make: missingTask },
  { stage: 9, masteryStars: 2, make: timesTask },
  { stage: 10, masteryStars: 2, make: litreTask },
  {
    stage: 11,
    masteryStars: 2,
    make: millilitreTask,
  },
  {
    stage: 12,
    masteryStars: 3,
    make: (random, index) =>
      index === LINES ? kiloTask(random, LINES) : pick(random, MIXED)(random, index),
  },
  {
    stage: 13,
    masteryStars: 2,
    make: dekaTask,
  },
  {
    stage: 14,
    masteryStars: 2,
    make: fillTask,
  },
  {
    stage: 15,
    masteryStars: 2,
    make: dekaRecipeTask,
  },
  { stage: 16, masteryStars: 2, make: orderTask },
  { stage: 17, masteryStars: 2, make: partsTask },
  { stage: 18, masteryStars: 2, make: tradeTask },
  { stage: 19, masteryStars: 2, make: jugTask },
  { stage: 20, masteryStars: 2, make: eitherTask },
]);

export function scalesStage(id: string | null | undefined): ScalesStage | undefined {
  const match = /^scales-([1-9]\d*)$/.exec(id ?? '');
  return match ? scalesStages.find((stage) => stage.stage === Number(match[1])) : undefined;
}

export function scalesPosition(stage: ScalesStage): number {
  return scalesStages.indexOf(stage) + 1;
}

/** Tells two tasks apart, so a round never asks the same line twice. */
export function taskKey(task: Task): string {
  switch (task.kind) {
    case 'compare':
      return `c:${task.left.item}${task.left.amount}:${task.right.item}${task.right.amount}:${task.ask}`;
    case 'order':
      return `o:${task.ask}:${task.things
        .map((thing) => thing.item)
        .sort()
        .join('+')}`;
    case 'jug':
      return `j:${task.dial.max}/${task.dial.step}:${task.amount}>${task.target ?? ''}`;
    case 'balance':
      if (task.trade)
        return `t:${task.left.map((l) => (l.kind === 'item' ? l.item + l.amount : '')).join('+')}`;
      if (task.either) return `e:${task.need}:${task.sizes.join()}`;
      if (task.parts) return `q:${task.parts}:${task.need}`;
      return `b:${task.left.map((l) => l.amount).join('+')}=${task.right.map((l) => l.amount).join('+')}`;
    case 'missing':
      return `${task.kind[0]}:${task.left.map((l) => l.amount).join('+')}=${task.right.map((l) => l.amount).join('+')}`;
    case 'dial':
      return `d:${task.dial.max}/${task.dial.step}:${task.amount}`;
    case 'pour':
      return `p:${task.target}`;
  }
}

/**
 * Six recipe lines and the feast dish, none asked twice. With `master` (three stars on this
 * level before), a level that has one serves its harder feast dish.
 */
export function createRound(
  stage: ScalesStage,
  random: Random = Math.random,
  master = false,
): Task[] {
  const tasks: Task[] = [];
  const keys = new Set<string>();
  const make = (index: number) =>
    index === LINES && master && stage.master ? stage.master(random) : stage.make(random, index);
  for (let index = 0; index < ROUND_LENGTH; index++) {
    let task = make(index);
    for (let tries = 0; tries < 30 && keys.has(taskKey(task)); tries++) task = make(index);
    keys.add(taskKey(task));
    tasks.push(task);
  }
  return tasks;
}

/** Whether two tasks practise the same thing: made by the same kind of line, numbers aside. */
export function sameKind(a: Task, b: Task): boolean {
  if (a.kind !== b.kind || a.unit !== b.unit) return false;
  switch (a.kind) {
    case 'compare':
      return b.kind === 'compare' && a.ask === b.ask && a.labelled === b.labelled;
    case 'balance':
      return (
        b.kind === 'balance' &&
        a.equation === b.equation &&
        a.parts === b.parts &&
        a.trade?.length === b.trade?.length &&
        a.either === b.either &&
        (!a.either || a.sizes.length === b.sizes.length)
      );
    case 'order':
      return b.kind === 'order' && a.ask === b.ask && a.things.length === b.things.length;
    case 'jug':
      return (
        b.kind === 'jug' &&
        (a.target === null) === (b.target === null) &&
        a.dial.label === b.dial.label &&
        a.dial.step === b.dial.step
      );
    case 'missing': {
      const sacks = (task: Task) =>
        task.kind === 'missing' && [...task.left, ...task.right].some((l) => l.kind === 'sack');
      return sacks(a) === sacks(b);
    }
    case 'dial':
      return b.kind === 'dial' && a.dial.label === b.dial.label && a.dial.step === b.dial.step;
    default:
      return true;
  }
}

/**
 * A missed line coming back: a fresh line of the same kind as `missed` (made as line `index`
 * of the round, so it is as hard as the one missed), with numbers the round has not used.
 * Null when no such line turns up.
 */
export function againTask(
  stage: ScalesStage,
  missed: Task,
  index: number,
  used: readonly Task[],
  random: Random = Math.random,
): Task | null {
  const keys = new Set(used.map(taskKey));
  for (let tries = 0; tries < 600; tries++) {
    // A line with only one way to ask it (1000 g on level 5) borrows a neighbouring line.
    const line = tries < 300 ? index : Math.max(0, index - 1 - (tries % 2));
    const task = stage.make(random, line);
    if (sameKind(task, missed) && !keys.has(taskKey(task))) return task;
  }
  return null;
}

/**
 * After two slips that read "=" as "the answer comes next": one more line with weights on
 * both sides (7 + □ = 4 + 5, or 6 + □ = 4 + 9 with a box), so the child meets it again.
 */
export function sameSidesTask(
  slipped: Task,
  used: readonly Task[],
  random: Random = Math.random,
): Task | null {
  if (slipped.kind !== 'balance' && slipped.kind !== 'missing') return null;
  const keys = new Set(used.map(taskKey));
  for (let tries = 0; tries < 60; tries++) {
    const deka = slipped.unit === 'dag';
    const task =
      slipped.kind === 'balance'
        ? (deka ? fillTask : equationTask)(random, 2)
        : deka
          ? dekaRecipeTask(random, 5)
          : missingTask(random, 1);
    if (!keys.has(taskKey(task))) return task;
  }
  return null;
}

/** The fewest pieces that make it level, for the fewest-weights bonus; 0 for typed answers. */
export function fewestFor(task: Task): number {
  if (task.kind === 'balance' && task.either) {
    const way = eitherPan(task.need, task.sizes);
    return way ? way.mine.length + way.across.length : 0;
  }
  // Honey jars come one by one, so there is nothing to save.
  if (task.kind === 'balance' && task.trade) return 0;
  if (task.kind === 'balance') return fewestWeights(task.need, task.sizes)?.length ?? 0;
  // Every weighing can rule out one thing.
  if (task.kind === 'order') return task.things.length - 1;
  if (task.kind === 'pour') return fewestWeights(task.target, task.jugs)?.length ?? 0;
  return 0;
}

/** True when a task can be finished with what the scale offers. */
export function solvable(task: Task): boolean {
  switch (task.kind) {
    case 'compare':
      return task.left.amount !== task.right.amount;
    case 'order':
      return new Set(task.things.map((thing) => thing.amount)).size === task.things.length;
    case 'jug':
      return (
        task.amount > 0 &&
        task.amount % task.dial.step === 0 &&
        jugAnswer(task) > 0 &&
        jugAnswer(task) % task.dial.step === 0 &&
        (task.target ?? task.amount) <= task.dial.max
      );
    case 'balance': {
      const way = task.either ? eitherPan(task.need, task.sizes) : null;
      const pieces = way ? [...way.mine, ...way.across] : fewestWeights(task.need, task.sizes);
      const left = sum(task.left.map((l) => l.amount));
      const right = sum(task.right.map((l) => l.amount));
      const gap = task.side === 'left' ? right - left : left - right;
      return !!pieces && pieces.length <= MAX_PIECES && gap === task.need && task.need > 0;
    }
    case 'missing': {
      const side = (loads: readonly Load[]) =>
        sum(loads.map((l) => (l.kind === 'mystery' ? task.answer : l.amount)));
      const boxes = [...task.left, ...task.right].filter((l) => l.kind === 'mystery');
      return (
        boxes.length > 0 &&
        boxes.every((box) => box.amount === task.answer) &&
        side(task.left) === side(task.right) &&
        task.answer > 0
      );
    }
    case 'dial':
      return (
        task.amount > 0 &&
        task.amount < task.dial.max &&
        task.amount % task.dial.step === 0 &&
        task.dial.max % task.dial.step === 0
      );
    case 'pour': {
      const pours = fewestWeights(task.target, task.jugs);
      return !!pours && pours.length <= MAX_PIECES && task.target < task.capacity;
    }
  }
}

// ---- Timer, points and stars ---------------------------------------------------------------------

/** Seconds before the soup bubbles over, per line. */
export const SCALES_PACES = [
  { id: 'off', label: 'paceOff', base: 0 },
  { id: 'relaxed', label: 'paceRelaxed', base: 60 },
  { id: 'normal', label: 'paceNormal', base: 40 },
  { id: 'fast', label: 'paceFast', base: 25 },
] as const;

export type ScalesPace = (typeof SCALES_PACES)[number]['id'];

const PACE_SHARE: Record<TaskKind, number> = {
  compare: 0.5,
  order: 1,
  dial: 0.8,
  jug: 0.9,
  missing: 1,
  balance: 1,
  pour: 1,
};

export function soupSeconds(pace: ScalesPace, kind: TaskKind): number {
  const base = SCALES_PACES.find((item) => item.id === pace)?.base ?? 0;
  return base ? Math.round(base * PACE_SHARE[kind]) : 0;
}

export function parseScalesPace(value: unknown): ScalesPace {
  return SCALES_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}

export interface Cook {
  readonly firstTry: boolean;
  /** Balanced or poured with as few pieces as possible. */
  readonly fewest: boolean;
  /** Done before the soup bubbled over, with the timer on. */
  readonly inTime: boolean;
  readonly hearty: boolean;
  readonly feast: boolean;
}

export const POINTS = { line: 10, firstTry: 10, fewest: 10, inTime: 15 } as const;

/** Points for a line: the hearty pot and the feast double the line, not the timer bonus. */
export function cookPoints(cook: Cook): number {
  const line =
    (POINTS.line + (cook.firstTry ? POINTS.firstTry : 0) + (cook.fewest ? POINTS.fewest : 0)) *
    (cook.feast ? 2 : 1) *
    (cook.hearty ? 2 : 1);
  return line + (cook.inTime ? POINTS.inTime : 0);
}

/** Three stars when all but one line went right first time, two for four of seven. */
export function roundStars(firstTries: number): 1 | 2 | 3 {
  return firstTries >= ROUND_LENGTH - 1 ? 3 : firstTries >= 4 ? 2 : 1;
}

export function isMastered(stage: ScalesStage, stars: number): boolean {
  return stars >= stage.masteryStars;
}
