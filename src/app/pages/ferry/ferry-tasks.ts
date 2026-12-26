import { pick, randomInt, shuffle, type Random } from '../../core/random';
import type { FerryStage, Recipe, Span, TaskKind } from './ferry-levels';

/** Penguins on the ice and the ferries that wait for them. */
export type Task =
  | { readonly kind: 'board'; readonly n: number; readonly seats: number }
  /** `cargo`: seats of every ferry with a crate on them. */
  | {
      readonly kind: 'trips';
      readonly n: number;
      readonly seats: number;
      readonly cargo?: number;
    }
  | { readonly kind: 'fill'; readonly n: number; readonly seats: number }
  | { readonly kind: 'home'; readonly n: number; readonly seats: number }
  /** `boats`: seats of the three ferries to choose from; the night is over after so many trips. */
  | {
      readonly kind: 'moon';
      readonly n: number;
      readonly boats: readonly number[];
      readonly trips: number;
    }
  /** `night`: those left over get a seat too, so some ferries carry one more. */
  | {
      readonly kind: 'share';
      readonly n: number;
      readonly ferries: number;
      readonly night?: true;
    }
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
      /** Seats left empty on the last ferry of the night; then nobody waits. */
      readonly empty?: number;
    }
  /** `docks`: exactly so many ferries have to sail. */
  | {
      readonly kind: 'fleet';
      readonly n: number;
      readonly boats: readonly number[];
      readonly docks?: number;
    };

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
/** Whether exactly `docks` ferries of these sizes carry `n` penguins without an empty seat. */
export function fitsDocks(n: number, boats: readonly number[], docks: number): boolean {
  if (!docks || n <= 0) return n === 0 && docks === 0;
  return boats.some((seats) => seats <= n && fitsDocks(n - seats, boats, docks - 1));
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
      const all = pick(random, recipe.seats);
      const cargo = recipe.kind === 'trips' && recipe.cargo ? int(random, recipe.cargo) : 0;
      const seats = all - cargo;
      const full = int(random, recipe.trips);
      // Now and then it comes out even: a crowd that fills every ferry is a right answer too.
      const even = recipe.kind !== 'board' && random() < (recipe.kind === 'home' ? 0.25 : 0.15);
      const rest = even ? 0 : int(random, [1, seats - 1]);
      // On the night ferry the answer counts the last trip, so the full ones are one fewer.
      const n = recipe.kind === 'home' && rest ? (full - 1) * seats + rest : full * seats + rest;
      return cargo ? { kind: 'trips', n, seats: all, cargo } : { kind: recipe.kind, n, seats };
    }
    case 'fill': {
      const seats = pick(random, recipe.seats);
      const n = int(random, recipe.trips) * seats + int(random, [1, seats - 1]);
      return { kind: 'fill', n, seats };
    }
    case 'moon': {
      for (;;) {
        const boats = shuffle(random, recipe.seats)
          .slice(0, 3)
          .sort((a, b) => a - b);
        const trips = int(random, recipe.trips);
        const right = pick(random, boats);
        // The next smaller ferry is not enough, and the right one needs every trip.
        const small = Math.max(
          right * (trips - 1),
          ...boats.map((b) => (b < right ? b * trips : 0)),
        );
        const n = int(random, [small + 1, right * trips]);
        if (n > 5) return { kind: 'moon', n, boats, trips };
      }
    }
    case 'share': {
      const ferries = pick(random, recipe.ferries);
      if (recipe.night) {
        const n = int(random, recipe.each) * ferries + int(random, [1, ferries - 1]);
        return { kind: 'share', n, ferries, night: true };
      }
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
      if (recipe.night)
        return { kind: 'crowd', n: trips * seats - rest, seats, trips, rest: 0, empty: rest };
      return { kind: 'crowd', n: trips * seats + rest, seats, trips, rest };
    }
    case 'fleet': {
      for (;;) {
        const boats = pick(random, recipe.fleets);
        if ('docks' in recipe) {
          const docks = int(random, recipe.docks);
          const sent = Array.from({ length: docks }, () => pick(random, boats));
          const n = sent.reduce((sum, seats) => sum + seats, 0);
          // One kind alone would be a plain division.
          if (boats.some((seats) => seats * docks === n)) continue;
          return { kind: 'fleet', n, boats, docks };
        }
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
export type Ask =
  | 'call'
  | 'full'
  | 'wait'
  | 'need'
  | 'all'
  | 'each'
  | 'more'
  | 'ferry'
  | 'count'
  | 'send';
const ASKS: Readonly<Record<TaskKind, readonly Ask[]>> = {
  board: ['call'],
  trips: ['full', 'wait'],
  fill: ['need'],
  home: ['all'],
  moon: ['ferry'],
  share: ['each', 'wait'],
  pick: ['ferry'],
  crowd: ['count'],
  fleet: ['send'],
};
const FAIR: readonly Ask[] = ['each', 'more'];
export const asksOf = (task: Task): readonly Ask[] =>
  task.kind === 'share' && task.night ? FAIR : ASKS[task.kind];

/** How many seats of a ferry are free for penguins. */
export const placesOf = (task: Extract<Task, { readonly seats: number }>): number =>
  task.kind === 'trips' ? task.seats - (task.cargo ?? 0) : task.seats;
/** Places per ferry of the plain kinds, or the number of ferries when they leave together. */
const divisor = (task: Task): number =>
  task.kind === 'share' ? task.ferries : 'seats' in task ? placesOf(task) : 1;

export function answerTo(task: Task, ask: Ask): number {
  const by = divisor(task);
  switch (ask) {
    case 'full':
    case 'each':
    case 'call':
      return Math.floor(task.n / by);
    case 'wait':
    case 'more':
      return task.n % by;
    case 'need':
      return by - (task.n % by);
    case 'all':
      return Math.ceil(task.n / by);
    case 'ferry':
      if (task.kind === 'moon') return task.boats.find((seats) => seats * task.trips >= task.n)!;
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
  /** The crates take seats away. */
  | 'helpCargo'
  /** The last ferry: so many wait already, too many come, or too few. */
  | 'helpNeedRest'
  | 'helpNeedMany'
  | 'helpNeedFew'
  /** The night ferry: somebody would stay on the ice, or the last trip would be empty. */
  | 'helpStranded'
  | 'helpNobody'
  /** Ferries that leave together: one more each would do, or there are not enough. */
  | 'helpOneMore'
  | 'helpShort'
  | 'helpWaitShare'
  | 'helpFair'
  /** The night is short: that ferry is too small, or a smaller one does as well. */
  | 'helpSmall'
  | 'helpBig'
  | 'helpFerry'
  | 'helpCount'
  | 'helpCountNight'
  /** The fleet: nobody can sail now. */
  | 'helpStuck'
  /** Every landing place is taken, or one stays empty. */
  | 'helpDocks'
  | 'helpDockFree';

export function helpFor(task: Task, ask: Ask, given: number): Help {
  const right = answerTo(task, ask);
  switch (ask) {
    case 'call':
      return given > right ? 'helpEmptySeats' : 'helpMore';
    case 'full':
      if (task.kind === 'trips' && task.cargo && given < right)
        return given === Math.floor(task.n / task.seats) ? 'helpCargo' : 'helpMore';
      return given > right ? 'helpNotFull' : 'helpMore';
    case 'need':
      if (given === task.n % divisor(task)) return 'helpNeedRest';
      return given > right ? 'helpNeedMany' : 'helpNeedFew';
    case 'more':
      return 'helpFair';
    case 'all':
      return given > right ? 'helpNobody' : 'helpStranded';
    case 'each':
      return given > right ? 'helpShort' : 'helpOneMore';
    case 'wait':
      if (task.kind === 'share') return given >= task.ferries ? 'helpOneMore' : 'helpWaitShare';
      return given >= divisor(task) ? 'helpFills' : 'helpWait';
    case 'ferry':
      if (task.kind === 'moon') return given < right ? 'helpSmall' : 'helpBig';
      return 'helpFerry';
    case 'count':
      return task.kind === 'crowd' && task.empty ? 'helpCountNight' : 'helpCount';
    case 'send':
      return 'helpStuck';
  }
}

const full = (trips: number, seats: number): Ferry[] =>
  Array.from({ length: trips }, () => ({ seats, aboard: seats }));
/** The last ferry of the night takes whoever is left. */
export function byNight(n: number, seats: number): Ferry[] {
  const rest = n % seats;
  const ferries = full(Math.floor(n / seats), seats);
  return rest ? [...ferries, { seats, aboard: rest }] : ferries;
}
/** Penguins that come once the turn is done: they fill the last ferry. */
export const latecomers = (task: Task): number =>
  task.kind === 'fill' ? answerTo(task, 'need') : 0;

/** How the ferries stand on the water once the turn is done. */
export function sailed(task: Task): readonly Ferry[] {
  switch (task.kind) {
    case 'board':
      return full(Math.floor(task.n / task.seats), task.seats);
    case 'trips': {
      const { seats } = task;
      const aboard = placesOf(task);
      return full(Math.floor(task.n / aboard), seats).map(() => ({ seats, aboard }));
    }
    case 'fill':
      return full(Math.ceil(task.n / task.seats), task.seats);
    case 'crowd':
      return task.empty ? byNight(task.n, task.seats) : full(task.trips, task.seats);
    case 'home':
      return byNight(task.n, task.seats);
    case 'moon':
      return byNight(task.n, answerTo(task, 'ferry'));
    case 'share': {
      const each = Math.floor(task.n / task.ferries);
      const more = task.night ? task.n % task.ferries : 0;
      return [...full(more, each + 1), ...full(task.ferries - more, each)];
    }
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
  if (task.kind === 'fleet' && task.docks) return task.docks;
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
  fill: 1,
  home: 0.8,
  moon: 1.2,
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
