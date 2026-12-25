import { pick, randomInt, shuffle, type Random } from '../../core/random';
import type { FerryStage, Recipe, Span, TaskKind } from './ferry-levels';

/** Penguins on the ice and the ferries that wait for them. */
export type Task =
  | { readonly kind: 'board'; readonly n: number; readonly seats: number }
  | { readonly kind: 'trips'; readonly n: number; readonly seats: number }
  | { readonly kind: 'home'; readonly n: number; readonly seats: number }
  | { readonly kind: 'share'; readonly n: number; readonly ferries: number }
  /** `boats`: seats of the three ferries to choose from; `rest`: how many shall stay. */
  | {
      readonly kind: 'pick';
      readonly n: number;
      readonly boats: readonly number[];
      readonly rest: number;
    }
  | {
      readonly kind: 'crowd';
      readonly n: number;
      readonly seats: number;
      readonly trips: number;
      readonly rest: number;
    }
  | { readonly kind: 'fleet'; readonly n: number; readonly boats: readonly number[] };

/** A ferry out on the water: its seats, and how many penguins sit there. */
export interface Ferry {
  readonly seats: number;
  readonly aboard: number;
}

/** Ferries the water has room for. */
export const MOST_FERRIES = 10;

const int = (random: Random, [from, to]: Span) => randomInt(random, from, to);

// ---- The fleet -------------------------------------------------------------------------------

/** Whether `n` penguins fill ferries of these sizes with nobody left, in at most `most` trips. */
export function fits(n: number, boats: readonly number[], most = MOST_FERRIES): boolean {
  // The fewest ferries that hold exactly `m` penguins.
  const fewest = [0, ...Array.from({ length: n }, () => Infinity)];
  for (let m = 1; m <= n; m++)
    for (const seats of boats)
      if (seats <= m) fewest[m] = Math.min(fewest[m]!, fewest[m - seats]! + 1);
  return fewest[n]! <= most;
}
/** What is left when the biggest ferry that can be filled always goes first. */
export function greedyRest(n: number, boats: readonly number[]): number {
  let left = n;
  for (const seats of [...boats].sort((a, b) => b - a)) left %= seats;
  return left;
}

// ---- Making a turn ----------------------------------------------------------------------------

export function makeTask(recipe: Recipe, random: Random = Math.random): Task {
  switch (recipe.kind) {
    case 'board':
    case 'trips':
    case 'home': {
      const seats = pick(random, recipe.seats);
      const full = int(random, recipe.trips);
      // Now and then it comes out even: a crowd that fills every ferry is a right answer too.
      const even = recipe.kind !== 'board' && random() < (recipe.kind === 'home' ? 0.25 : 0.15);
      const rest = even ? 0 : int(random, [1, seats - 1]);
      // On the night ferry the answer counts the last trip, so the full ones are one fewer.
      const n = recipe.kind === 'home' && rest ? (full - 1) * seats + rest : full * seats + rest;
      return { kind: recipe.kind, n, seats };
    }
    case 'share': {
      const ferries = pick(random, recipe.ferries);
      const rest = random() < 0.15 ? 0 : int(random, [1, ferries - 1]);
      return { kind: 'share', n: int(random, recipe.each) * ferries + rest, ferries };
    }
    case 'pick': {
      for (;;) {
        const n = int(random, recipe.crowd);
        const rest = int(random, recipe.rest);
        const boats = shuffle(random, recipe.seats).slice(0, 3);
        const right = boats.filter((seats) => n % seats === rest);
        if (right.length !== 1) continue;
        const trips = Math.floor(n / right[0]!);
        if (trips < 2 || trips > MOST_FERRIES) continue;
        return { kind: 'pick', n, boats: boats.sort((a, b) => a - b), rest };
      }
    }
    case 'crowd': {
      const seats = pick(random, recipe.seats);
      const trips = int(random, recipe.trips);
      const rest = Math.min(seats - 1, int(random, recipe.rest));
      return { kind: 'crowd', n: trips * seats + rest, seats, trips, rest };
    }
    case 'fleet': {
      for (;;) {
        const boats = pick(random, recipe.fleets);
        const n = int(random, recipe.crowd);
        if (!fits(n, boats)) continue;
        // A crowd one kind of ferry takes alone is no puzzle.
        if (boats.some((seats) => n % seats === 0)) continue;
        if (recipe.tricky && greedyRest(n, boats) === 0) continue;
        return { kind: 'fleet', n, boats };
      }
    }
  }
}
export const taskKey = (task: Task): string => JSON.stringify(task);

// ---- What is asked, and what is right -----------------------------------------------------------

/** The questions of a turn, in order. `call` and `send` are done with the ferries themselves. */
export type Ask = 'call' | 'full' | 'wait' | 'all' | 'each' | 'ferry' | 'count' | 'send';
const ASKS: Readonly<Record<TaskKind, readonly Ask[]>> = {
  board: ['call'],
  trips: ['full', 'wait'],
  home: ['all'],
  share: ['each', 'wait'],
  pick: ['ferry'],
  crowd: ['count'],
  fleet: ['send'],
};
export const asksOf = (task: Task): readonly Ask[] => ASKS[task.kind];

/** Seats per ferry of the plain kinds, or the number of ferries when they leave together. */
const divisor = (task: Task): number =>
  task.kind === 'share' ? task.ferries : 'seats' in task ? task.seats : 1;

export function answerTo(task: Task, ask: Ask): number {
  const by = divisor(task);
  switch (ask) {
    case 'full':
    case 'each':
    case 'call':
      return Math.floor(task.n / by);
    case 'wait':
      return task.n % by;
    case 'all':
      return Math.ceil(task.n / by);
    case 'ferry':
      return task.kind === 'pick'
        ? task.boats.find((seats) => task.n % seats === task.rest)!
        : task.n;
    case 'count':
    case 'send':
      return task.n;
  }
}

/** The rule to think about after a slip. It compares, and never says the number. */
export type Help =
  /** The ferry would sail with empty seats. */
  | 'helpEmptySeats'
  /** Enough wait for another full ferry. */
  | 'helpMore'
  /** So many ferries would not all be full. */
  | 'helpNotFull'
  /** So many who wait would fill a ferry. */
  | 'helpFills'
  | 'helpWait'
  /** The night ferry: somebody would stay on the ice, or the last trip would be empty. */
  | 'helpStranded'
  | 'helpNobody'
  /** Ferries that leave together: one more each would do, or there are not enough. */
  | 'helpOneMore'
  | 'helpShort'
  | 'helpWaitShare'
  | 'helpFerry'
  | 'helpCount'
  /** The fleet: nobody can sail now. */
  | 'helpStuck';

export function helpFor(task: Task, ask: Ask, given: number): Help {
  const right = answerTo(task, ask);
  switch (ask) {
    case 'call':
      return given > right ? 'helpEmptySeats' : 'helpMore';
    case 'full':
      return given > right ? 'helpNotFull' : 'helpMore';
    case 'all':
      return given > right ? 'helpNobody' : 'helpStranded';
    case 'each':
      return given > right ? 'helpShort' : 'helpOneMore';
    case 'wait':
      if (task.kind === 'share') return given >= task.ferries ? 'helpOneMore' : 'helpWaitShare';
      return given >= divisor(task) ? 'helpFills' : 'helpWait';
    case 'ferry':
      return 'helpFerry';
    case 'count':
      return 'helpCount';
    case 'send':
      return 'helpStuck';
  }
}

/** How the ferries stand on the water once the turn is done. */
export function sailed(task: Task): readonly Ferry[] {
  const full = (trips: number, seats: number): Ferry[] =>
    Array.from({ length: trips }, () => ({ seats, aboard: seats }));
  switch (task.kind) {
    case 'board':
    case 'trips':
    case 'crowd':
      return full(Math.floor(task.n / task.seats), task.seats);
    case 'home': {
      const rest = task.n % task.seats;
      const ferries = full(Math.floor(task.n / task.seats), task.seats);
      return rest ? [...ferries, { seats: task.seats, aboard: rest }] : ferries;
    }
    case 'share':
      return full(task.ferries, Math.floor(task.n / task.ferries));
    case 'pick': {
      const seats = answerTo(task, 'ferry');
      return full(Math.floor(task.n / seats), seats);
    }
    case 'fleet':
      return [];
  }
}
/** The most ferries that can be on the water in this turn: the scene keeps room for them. */
export function roomFor(task: Task): number {
  if (task.kind === 'fleet') return Math.min(MOST_FERRIES, Math.floor(task.n / task.boats[0]!));
  return Math.max(1, sailed(task).length);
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
export function createRound(stage: FerryStage, random: Random = Math.random): RoundPlan {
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
  const recipe = plan.recipes[index]!;
  const task = fresh(recipe, plan.tasks, random);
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

// ---- The tide, points and stars -------------------------------------------------------------------

/** Seconds until the tide is out, for a middling turn. */
export const FERRY_PACES = [
  { id: 'off', label: 'paceOff', base: 0 },
  { id: 'relaxed', label: 'paceRelaxed', base: 50 },
  { id: 'normal', label: 'paceNormal', base: 30 },
  { id: 'fast', label: 'paceFast', base: 18 },
] as const;
export type FerryPace = (typeof FERRY_PACES)[number]['id'];

const SHARE: Readonly<Record<TaskKind, number>> = {
  board: 0.8,
  trips: 1,
  home: 0.8,
  share: 1,
  pick: 1,
  crowd: 1,
  fleet: 1.6,
};
export function tideSeconds(pace: FerryPace, task: Task): number {
  const base = FERRY_PACES.find((item) => item.id === pace)?.base ?? 0;
  return Math.round(base * SHARE[task.kind]);
}
export function parseFerryPace(value: unknown): FerryPace {
  return FERRY_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}

export const POINTS = { crowd: 10, firstTry: 10, shell: 15 } as const;
export interface Settled {
  readonly firstTry: boolean;
  /** Done before the tide was out: the bonus shell is kept. */
  readonly inTime: boolean;
  readonly finale: boolean;
}
/** The last crowd pays double, but not the bonus shell. */
export function ferryPoints({ firstTry, inTime, finale }: Settled): number {
  return (
    (POINTS.crowd + (firstTry ? POINTS.firstTry : 0)) * (finale ? 2 : 1) +
    (inTime ? POINTS.shell : 0)
  );
}
/**
 * Three stars when all but one of the round's crowds sailed on the first try, two for half of
 * them. A second chance won counts for the turn it came back for. The tide never takes a star.
 */
export function roundStars(firstTries: number, turns: number): 1 | 2 | 3 {
  return firstTries >= turns - 1 ? 3 : firstTries >= Math.ceil(turns / 2) ? 2 : 1;
}
export const isMastered = (stage: FerryStage, stars: number): boolean =>
  stars >= stage.masteryStars;
