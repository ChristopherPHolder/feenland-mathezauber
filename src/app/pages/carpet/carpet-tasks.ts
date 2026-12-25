import { pick, randomInt, shuffle, type Random } from '../../core/random';
import type { CarpetStage, Recipe, Span, TaskKind } from './carpet-levels';

/** A piece of carpet: strips side by side, with this many knots in each. */
export interface Patch {
  readonly strips: number;
  readonly knots: number;
}
/** Two pieces to choose from. */
export type Pair = readonly [Patch, Patch];

/** A carpet on the frame, and what is asked about it. */
export interface Task extends Patch {
  readonly kind: TaskKind;
  /** `pair`: three pairs of pieces, one of which makes the carpet. */
  readonly pairs?: readonly Pair[];
}

const int = (random: Random, [from, to]: Span) => randomInt(random, from, to);
export const knotsIn = ({ strips, knots }: Patch): number => strips * knots;

// ---- Making a turn ----------------------------------------------------------------------------

/** Whether two pieces lie side by side as this carpet, with no gap and nothing left over. */
export const makes = ([a, b]: Pair, { strips, knots }: Patch): boolean =>
  a.strips + b.strips === strips && a.knots === knots && b.knots === knots;

/** The right pair and two that are nearly right, each with a slip children really make. */
function pairsFor({ strips, knots }: Patch, random: Random): readonly Pair[] {
  // Mostly at the ten, now and then in the middle: the ten alone is no proof.
  const at = strips % 2 === 0 && random() < 0.3 ? strips / 2 : 10;
  const right: Pair = [
    { strips: at, knots },
    { strips: strips - at, knots },
  ];
  const rest = strips - 10;
  const wrong: readonly Pair[] = [
    // The rest was not multiplied.
    [
      { strips: 10, knots },
      { strips: rest, knots: 1 },
    ],
    // A strip is missing, or one is there twice.
    [
      { strips: 10, knots },
      { strips: rest > 2 ? rest - 1 : rest + 1, knots },
    ],
    [
      { strips: 10, knots },
      { strips: rest + 1, knots },
    ],
    // The second piece is too short.
    [
      { strips: 10, knots },
      { strips: rest, knots: knots - 1 },
    ],
  ];
  const keys = new Set([JSON.stringify(right)]);
  const chosen: Pair[] = [];
  for (const one of shuffle(random, wrong)) {
    if (makes(one, { strips, knots }) || keys.has(JSON.stringify(one))) continue;
    keys.add(JSON.stringify(one));
    chosen.push(one);
  }
  return shuffle(random, [right, ...chosen.slice(0, 2)]);
}

export function makeTask(recipe: Recipe, random: Random = Math.random): Task {
  const { kind } = recipe;
  const knots = int(random, recipe.knots);
  switch (kind) {
    case 'nearly':
      return { kind, strips: int(random, recipe.tens) * 10 - 1, knots };
    case 'tens':
      return { kind, strips: int(random, recipe.tens) * 10, knots };
    case 'pair': {
      const patch = { strips: int(random, recipe.strips), knots };
      return { kind, ...patch, pairs: pairsFor(patch, random) };
    }
    default: {
      let strips = int(random, recipe.strips);
      // Whole tens have a kind of their own.
      if (strips > 10 && strips % 10 === 0) strips += pick(random, [-1, 1]);
      return { kind, strips, knots };
    }
  }
}
export const taskKey = ({ kind, strips, knots }: Task): string => `${kind} ${strips} ${knots}`;

// ---- Where a carpet may be folded -----------------------------------------------------------------

/** Longer carpets are woven in tens, and fold only there. */
const EVERY_STRIP = 20;
/** After which strips this carpet can be folded. Every one of them is a right place. */
export function foldLines({ strips }: Patch): readonly number[] {
  if (strips <= EVERY_STRIP) return Array.from({ length: strips - 1 }, (_, n) => n + 1);
  return Array.from({ length: Math.ceil(strips / 10) - 1 }, (_, n) => (n + 1) * 10);
}
/** How many strips to hang up first: whole tens, more of them than fit as well. */
export const chunksFor = (task: Task): readonly number[] =>
  Array.from({ length: Math.ceil(task.strips / 10) }, (_, n) => (n + 1) * 10);

// ---- What is asked, and what is right -----------------------------------------------------------

export type Ask =
  /** Where to fold; every place is right. */
  | 'fold'
  /** The knots of one piece. */
  | 'left'
  | 'right'
  /** The two pieces below, of a carpet folded twice. */
  | 'left2'
  | 'right2'
  /** Which two pieces? */
  | 'pair'
  /** The carpet with the missing strip. */
  | 'big'
  /** The tens as if they were ones. */
  | 'small'
  /** A long carpet: how many strips first, what is left, and how many strips that makes. */
  | 'chunk'
  | 'rest'
  | 'more'
  /** The question on the sign. */
  | 'sum';

export type Answers = Readonly<Partial<Record<Ask, number>>>;

/** Carpets this long are hung up in tens the child chooses. */
const ONE_TEN = 20;
export function asksOf(task: Task): readonly Ask[] {
  switch (task.kind) {
    case 'fold':
      return ['fold', 'left', 'right', 'sum'];
    case 'pair':
      return ['pair', 'sum'];
    case 'nearly':
      return ['big', 'sum'];
    case 'tens':
      return ['small', 'sum'];
    case 'share':
      return task.strips < ONE_TEN ? ['rest', 'more', 'sum'] : ['chunk', 'rest', 'more', 'sum'];
    case 'quarters':
      return ['left', 'right', 'left2', 'right2', 'sum'];
  }
}
/** The next question, or the last one once all are answered. */
export function askOf(task: Task, answered: Answers): Ask {
  const asks = asksOf(task);
  return asks.find((ask) => answered[ask] === undefined) ?? asks.at(-1)!;
}

/** How many strips lie left of the fold, or hang on the frame. */
export function firstStrips(task: Task, answered: Answers): number {
  if (task.kind === 'fold') return answered.fold ?? 1;
  if (task.kind === 'pair') return task.pairs!.find((pair) => makes(pair, task))![0].strips;
  if (task.kind === 'share') return answered.chunk ?? 10;
  return 10;
}
/** The piece a question is about. */
export function patchOf(task: Task, ask: Ask, answered: Answers): Patch {
  const first = firstStrips(task, answered);
  const strips = ask === 'right' || ask === 'right2' ? task.strips - first : first;
  if (task.kind !== 'quarters') return { strips, knots: task.knots };
  return { strips, knots: ask === 'left2' || ask === 'right2' ? task.knots - 10 : 10 };
}

/** The one right number; null for a fold or a number of tens, where more than one is right. */
export function answerTo(task: Task, ask: Ask, answered: Answers): number | null {
  switch (ask) {
    case 'fold':
    case 'chunk':
      return null;
    case 'left':
    case 'right':
    case 'left2':
    case 'right2':
      return knotsIn(patchOf(task, ask, answered));
    case 'pair':
      return task.pairs!.findIndex((pair) => makes(pair, task));
    case 'big':
      return (task.strips + 1) * task.knots;
    case 'small':
      return (task.strips / 10) * task.knots;
    case 'rest':
      return knotsIn(task) - firstStrips(task, answered) * task.knots;
    case 'more':
      return task.strips - firstStrips(task, answered);
    case 'sum':
      return task.kind === 'share' ? task.strips : knotsIn(task);
  }
}
export function isRight(task: Task, ask: Ask, answered: Answers, given: number): boolean {
  if (ask === 'fold') return foldLines(task).includes(given);
  if (ask === 'chunk') return given >= 10 && given < task.strips;
  return given === answerTo(task, ask, answered);
}

/** The rule to think about after a slip. It never says the number. */
export type Help =
  | 'helpPiece'
  | 'helpTen'
  | 'helpTensPiece'
  | 'helpBigPiece'
  | 'helpSum'
  | 'helpStrips'
  | 'helpKnots'
  | 'helpOneStrip'
  | 'helpSmall'
  | 'helpZero'
  | 'helpTooMany'
  | 'helpRest'
  | 'helpMore'
  | 'helpWhole';

export function helpFor(task: Task, ask: Ask, answered: Answers, given: number): Help {
  switch (ask) {
    case 'left':
    case 'right':
    case 'left2':
    case 'right2': {
      const { strips, knots } = patchOf(task, ask, answered);
      if (strips === 10 || knots === 10) return 'helpTen';
      if (strips % 10 === 0) return 'helpTensPiece';
      return strips > 10 ? 'helpBigPiece' : 'helpPiece';
    }
    case 'pair': {
      const [a, b] = task.pairs![given] ?? task.pairs![0]!;
      return a.strips + b.strips === task.strips ? 'helpKnots' : 'helpStrips';
    }
    case 'big':
      return task.strips === 9 ? 'helpTen' : 'helpTensPiece';
    case 'small':
      return 'helpSmall';
    case 'fold':
    case 'chunk':
      return 'helpTooMany';
    case 'rest':
      return 'helpRest';
    case 'more':
      return 'helpMore';
    case 'sum':
      if (task.kind === 'nearly') return 'helpOneStrip';
      if (task.kind === 'tens') return 'helpZero';
      return task.kind === 'share' ? 'helpWhole' : 'helpSum';
  }
}

// ---- A round ------------------------------------------------------------------------------------

/** The turns of a round, how each is made, and for each: null, or the one it is the second chance for. */
export interface RoundPlan {
  readonly tasks: readonly Task[];
  readonly recipes: readonly Recipe[];
  readonly comebackOf: readonly (number | null)[];
}
export const MAX_COMEBACKS = 2;

function fresh(recipe: Recipe, used: readonly Task[], random: Random): Task {
  const keys = new Set(used.map(taskKey));
  let task = makeTask(recipe, random);
  for (let tries = 0; tries < 60 && keys.has(taskKey(task)); tries++)
    task = makeTask(recipe, random);
  return task;
}
export function createRound(stage: CarpetStage, random: Random = Math.random): RoundPlan {
  const last = stage.turns.length - 1;
  const recipes = stage.mixed
    ? [...shuffle(random, stage.turns.slice(0, last)), stage.turns[last]!]
    : stage.turns;
  const tasks: Task[] = [];
  for (const recipe of recipes) tasks.push(fresh(recipe, tasks, random));
  return { tasks, recipes, comebackOf: tasks.map(() => null) };
}
/**
 * Brings the kind of turn at `index` back once, with other numbers, just before the last one. A
 * second chance does not come back again, and neither does the last turn.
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
  const own = plan.recipes[index]!;
  // Some turns can only be one carpet: then another one of the round lends its numbers.
  const alike = plan.recipes.filter((one) => one !== own && one.kind === own.kind);
  const used = new Set(plan.tasks.map(taskKey));
  let recipe = own;
  let task = fresh(own, plan.tasks, random);
  for (const other of alike) {
    if (!used.has(taskKey(task))) break;
    recipe = other;
    task = fresh(other, plan.tasks, random);
  }
  const before = <T>(list: readonly T[], item: T): readonly T[] => [
    ...list.slice(0, last),
    item,
    list[last]!,
  ];
  return {
    tasks: before(plan.tasks, task),
    recipes: before(plan.recipes, recipe),
    comebackOf: before(plan.comebackOf, index),
  };
}

// ---- The candle, points and stars -------------------------------------------------------------------

/** Seconds until the candle in the lantern has burnt down, for a middling turn. */
export const CARPET_PACES = [
  { id: 'off', label: 'paceOff', base: 0 },
  { id: 'relaxed', label: 'paceRelaxed', base: 60 },
  { id: 'normal', label: 'paceNormal', base: 36 },
  { id: 'fast', label: 'paceFast', base: 22 },
] as const;
export type CarpetPace = (typeof CARPET_PACES)[number]['id'];

const SHARE: Readonly<Record<TaskKind, number>> = {
  fold: 1,
  pair: 0.9,
  nearly: 0.8,
  tens: 0.7,
  share: 1.2,
  quarters: 1.8,
};
export function candleSeconds(pace: CarpetPace, { kind, strips }: Task): number {
  const base = CARPET_PACES.find((item) => item.id === pace)?.base ?? 0;
  // Bigger numbers take longer.
  return Math.round(base * SHARE[kind] * (strips > 20 && kind !== 'tens' ? 1.25 : 1));
}
export function parseCarpetPace(value: unknown): CarpetPace {
  return CARPET_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}

export const POINTS = { carpet: 10, firstTry: 10, candle: 15 } as const;
export interface Settled {
  readonly firstTry: boolean;
  /** Done before the candle was out: the bonus is kept. */
  readonly inTime: boolean;
  readonly finale: boolean;
}
/** The last carpet pays double, but not the bonus. */
export function carpetPoints({ firstTry, inTime, finale }: Settled): number {
  return (
    (POINTS.carpet + (firstTry ? POINTS.firstTry : 0)) * (finale ? 2 : 1) +
    (inTime ? POINTS.candle : 0)
  );
}
/**
 * Three stars when all but one of the round's carpets flew on the first try, two for half of
 * them. A second chance won counts for the turn it came back for. The candle never takes a star.
 */
export function roundStars(firstTries: number, turns: number): 1 | 2 | 3 {
  return firstTries >= turns - 1 ? 3 : firstTries >= Math.ceil(turns / 2) ? 2 : 1;
}
export const isMastered = (stage: CarpetStage, stars: number): boolean =>
  stars >= stage.masteryStars;
