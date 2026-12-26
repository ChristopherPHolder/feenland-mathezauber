import { randomInt, shuffle, type Random } from '../../core/random';
import type { DiveStage, Recipe, Span, TaskKind, Unit } from './dive-levels';

/** The piece of depth rope beside the boat: a number line from the top down. */
export interface Rope {
  readonly from: number;
  readonly to: number;
  /** Metres between two marks; 0 for a rope without marks. */
  readonly tick: number;
  /** Metres between two marks that say their number. */
  readonly named: number;
}
/** A digit and what it stands for. */
export interface Part {
  readonly unit: Unit;
  readonly n: number;
}

/** One dive, and what is asked about it. */
export interface Task {
  readonly kind: TaskKind;
  /** The depth the dive is about: the answer, or what the sign asks for. */
  readonly at: number;
  readonly rope: Rope;
  /** How deep the sea is here: the light fades with it. */
  readonly sea: 1000 | 10000;
  /** `pumps` and `way`: where the boat is. `pumps`: what they can do, and the strokes there is air for. */
  readonly start?: number;
  readonly units?: readonly Unit[];
  readonly air?: number;
  /** `map`: the depth in pieces, in any order. */
  readonly parts?: readonly Part[];
  /** `near`: the stations to choose from, and what is rounded to; `visit` has only the unit. */
  readonly stations?: readonly number[];
  readonly unit?: 10 | 100 | 1000;
  /** `order` and `visit`: how deep the animals live, in the order they are shown. */
  readonly depths?: readonly number[];
}

/** The number a child types: how deep it is, or how far it still is. */
export const typedAnswer = ({ kind, at, start = 0 }: Task): number =>
  kind === 'way' ? Math.abs(at - start) : at;
/** The steps from one end of the rope to the other; ropes with fewer than ten are the odd ones. */
export const stepsOf = ({ from, to, tick }: Rope): number =>
  tick ? Math.round((to - from) / tick) : 0;
/** Whether a piece of the chart holds more than nine. */
export const hasMany = ({ parts }: Task): boolean => !!parts?.some(({ n }) => n > 9);
/** "14 tens" as "10 tens" and "4 tens": ten of them can be seen to be one of the next. */
export const splitParts = (parts: readonly Part[]): readonly Part[] =>
  parts.flatMap(({ unit, n }) =>
    n > 9
      ? [
          { unit, n: n - (n % 10) },
          { unit, n: n % 10 },
        ]
      : [{ unit, n }],
  );

/** A whole number of `step`s inside the span. */
const stepped = (random: Random, [from, to]: Span, step: number) =>
  randomInt(random, Math.ceil(from / step), Math.floor(to / step)) * step;
const seaFor = (deepest: number): Task['sea'] => (deepest > 1000 ? 10000 : 1000);

// ---- The pumps ----------------------------------------------------------------------------------

/** The fewest strokes for a way of so many metres, going too far and back again where it helps. */
export function fewestStrokes(way: number, units: readonly Unit[]): number {
  const far = Math.abs(way);
  const [unit, ...rest] = [...units].sort((a, b) => b - a);
  if (!unit) return far === 0 ? 0 : Infinity;
  const full = Math.floor(far / unit);
  const under = full + fewestStrokes(far - full * unit, rest);
  if (far === full * unit) return full;
  return Math.min(under, full + 1 + fewestStrokes((full + 1) * unit - far, rest));
}
/** The strokes for going straight there, place by place. */
export function plainStrokes(start: number, goal: number, units: readonly Unit[]): number {
  let strokes = 0;
  for (const unit of units)
    strokes += Math.abs((Math.floor(goal / unit) % 10) - (Math.floor(start / unit) % 10));
  return strokes;
}
/** Two strokes more than needed, so that one slip and its way back still arrive. */
const SPARE_AIR = 2;

// ---- The rope beside the boat -----------------------------------------------------------------------

/** The shortest piece of rope with all of these depths on it, starting at a round number. */
export function ropeFor(depths: readonly number[], sea: Task['sea']): Rope {
  const least = Math.min(...depths);
  const most = Math.max(...depths);
  for (const span of [100, 1000]) {
    if (span >= sea) break;
    // Never deeper than the sea floor.
    const from = Math.min(sea - span, Math.floor(least / (span / 2)) * (span / 2));
    if (most <= from + span) return { from, to: from + span, tick: span / 10, named: span / 2 };
  }
  return { from: 0, to: sea, tick: sea / 10, named: sea / 2 };
}

// ---- Making a turn ----------------------------------------------------------------------------------

function readable(recipe: Recipe & { kind: 'read' | 'steer' }, random: Random): Task {
  const { kind, within, span, tick } = recipe;
  const from = stepped(random, [within[0], Math.max(within[0], within[1] - span)], span);
  const marks = span / tick;
  let mark = 0;
  // Never on a mark that says its number, and a small mark where there are small ones.
  do mark = randomInt(random, 1, marks - 1);
  while ((marks >= 10 && mark * 2 === marks) || (marks > 10 && mark % 2 === 0));
  return {
    kind,
    at: from + mark * tick,
    // With only a few steps the middle would give away how much one of them is.
    rope: { from, to: from + span, tick, named: marks < 10 ? span : span / 2 },
    sea: seaFor(from + span),
  };
}

function mapped({ digits, gaps, many }: Recipe & { kind: 'map' }, random: Random): Task {
  const units: readonly Unit[] = digits === 4 ? [1000, 100, 10, 1] : [100, 10, 1];
  // The first place is never empty; the others may be. "34 tens" stand for the first two.
  const first = many === 'whole' ? 2 : 1;
  const empty = shuffle(random, units.slice(first)).slice(0, gaps);
  const kept = units.slice(first - 1).filter((unit) => !empty.includes(unit));
  const big =
    many === 'whole' ? kept[0] : many && kept[randomInt(random, 1, Math.max(1, kept.length - 1))];
  const parts = kept.map((unit) => ({
    unit,
    // Never "1 tens" when it is taken apart. A ten more in the next place still has room there.
    n:
      unit === big
        ? (many === 'whole' ? randomInt(random, 1, 9) : 1) * 10 + randomInt(random, 2, 9)
        : randomInt(random, 2, many ? 8 : 9),
  }));
  const at = parts.reduce((sum, { unit, n }) => sum + unit * n, 0);
  const sea = seaFor(at);
  let mixed = shuffle(random, parts);
  // Out of order, or the number could simply be read off.
  if (mixed.every((part, n) => part === parts[n])) mixed = [...mixed.slice(1), mixed[0]!];
  return {
    kind: 'map',
    at,
    parts: mixed,
    sea,
    rope: { from: 0, to: sea, tick: sea / 10, named: sea / 2 },
  };
}

function pumped(recipe: Recipe & { kind: 'pumps' }, random: Random): Task {
  const { units, tight } = recipe;
  const least = Math.min(...units);
  let start = 0;
  let at = 0;
  let fewest = 0;
  let plain = 0;
  let tries = 0;
  do {
    start = stepped(random, recipe.start, least);
    at = stepped(random, recipe.goal, least);
    fewest = fewestStrokes(at - start, units);
    plain = plainStrokes(start, at, units);
    tries++;
    // The clever way has to be worth it, and nobody pumps for ever.
  } while (
    tries < 400 &&
    (at === start || (tight ? plain < fewest + SPARE_AIR + 2 : false) || fewest > 9)
  );
  const sea = seaFor(Math.max(start, at));
  const air = (tight ? fewest : Math.max(fewest, plain)) + SPARE_AIR;
  return { kind: 'pumps', at, start, units, air, sea, rope: ropeFor([start, at], sea) };
}

function wayTo({ from, span, steps, up }: Recipe & { kind: 'way' }, random: Random): Task {
  const begin = from[0] + randomInt(random, 0, (from[1] - from[0]) / 1000) * 1000;
  const end = begin + span;
  const middle = begin + span / 2;
  // The boat hangs in the upper part and the station in the lower one, or the other way round, so
  // that the way goes past the thousand in the middle.
  const near = (share: number) => begin + span * (up ? 1 - share : share);
  const place = (a: number, b: number, step: number) => {
    const [least, most] = [near(a), near(b)].sort((one, other) => one - other);
    let depth = 0;
    do depth = stepped(random, [least!, most!], step);
    while (depth === middle || depth === begin || depth === end || (step === 10 && !(depth % 100)));
    return depth;
  };
  let start = 0;
  let at = 0;
  do {
    start = place(0.15, 0.45, steps[0]);
    at = place(0.55, 0.95, steps[1]);
  } while (Math.abs(at - start) < span * 0.3);
  return {
    kind: 'way',
    at,
    start,
    sea: seaFor(end),
    rope: { from: begin, to: end, tick: 100, named: span / 2 },
  };
}

export const nearestTo = (at: number, unit: number): number => Math.round(at / unit) * unit;

function rounded({ unit, within, seen }: Recipe & { kind: 'near' }, random: Random): Task {
  const step = unit === 1000 ? 10 : 1;
  let at = 0;
  // Exactly in the middle is a matter of taste, so it never comes.
  do at = stepped(random, within, seen ? Math.max(1, unit / 10) : step);
  while (at % unit === 0 || at % unit === unit / 2);
  const low = Math.floor(at / unit) * unit;
  const high = low + unit;
  // Rounded to something else: right thinking, wrong stations.
  const others = [10, 100, 1000].filter((one) => one !== unit).map((one) => nearestTo(at, one));
  const more = [low - unit, high + unit];
  // Close to the surface and to the sea floor one of them is missing, so there are two to spare.
  const spare = [high + 2 * unit, low - 2 * unit];
  const wrong = [
    ...new Set([...shuffle(random, others), ...shuffle(random, more), ...spare]),
  ].filter((one) => one > 0 && one <= 10000 && one !== low && one !== high && one !== at);
  const stations = [low, high, ...wrong.slice(0, 2)].sort((a, b) => a - b);
  const sea = seaFor(Math.max(high, at));
  const rope: Rope = seen
    ? { from: low, to: high, tick: unit / 10, named: unit }
    : unit === 1000
      ? { from: 0, to: 10000, tick: 1000, named: 5000 }
      : (() => {
          const span = unit * 10;
          const from = Math.floor(at / span) * span;
          return { from, to: from + span, tick: unit, named: span / 2 };
        })();
  return { kind: 'near', at, unit, stations, sea, rope };
}

function visited({ unit, within, seen }: Recipe & { kind: 'visit' }, random: Random): Task {
  const at = stepped(random, within, unit);
  const step = unit / (seen ? 10 : 100);
  const half = unit / 2;
  const right = randomInt(random, 2, 3);
  const belongs = (depth: number) => Math.abs(depth - at) < half;
  let depths: readonly number[] = [];
  do
    depths = Array.from({ length: 4 }, () =>
      stepped(random, [at - unit + step, at + unit - step], step),
    );
  while (
    depths.some((one) => one === at || Math.abs(one - at) === half) ||
    depths.filter(belongs).length !== right ||
    // One that belongs here and begins with another digit (2,700 to 3,000), and one that begins
    // with the same digit and does not (3,700).
    !depths.some((one) => belongs(one) && one < at) ||
    !depths.some((one) => !belongs(one) && one > at) ||
    // They all find room on the rope.
    depths.some((one, n) => depths.some((other, m) => m > n && Math.abs(one - other) < unit * 0.16))
  );
  return {
    kind: 'visit',
    at,
    unit,
    depths,
    sea: 10000,
    rope: { from: at - unit, to: at + unit, tick: seen ? half : unit, named: unit },
  };
}

/** Numbers that share their digits: 4079, 4097, 4709. */
function lookalikes(count: number, [from, to]: Span, random: Random): readonly number[] {
  const long = to > 1000 ? 4 : 3;
  for (;;) {
    const digits = Array.from({ length: long }, () => randomInt(random, 0, 9));
    // One digit is at home, the others change places.
    if (!digits[0] || new Set(digits).size < 3) continue;
    const [first, ...rest] = digits;
    const all = new Set<number>();
    for (let tries = 0; tries < 40 && all.size < count; tries++) {
      const lead = random() < 0.75 ? [first!, ...shuffle(random, rest)] : shuffle(random, digits);
      const n = Number(lead.join(''));
      if (n >= from && n <= to) all.add(n);
    }
    if (all.size === count) return [...all];
  }
}
/** Whether three of them live at nearly the same depth, so that one would hide another. */
function crowded(depths: readonly number[]): boolean {
  const sorted = [...depths].sort((a, b) => a - b);
  const { from, to } = ropeFor(depths, seaFor(sorted.at(-1)!));
  return sorted.some((depth, n) => n > 1 && depth - sorted[n - 2]! < (to - from) * 0.08);
}
function ordered({ count, within, close }: Recipe & { kind: 'order' }, random: Random): Task {
  let depths: readonly number[] = [];
  if (close)
    do depths = lookalikes(count, within, random);
    while (crowded(depths));
  else {
    const step = within[1] > 1000 ? 100 : 10;
    const gap = (within[1] - within[0]) / (count * 3);
    do depths = Array.from({ length: count }, () => stepped(random, within, step));
    while (
      depths.some((one, n) => depths.some((other, m) => m > n && Math.abs(one - other) < gap))
    );
  }
  const inOrder = [...depths].sort((a, b) => a - b);
  depths = shuffle(random, depths);
  if (depths.every((depth, n) => depth === inOrder[n])) depths = [...depths].reverse();
  const sea = seaFor(inOrder.at(-1)!);
  return { kind: 'order', at: inOrder.at(-1)!, depths, sea, rope: ropeFor(depths, sea) };
}

function guessed({ to, exact }: Recipe & { kind: 'guess' }, random: Random): Task {
  const step = to / (exact ? 100 : 10);
  let at = 0;
  // Not the ends and not the middle; and a number that is not whole.
  do at = stepped(random, [to / 10, to - to / 10], step);
  while (at === to / 2 || (exact && at % (to / 10) === 0));
  return { kind: 'guess', at, sea: to, rope: { from: 0, to, tick: 0, named: to } };
}

export function makeTask(recipe: Recipe, random: Random = Math.random): Task {
  switch (recipe.kind) {
    case 'read':
    case 'steer':
      return readable(recipe as Recipe & { kind: 'read' | 'steer' }, random);
    case 'map':
      return mapped(recipe, random);
    case 'pumps':
      return pumped(recipe, random);
    case 'way':
      return wayTo(recipe, random);
    case 'near':
      return rounded(recipe, random);
    case 'visit':
      return visited(recipe, random);
    case 'order':
      return ordered(recipe, random);
    case 'guess':
      return guessed(recipe, random);
  }
}
export const taskKey = ({ kind, at, start = 0 }: Task): string => `${kind} ${start} ${at}`;

// ---- What the child has done in this turn -------------------------------------------------------------

export interface Work {
  /** Where the boat is held on the rope, while the child steers it. */
  readonly hold: number;
  /** The animals already in their place, as places in `depths`. */
  readonly placed: readonly number[];
  /** Strokes of the pumps so far. */
  readonly strokes: number;
  /** A slip brings help into the picture: the middle of a rope without marks or between two
      stations, or "14 tens" taken apart. */
  readonly middle: boolean;
  readonly solved: boolean;
}
export const startWork = (task: Task): Work => ({
  hold: task.start ?? task.rope.from,
  placed: [],
  strokes: 0,
  middle: false,
  solved: false,
});

/** The boat moves on a rope with marks from mark to mark, on one without in small steps. */
export const holdStep = ({ rope }: Task): number => rope.tick || (rope.to - rope.from) / 50;
export function nearestHold(task: Task, depth: number): number {
  const { from, to } = task.rope;
  const step = holdStep(task);
  return Math.max(from, Math.min(to, from + Math.round((depth - from) / step) * step));
}

/** Whether a slip brings something to see, and not only a rule. */
export const showsMore = (task: Task): boolean =>
  task.kind === 'guess' || task.kind === 'visit' || hasMany(task);

/** The animals of a `visit` that live nearest to the station, as places in `depths`. */
export const guestsOf = ({ depths, at, unit }: Task): readonly number[] =>
  depths!.flatMap((depth, n) => (nearestTo(depth, unit!) === at ? [n] : []));

/** How far off a rough guess may be, as a share of the whole rope. */
export const CLOSE = 0.07;

/** The depth, the station, the animal: every answer is a number. */
export function isRight(task: Task, work: Work, given: number): boolean {
  switch (task.kind) {
    case 'near':
      return given === nearestTo(task.at, task.unit!);
    case 'order': {
      const left = task.depths!.filter((_, n) => !work.placed.includes(n));
      return task.depths![given] === Math.min(...left);
    }
    case 'visit':
      return guestsOf(task).includes(given);
    case 'guess':
      return Math.abs(given - task.at) <= CLOSE * (task.rope.to - task.rope.from);
    default:
      return given === typedAnswer(task);
  }
}

/** The rule to think about after a slip. It never says the number. */
export type Help =
  | 'helpMarks'
  | 'helpHalfMarks'
  | 'helpDirection'
  | 'helpPlaces'
  | 'helpEmpty'
  | 'helpAir'
  | 'helpClever'
  | 'helpMiddle'
  | 'helpUnit'
  | 'helpOrder'
  | 'helpFewer'
  | 'helpHalf'
  | 'helpSteps'
  | 'helpMany'
  | 'helpWay'
  | 'helpStation'
  | 'helpVisit';

export function helpFor(task: Task, work: Work, given: number): Help {
  const { rope, at } = task;
  switch (task.kind) {
    case 'read':
    case 'steer':
      // Counted from the wrong end.
      if (given === rope.from + rope.to - at) return 'helpDirection';
      if (stepsOf(rope) < 10) return 'helpSteps';
      return stepsOf(rope) > 10 ? 'helpHalfMarks' : 'helpMarks';
    case 'way':
      // How deep the station is, not how far away.
      return given === at ? 'helpStation' : 'helpWay';
    case 'visit':
      return 'helpVisit';
    case 'map':
      if (hasMany(task)) return 'helpMany';
      return String(given).length < String(at).length ? 'helpEmpty' : 'helpPlaces';
    case 'pumps':
      return task.air! < plainStrokes(task.start!, at, task.units!) ? 'helpClever' : 'helpAir';
    case 'near': {
      const low = Math.floor(at / task.unit!) * task.unit!;
      return given === low || given === low + task.unit! ? 'helpMiddle' : 'helpUnit';
    }
    case 'order': {
      const long = (n: number) => String(n).length;
      const left = task.depths!.filter((_, n) => !work.placed.includes(n));
      return long(Math.min(...left)) < long(task.depths![given]!) ? 'helpFewer' : 'helpOrder';
    }
    case 'guess':
      return 'helpHalf';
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
export function createRound(stage: DiveStage, random: Random = Math.random): RoundPlan {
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

// ---- The bubble, points and stars -------------------------------------------------------------------

/** Seconds until the bubble is up at the surface, for a middling turn. */
export const DIVE_PACES = [
  { id: 'off', label: 'paceOff', base: 0 },
  { id: 'relaxed', label: 'paceRelaxed', base: 40 },
  { id: 'normal', label: 'paceNormal', base: 24 },
  { id: 'fast', label: 'paceFast', base: 14 },
] as const;
export type DivePace = (typeof DIVE_PACES)[number]['id'];

const SHARE: Readonly<Record<TaskKind, number>> = {
  read: 1,
  steer: 1,
  map: 1,
  pumps: 1.6,
  way: 1.3,
  near: 0.8,
  visit: 1.3,
  order: 1.2,
  guess: 0.9,
};
export function bubbleSeconds(pace: DivePace, task: Task): number {
  const base = DIVE_PACES.find((item) => item.id === pace)?.base ?? 0;
  return Math.round(base * SHARE[task.kind] * (hasMany(task) ? 1.3 : 1));
}
export function parseDivePace(value: unknown): DivePace {
  return DIVE_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}

export const POINTS = { dive: 10, firstTry: 10, bubble: 15 } as const;
export interface Settled {
  readonly firstTry: boolean;
  /** Done before the bubble was up: the bonus is kept. */
  readonly inTime: boolean;
  readonly finale: boolean;
}
/** The last dive pays double, but not the bonus. */
export function divePoints({ firstTry, inTime, finale }: Settled): number {
  return (
    (POINTS.dive + (firstTry ? POINTS.firstTry : 0)) * (finale ? 2 : 1) +
    (inTime ? POINTS.bubble : 0)
  );
}
/**
 * Three stars when all but one of the round's dives were right on the first try, two for half of
 * them. A second chance won counts for the turn it came back for. The bubble never takes a star.
 */
export function roundStars(firstTries: number, turns: number): 1 | 2 | 3 {
  return firstTries >= turns - 1 ? 3 : firstTries >= Math.ceil(turns / 2) ? 2 : 1;
}
export const isMastered = (stage: DiveStage, stars: number): boolean => stars >= stage.masteryStars;
