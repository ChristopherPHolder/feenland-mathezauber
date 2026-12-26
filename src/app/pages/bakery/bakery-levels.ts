import { pick, randomInt, shuffle, type Random } from '../../core/random';
import type { BakeryStage } from './bakery-stages';
// Re-exported for branches opened before core/random existed; import from core/random instead.
export { type Random } from '../../core/random';
// The levels are a file of their own: the menu knows them, the trays come with the game.
export * from './bakery-stages';

/** An order: a tray of `rows` rows with `cols` cookies in each row. */
export interface Fact {
  readonly rows: number;
  readonly cols: number;
  /** What a mouse has eaten out of the tray's corner. */
  readonly bite?: { readonly rows: number; readonly cols: number };
}

export type CutDir = 'rows' | 'cols';

/** Six orders, then the party cake. */
export const ORDERS = 6;
export const ROUND_LENGTH = ORDERS + 1;
/** Three first-try orders in a row light the golden oven: points double until a slip. */
export const GOLDEN_STREAK = 3;

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => from + index);
const table = (rows: number, cols: readonly number[]): Fact[] =>
  cols.map((value) => ({ rows, cols: value }));

/** The hardest facts, for the master baker. */
export const HARD_FACTS: readonly Fact[] = [
  { rows: 6, cols: 7 },
  { rows: 7, cols: 8 },
  { rows: 8, cols: 6 },
  { rows: 7, cols: 7 },
  { rows: 9, cols: 7 },
  { rows: 8, cols: 8 },
  { rows: 6, cols: 9 },
  { rows: 8, cols: 4 },
  { rows: 7, cols: 6 },
  { rows: 9, cols: 8 },
  { rows: 6, cols: 6 },
  { rows: 8, cols: 9 },
  { rows: 7, cols: 4 },
  { rows: 9, cols: 6 },
];

/** Numbers of cookies that fit on a tray in more than one shape, as one of those shapes. */
export const SHAPE_TRAYS: readonly Fact[] = [
  { rows: 3, cols: 4 },
  { rows: 4, cols: 4 },
  { rows: 3, cols: 6 },
  { rows: 4, cols: 5 },
  { rows: 4, cols: 6 },
  { rows: 5, cols: 6 },
  { rows: 4, cols: 9 },
  { rows: 5, cols: 8 },
];

/** Every order the level may ask for, as it lands on the counter. */
export function stagePool(stage: BakeryStage): readonly Fact[] {
  switch (stage.trick) {
    case 'read':
      return range(2, 5).flatMap((rows) => table(rows, [2, 5, 10]));
    case 'turn':
      // Rows of the hard number: turned round, every row is a friendly 2, 5 or 10.
      return [2, 5, 10].flatMap((rows) =>
        table(
          rows,
          range(3, 9).filter((n) => n !== rows),
        ),
      );
    case 'fill':
      // The tables the child has met so far. How many in a row is written on the order.
      return [3, 4, 5, 6, 8].flatMap((cols) =>
        range(3, 10)
          .filter((rows) => rows * cols <= 60)
          .map((rows) => ({ rows, cols })),
      );
    case 'shape':
      return SHAPE_TRAYS;
    case 'fiveSplit':
      return table(7, range(3, 9));
    case 'square':
      return range(2, 9).map((n) => ({ rows: n + 1, cols: n }));
    case 'bite':
      return range(4, 9).flatMap((rows) => table(rows, range(4, 9)));
    case 'tenRows':
      return range(11, 16).flatMap((rows) =>
        table(
          rows,
          range(3, 9).filter((cols) => rows * cols <= 120),
        ),
      );
    case 'cross':
      return range(11, 14).flatMap((rows) => table(rows, range(11, rows)));
    case 'free':
      if (stage.recall) return HARD_FACTS;
      if (stage.look === 'area') return range(3, 10).flatMap((rows) => table(rows, range(3, 10)));
      return [3, 4, 6, 7, 8, 9].flatMap((rows) =>
        table(
          rows,
          range(2, 10).filter((cols) => rows * cols <= 60),
        ),
      );
    default:
      // The levels about one table.
      return table(stage.table, range(stage.stage === 7 ? 3 : 2, 10));
  }
}

export const factKey = (fact: Fact) => `${fact.rows}x${fact.cols}`;
export const sameFact = (a: Fact, b: Fact) =>
  (a.rows === b.rows && a.cols === b.cols) || (a.rows === b.cols && a.cols === b.rows);
/** The full tray, before a mouse was at it. */
export const product = (fact: Fact) => fact.rows * fact.cols;
/** How many cookies there are to sell: the full tray without the bite. */
export const cookies = (fact: Fact) => product(fact) - (fact.bite ? product(fact.bite) : 0);

/** The tray as a sum, the way the shared memory of tricky facts knows it. */
export const factText = (fact: Fact) => `${fact.rows} × ${fact.cols}`;
/** The trays among the facts that are due (`FactMemory.due`), whichever game they slipped in. */
export function dueTrays(due: readonly string[]): readonly Fact[] {
  return due.flatMap((key) => {
    const [rows, cols] = key.split('×').map(Number);
    return rows <= 10 && cols <= 10 ? [{ rows, cols }] : [];
  });
}

/**
 * Six orders and the party cake. Facts the child missed before come back first if they fit the
 * level ("incremental rehearsal": a missed fact between known ones), no fact comes twice, and
 * the cake is the biggest tray left. On the ghost-row levels one order is a ×4 or ×3 tray, which
 * the ghosts turn into a friendly ×5.
 */
export function createRound(
  stage: BakeryStage,
  missed: readonly Fact[] = [],
  random: Random = Math.random,
): Fact[] {
  // A fact and its turnaround are the same cookies: keep one of them.
  const pool = stagePool(stage).filter(
    (fact, index, all) => all.findIndex((other) => sameFact(other, fact)) === index,
  );
  const inPool = (fact: Fact) => pool.find((item) => sameFact(item, fact));
  const back = missed
    .map(inPool)
    .filter((fact): fact is Fact => !!fact)
    .filter((fact, index, all) => all.findIndex((other) => sameFact(other, fact)) === index)
    .slice(0, stage.recall ? ORDERS : 2);
  const rest = shuffle(
    random,
    pool.filter((fact) => !back.some((item) => sameFact(item, fact))),
  );
  // The cake: the biggest tray that is not a returning fact.
  const cake = [...rest].sort((a, b) => product(b) - product(a))[0] ?? back[back.length - 1];
  const fresh = rest.filter((fact) => fact !== cake);
  const orders: Fact[] = fresh.slice(0, ORDERS - back.length);
  // Returning facts sit second and fifth, between new ones (first on the master level).
  back.forEach((fact, index) =>
    orders.splice(stage.recall ? index : Math.min(orders.length, 1 + index * 3), 0, fact),
  );
  while (orders.length < ORDERS) orders.push(fresh[orders.length % Math.max(1, fresh.length)]);
  if (stage.trick === 'ghost' || stage.trick === 'twoLess') {
    // Never a tray of the level's own table turned round.
    const [rows, sides] =
      stage.trick === 'ghost' ? [4, [3, 5, 6, 7, 8, 10]] : [3, [4, 5, 6, 7, 9, 10]];
    orders.splice(3, 1, { rows, cols: pick(random, sides) });
  }
  const turned = (fact: Fact) =>
    ((stage.trick === 'free' && !stage.recall) || stage.trick === 'square') && random() < 0.5
      ? { rows: fact.cols, cols: fact.rows }
      : fact;
  const bitten = (fact: Fact): Fact => {
    if (stage.trick !== 'bite') return fact;
    // Never a whole row or column, and never more than half of the tray's width.
    const rows = randomInt(random, 2, Math.min(3, Math.floor(fact.rows / 2)));
    const cols = randomInt(random, 2, Math.min(4, Math.floor(fact.cols / 2)));
    return { ...fact, bite: { rows, cols } };
  };
  return [...orders, cake].map(turned).map(bitten);
}

/** Puts a missed fact back later in the same round, if a slot before the cake is free to swap. */
export function rehearse(orders: readonly Fact[], index: number, fact: Fact): Fact[] {
  const slot = index + 2;
  if (slot >= ORDERS || orders.slice(index + 1, ORDERS).some((item) => sameFact(item, fact)))
    return [...orders];
  return orders.map((item, at) => (at === slot ? fact : item));
}

/**
 * Seconds on the oven timer for one tray: more for a bigger tray, less without a cut, and least
 * when the tray is meant to come from memory.
 */
export const BAKERY_PACES = [
  { id: 'off', label: 'paceOff', base: 0 },
  { id: 'relaxed', label: 'paceRelaxed', base: 60 },
  { id: 'normal', label: 'paceNormal', base: 40 },
  { id: 'fast', label: 'paceFast', base: 25 },
] as const;

export type BakeryPace = (typeof BAKERY_PACES)[number]['id'];

export function ovenSeconds(
  pace: BakeryPace,
  fact: Fact,
  cut: boolean,
  recall = false,
  steps = 1,
): number {
  const base = BAKERY_PACES.find((item) => item.id === pace)?.base ?? 0;
  if (!base) return 0;
  const size = 0.7 + 0.6 * Math.min(1, product(fact) / 60);
  return Math.round(base * size * (recall ? 0.45 : cut ? 1 : 0.6) * steps);
}

/** How much longer a level's trays take than one cut into two: more pieces, more to work out. */
export function traySteps(stage: BakeryStage): number {
  return stage.trick === 'cross'
    ? 1.8
    : stage.trick === 'bite'
      ? 1.7
      : stage.trick === 'shape'
        ? 1.4
        : 1;
}

export function parseBakeryPace(value: unknown): BakeryPace {
  return BAKERY_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}

/** What one baked tray earned. */
export interface Bake {
  readonly firstTry: boolean;
  readonly trick: boolean;
  /** Said straight from memory, without cutting the tray. */
  readonly memory?: boolean;
  /** Baked before the oven timer ran out. */
  readonly perfect: boolean;
  readonly golden: boolean;
  readonly cake: boolean;
}

export const POINTS = {
  order: 10,
  firstTry: 10,
  trick: 10,
  memory: 20,
  perfect: 15,
  secondWay: 15,
} as const;

/** Points for a tray: the cake and the golden oven double the tray, not the timer bonus. */
export function bakePoints(bake: Bake): number {
  const tray =
    (POINTS.order +
      (bake.firstTry ? POINTS.firstTry : 0) +
      (bake.trick ? POINTS.trick : 0) +
      (bake.memory ? POINTS.memory : 0)) *
    (bake.cake ? 2 : 1) *
    (bake.golden ? 2 : 1);
  return tray + (bake.perfect ? POINTS.perfect : 0);
}

/**
 * Three stars when every tray but one was right first time, two for four of seven. On a recall
 * level only trays said from memory count: cutting still sells, but it is not mastery yet.
 */
export function roundStars(firstTries: number): 1 | 2 | 3 {
  return firstTries >= ROUND_LENGTH - 1 ? 3 : firstTries >= 4 ? 2 : 1;
}

export function isMastered(stage: BakeryStage, stars: number): boolean {
  return stars >= stage.masteryStars;
}
