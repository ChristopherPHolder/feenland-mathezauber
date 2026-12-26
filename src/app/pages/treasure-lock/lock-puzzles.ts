import { pick, Random, randomInt } from '../../core/random';
import { type LockCard, lockCard as card } from './lock-levels';

/** A hop spell: Pip jumps along the dial by adding, taking away, doubling or halving. */
export interface Spell {
  readonly op: '+' | '−' | '×' | '÷';
  readonly n: number;
}

/** One level of the treasure lock: the dial, the spells, and how many hops a lock should take. */
export interface LockStage extends LockCard {
  readonly max: number;
  readonly start: number;
  readonly spells: readonly Spell[];
  /** Fewest and most hops the best way to a lock may take. */
  readonly par: readonly [number, number];
  /** Thorny numbers on the dial: landing there bounces Pip back. */
  readonly thorns: number;
  /** Targets the trick is about, on a dial with these thorns; others are skipped. */
  readonly fits?: (target: number, thorns: readonly number[]) => boolean;
  /** The child plans the hops on a scroll first and then casts them all in one go. */
  readonly plan?: boolean;
}

export const ROUND_LENGTH = 6;

const plus = (n: number): Spell => ({ op: '+', n });
const minus = (n: number): Spell => ({ op: '−', n });
const times = (n: number): Spell => ({ op: '×', n });
const half: Spell = { op: '÷', n: 2 };
const third: Spell = { op: '÷', n: 3 };
const ones = (target: number) => target % 10;

/**
 * Targets that halving gets to in fewer hops than the other spells can, around the lock's thorns.
 * Halving levels keep to these, so ÷2 is always part of the best way.
 */
function halvingHelps(start: number, max: number, spells: readonly Spell[]) {
  const others = spells.filter((spell) => spell.op !== '÷');
  const known = new Map<string, readonly boolean[]>();
  return (target: number, thorns: readonly number[] = []) => {
    const key = thorns.join(',');
    let helps = known.get(key);
    if (!helps) {
      const all = hopDistances(start, max, spells, thorns);
      const without = hopDistances(start, max, others, thorns);
      helps = all.map((hops, value) => hops >= 0 && (without[value] < 0 || without[value] > hops));
      if (known.size > 64) known.clear();
      known.set(key, helps);
    }
    return helps[target] ?? false;
  };
}

const halvingBackSpells = [half, minus(1), plus(1)];
const doubleHalveSpells = [times(2), half, plus(10), minus(1)];
const thirdSpells = [third, half, plus(10), minus(1)];

export const lockStages: readonly LockStage[] = [
  {
    ...card(1),
    max: 20,
    start: 0,
    spells: [plus(5), plus(1), minus(1)],
    par: [2, 4],
    thorns: 0,
  },
  {
    ...card(2),
    max: 20,
    start: 0,
    spells: [plus(2), plus(3)],
    par: [3, 5],
    thorns: 0,
  },
  {
    ...card(10),
    max: 20,
    start: 20,
    spells: [minus(5), minus(1), plus(1)],
    par: [2, 4],
    thorns: 0,
  },
  {
    ...card(11),
    max: 20,
    start: 0,
    spells: [plus(4), minus(1)],
    par: [3, 6],
    thorns: 0,
  },
  {
    ...card(3),
    max: 50,
    start: 0,
    spells: [plus(10), plus(1)],
    par: [3, 6],
    thorns: 0,
    fits: (target) => ones(target) >= 1 && ones(target) <= 4,
  },
  {
    ...card(4),
    max: 50,
    start: 0,
    spells: [plus(10), plus(1), minus(1)],
    par: [3, 6],
    thorns: 1,
    fits: (target) => ones(target) >= 7,
  },
  {
    ...card(5),
    max: 50,
    start: 50,
    spells: [minus(10), minus(1), plus(1)],
    par: [3, 6],
    thorns: 1,
  },
  {
    ...card(12),
    max: 100,
    start: 0,
    spells: [plus(20), plus(5), plus(1), minus(1)],
    par: [3, 6],
    thorns: 1,
  },
  {
    ...card(13),
    max: 100,
    start: 45,
    spells: [plus(10), minus(10), plus(1), minus(1)],
    par: [4, 6],
    thorns: 3,
  },
  {
    ...card(14),
    max: 100,
    start: 0,
    spells: [plus(25), minus(10)],
    par: [3, 6],
    thorns: 0,
  },
  {
    ...card(15),
    max: 100,
    start: 0,
    spells: [plus(9), plus(11), minus(10)],
    par: [3, 6],
    thorns: 1,
  },
  {
    ...card(6),
    max: 40,
    start: 1,
    spells: [times(2), plus(1), minus(1)],
    par: [3, 5],
    thorns: 0,
    plan: true,
    fits: (target) => target >= 6,
  },
  {
    ...card(8),
    max: 50,
    start: 40,
    spells: halvingBackSpells,
    par: [2, 4],
    thorns: 0,
    plan: true,
    fits: halvingHelps(40, 50, halvingBackSpells),
  },
  {
    ...card(16),
    max: 60,
    start: 1,
    spells: [times(3), plus(1), minus(1)],
    par: [3, 5],
    thorns: 0,
    plan: true,
    fits: (target) => target >= 8,
  },
  {
    ...card(7),
    max: 100,
    start: 0,
    spells: [plus(10), times(2), plus(1), minus(1)],
    par: [4, 6],
    thorns: 2,
    plan: true,
  },
  {
    ...card(18),
    max: 100,
    start: 0,
    spells: [times(10), plus(1), minus(1)],
    par: [3, 6],
    thorns: 1,
    plan: true,
    fits: (target) => target >= 12,
  },
  {
    ...card(9),
    max: 100,
    start: 40,
    spells: doubleHalveSpells,
    par: [3, 6],
    thorns: 2,
    plan: true,
    fits: halvingHelps(40, 100, doubleHalveSpells),
  },
  {
    ...card(17),
    max: 100,
    start: 7,
    spells: [times(2), minus(5)],
    par: [3, 6],
    thorns: 1,
    plan: true,
  },
  {
    ...card(19),
    max: 100,
    start: 90,
    spells: thirdSpells,
    par: [3, 5],
    thorns: 2,
    plan: true,
    fits: halvingHelps(90, 100, thirdSpells),
  },
  {
    ...card(20),
    max: 100,
    start: 0,
    spells: [plus(25), times(2), minus(10), plus(1)],
    par: [4, 6],
    thorns: 5,
    plan: true,
  },
];

export const TOTAL_STAGES = lockStages.length;

export function lockStage(id: string | null | undefined): LockStage | undefined {
  const match = /^treasure-lock-([1-9]\d*)$/.exec(id ?? '');
  return match ? lockStages.find((stage) => stage.stage === Number(match[1])) : undefined;
}

/**
 * Where a level sits in the list, counting from 1. Ids keep their stage number for saved
 * progress, but new levels are slotted in by difficulty, so the number a child sees is this.
 */
export function lockPosition(stage: LockStage): number {
  return lockStages.indexOf(stage) + 1;
}

export function spellText(spell: Spell): string {
  return `${spell.op}${spell.n}`;
}

/** Whether a spell cannot work on this number at all: an odd number cannot be halved. */
export function unsplittable(value: number, spell: Spell): boolean {
  return spell.op === '÷' && value % spell.n !== 0;
}

/** Where a hop lands, or null when it would leave the dial or the number cannot be split. */
export function cast(value: number, spell: Spell, max: number): number | null {
  if (unsplittable(value, spell)) return null;
  const next =
    spell.op === '+'
      ? value + spell.n
      : spell.op === '−'
        ? value - spell.n
        : spell.op === '×'
          ? value * spell.n
          : value / spell.n;
  return next < 0 || next > max ? null : next;
}

/** One lock to open: Pip starts on `start` and must land exactly on `target`. */
export interface LockPuzzle {
  readonly start: number;
  readonly target: number;
  readonly max: number;
  readonly spells: readonly Spell[];
  readonly thorns: readonly number[];
  /** A gem lies on a number Pip can visit on the way, at most one hop off a best way, or nowhere. */
  readonly gem: number | null;
  /** The fewest hops that open the lock. */
  readonly par: number;
}

/** Fewest hops from `start` to every number on the dial (-1 where Pip cannot get to). */
export function hopDistances(
  start: number,
  max: number,
  spells: readonly Spell[],
  thorns: readonly number[] = [],
): number[] {
  const distance = Array<number>(max + 1).fill(-1);
  distance[start] = 0;
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const value = queue[head];
    for (const spell of spells) {
      const next = cast(value, spell, max);
      if (next === null || distance[next] !== -1 || thorns.includes(next)) continue;
      distance[next] = distance[value] + 1;
      queue.push(next);
    }
  }
  return distance;
}

/** A random best way from `start` to `target`, as the numbers Pip lands on (target included). */
export function bestPath(
  puzzle: Pick<LockPuzzle, 'start' | 'target' | 'max' | 'spells' | 'thorns'>,
  random: Random = Math.random,
): number[] {
  const distance = hopDistances(puzzle.start, puzzle.max, puzzle.spells, puzzle.thorns);
  if (distance[puzzle.target] < 0) return [];
  const path = [puzzle.target];
  let value = puzzle.target;
  while (value !== puzzle.start) {
    const here = value;
    const before = distance
      .map((hops, from) => ({ hops, from }))
      .filter(
        ({ hops, from }) =>
          hops === distance[here] - 1 &&
          puzzle.spells.some((spell) => cast(from, spell, puzzle.max) === here),
      )
      .map(({ from }) => from);
    value = pick(random, before);
    if (value !== puzzle.start) path.unshift(value);
  }
  return path;
}

/**
 * One lock for a stage. The last lock of a round is the big chest: it asks for the most hops.
 * Thorns never sit on the start or the target, and a lock always has a way through.
 */
export function createLock(
  stage: LockStage,
  options: { big?: boolean; avoid?: readonly number[] } = {},
  random: Random = Math.random,
): LockPuzzle {
  const [low, high] = stage.par;
  for (let attempt = 0; attempt < 60; attempt++) {
    const thornCount = attempt < 40 ? stage.thorns : 0;
    const thorns: number[] = [];
    while (thorns.length < thornCount) {
      const thorn = randomInt(random, 1, stage.max - 1);
      if (thorn !== stage.start && !thorns.includes(thorn)) thorns.push(thorn);
    }
    const distance = hopDistances(stage.start, stage.max, stage.spells, thorns);
    const candidates = distance
      .map((hops, target) => ({ hops, target }))
      .filter(
        ({ hops, target }) =>
          target !== stage.start &&
          !thorns.includes(target) &&
          !options.avoid?.includes(target) &&
          hops >= low &&
          hops <= high &&
          (stage.fits?.(target, thorns) ?? true),
      );
    if (!candidates.length) continue;
    const longest = Math.max(...candidates.map(({ hops }) => hops));
    const pool = options.big
      ? candidates.filter(({ hops }) => hops === longest)
      : candidates.filter(({ hops }) => hops < longest || longest === low);
    const { target, hops } = pick(random, pool.length ? pool : candidates);
    const base = { start: stage.start, target, max: stage.max, spells: stage.spells, thorns };
    const spots = gemSpots({ ...base, par: hops });
    return { ...base, par: hops, gem: spots.length ? pick(random, spots) : null };
  }
  throw new Error(`No lock fits stage ${stage.stage}`);
}

/**
 * Numbers a gem may lie on: any number Pip can land on and still open the lock within one hop
 * more than the fewest. Some lie on a best way and some just off it, so a gem never gives away a
 * stop on the shortest route; fetching one off the way costs a hop.
 */
export function gemSpots(
  puzzle: Pick<LockPuzzle, 'start' | 'target' | 'max' | 'spells' | 'thorns' | 'par'>,
): number[] {
  const { start, target, max, spells, thorns, par } = puzzle;
  const there = hopDistances(start, max, spells, thorns);
  return there.flatMap((hops, value) => {
    if (hops <= 0 || value === target || hops > par) return [];
    const onward = hopDistances(value, max, spells, thorns)[target];
    return onward >= 0 && hops + onward <= par + 1 ? [value] : [];
  });
}

/** Six locks, easier first, with the big chest last and no target twice. */
export function createRound(stage: LockStage, random: Random = Math.random): LockPuzzle[] {
  const locks: LockPuzzle[] = [];
  for (let index = 0; index < ROUND_LENGTH; index++)
    locks.push(
      createLock(
        stage,
        { big: index === ROUND_LENGTH - 1, avoid: locks.map((lock) => lock.target) },
        random,
      ),
    );
  const [last] = locks.splice(ROUND_LENGTH - 1, 1);
  return [...locks.sort((a, b) => a.par - b.par), last];
}

/**
 * Whether Pip can still get from `value` to the lock's keyhole with its spells, going round the
 * thorns. Pip can hop past the keyhole with no spell that hops back (only + spells), or end up
 * 1 short when the smallest hop is +2.
 */
export function canReach(
  puzzle: Pick<LockPuzzle, 'target' | 'max' | 'spells' | 'thorns'>,
  value: number,
): boolean {
  return hopDistances(value, puzzle.max, puzzle.spells, puzzle.thorns)[puzzle.target] >= 0;
}

/**
 * The chest whose lock comes back for a second try before the big chest: the one opened with the
 * fewest keys, the later one on a tie, or none when every chest won all three keys.
 */
export function encoreSlot(keys: readonly number[]): number | null {
  let slot: number | null = null;
  keys.forEach((won, index) => {
    if (won < 3 && (slot === null || won <= keys[slot])) slot = index;
  });
  return slot;
}

/** Three keys at par, two for a couple of extra hops, one for any opened lock. */
export function lockStars(hops: number, par: number): 1 | 2 | 3 {
  return hops <= par ? 3 : hops <= par + 2 ? 2 : 1;
}

/**
 * Keys for an opened lock: the hops it took, less one key for every plan that missed. Any opened
 * lock still wins one.
 */
export function lockKeys(hops: number, par: number, misses = 0): 1 | 2 | 3 {
  return Math.max(1, lockStars(hops, par) - misses) as 1 | 2 | 3;
}

/**
 * A lock the child could do, for the play history: no plan missed and at most two hops too many.
 * A slightly longer way still adds and takes away correctly, so it costs a key but is not wrong.
 */
export function openedCleanly(hops: number, par: number, misses: number): boolean {
  return misses === 0 && lockStars(hops, par) >= 2;
}

/** How many spells fit on the planning scroll: the fewest hops and two to spare. */
export function scrollSize(par: number): number {
  return par + 2;
}

/** How a cast plan ended. */
export type PlanEnd = 'open' | 'short' | 'thorn' | 'blocked';

/** What happens when Pip hops a whole plan from the start number. */
export interface PlanRun {
  /** The numbers Pip lands on, in order: a thorn is the last one, and Pip bounces off it. */
  readonly landings: readonly number[];
  /** The spells cast: a plan stops at the keyhole, on a thorn, or before a spell that can't work. */
  readonly cast: readonly Spell[];
  readonly end: PlanEnd;
}

/**
 * Hops a planned list of spells from the lock's start. The chest opens as soon as Pip lands on
 * the keyhole, even with spells left on the scroll. A thorn stops the plan, and so does a spell
 * Pip cannot cast where it stands (off the dial, or halving an odd number).
 */
export function runPlan(
  puzzle: Pick<LockPuzzle, 'start' | 'target' | 'max' | 'thorns'>,
  plan: readonly Spell[],
): PlanRun {
  const landings: number[] = [];
  let value = puzzle.start;
  for (const [index, spell] of plan.entries()) {
    const next = cast(value, spell, puzzle.max);
    if (next === null) return { landings, cast: plan.slice(0, index), end: 'blocked' };
    landings.push(next);
    const done = plan.slice(0, index + 1);
    if (puzzle.thorns.includes(next)) return { landings, cast: done, end: 'thorn' };
    if (next === puzzle.target) return { landings, cast: done, end: 'open' };
    value = next;
  }
  return { landings, cast: plan, end: 'short' };
}

/** The round's stars from every lock's keys: one slip still earns three. */
export function roundStars(keys: readonly number[]): 1 | 2 | 3 {
  const total = keys.reduce((sum, value) => sum + value, 0);
  return total >= ROUND_LENGTH * 3 - 1 ? 3 : total >= ROUND_LENGTH * 2 ? 2 : 1;
}

export function isMastered(keys: readonly number[]): boolean {
  return roundStars(keys) >= 2;
}

/** Three perfect locks in a row start the treasure fever: chest coins count double. */
export const FEVER_STREAK = 3;

export interface ChestHaul {
  readonly stars: number;
  readonly gem: boolean;
  readonly crystal: boolean;
  readonly streak: number;
  readonly big: boolean;
}

/** Coins for one opened chest. */
export function chestCoins(haul: ChestHaul): number {
  const chest = haul.stars * 10 * (haul.big ? 2 : 1) * (haul.streak >= FEVER_STREAK ? 2 : 1);
  return chest + (haul.gem ? 10 : 0) + (haul.crystal ? 15 : 0);
}

/** How long the hourglass runs for one lock: longer for locks that need more hops. */
export const LOCK_PACES = [
  { id: 'off', label: 'paceOff', base: 0, perHop: 0 },
  { id: 'relaxed', label: 'paceRelaxed', base: 20, perHop: 8 },
  { id: 'normal', label: 'paceNormal', base: 10, perHop: 5 },
  { id: 'fast', label: 'paceFast', base: 6, perHop: 3 },
] as const;

export type LockPace = (typeof LOCK_PACES)[number]['id'];

export function hourglassSeconds(pace: LockPace, par: number): number {
  const option = LOCK_PACES.find((item) => item.id === pace)!;
  return option.base ? option.base + option.perHop * par : 0;
}

export function parseLockPace(value: unknown): LockPace {
  return LOCK_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}
