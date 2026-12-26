import type { Luggage, Thing } from './express-things';

/**
 * The exact part of the riddles: what a clue says, whether a seating keeps it, which seatings keep
 * them all, and how a child gets there one clue at a time. Nothing here is random or knows words.
 *
 * A train is read from the engine: place 0 is the first carriage, right behind the engine. "Before"
 * always means towards the engine and "behind" away from it, whichever way the train is drawn.
 */

/** A place in the train by its name. "Middle" only exists in a train with an odd number of cars. */
export type Place = 'first' | 'second' | 'third' | 'middle' | 'nextToLast' | 'last';

/** What happens in the overtaking riddle; places count from 1, as they are said. */
export type Overtaking =
  /** You overtake the runner in this place. */
  | { readonly type: 'pass'; readonly place: number }
  /** You overtake the runner who is second to last. */
  | { readonly type: 'passNextToLast' }
  /** You are in place `from` and overtake `count` runners. */
  | { readonly type: 'passMany'; readonly from: number; readonly count: number }
  /** You are in place `from` and `count` runners overtake you. */
  | { readonly type: 'passed'; readonly from: number; readonly count: number }
  /** You are in place `from`, overtake `up` runners, and then `down` runners overtake you. */
  | {
      readonly type: 'chase';
      readonly from: number;
      readonly up: number;
      readonly down: number;
    }
  /** You have overtaken `count` runners and are in place `now`: where did you come from? */
  | { readonly type: 'before'; readonly now: number; readonly count: number };

export type Clue =
  /** In the first carriage, or: not in the first carriage. */
  | { readonly kind: 'at'; readonly who: Thing; readonly place: Place; readonly not?: true }
  /** In one of these two carriages. */
  | { readonly kind: 'either'; readonly who: Thing; readonly place: Place; readonly or: Place }
  /** Exactly so many carriages are between the two, whichever of them is in front. */
  | { readonly kind: 'apart'; readonly who: Thing; readonly of: Thing; readonly count: 1 | 2 }
  /** Nearer the engine than `of`; `close` is directly in front of it. */
  | { readonly kind: 'before'; readonly who: Thing; readonly of: Thing; readonly close: boolean }
  /** Further from the engine than `of`; `close` is directly behind it. */
  | { readonly kind: 'behind'; readonly who: Thing; readonly of: Thing; readonly close: boolean }
  /** In the carriage before or behind `of`. */
  | { readonly kind: 'beside'; readonly who: Thing; readonly of: Thing; readonly not?: true }
  /** One of the two is somewhere before, the other somewhere behind. */
  | { readonly kind: 'between'; readonly who: Thing; readonly of: Thing; readonly and: Thing }
  /** In the same carriage as this piece of luggage. */
  | { readonly kind: 'with'; readonly who: Thing; readonly of: Luggage; readonly not?: true }
  /** This is my height or weight. */
  | { readonly kind: 'value'; readonly who: Thing; readonly value: number; readonly not?: true }
  /** Taller or heavier than `of`, by so much or by an amount that is not said. */
  | { readonly kind: 'more'; readonly who: Thing; readonly of: Thing; readonly by: number | null }
  | { readonly kind: 'less'; readonly who: Thing; readonly of: Thing; readonly by: number | null }
  /** Twice as heavy as `of`, or half as heavy. */
  | { readonly kind: 'double'; readonly who: Thing; readonly of: Thing }
  | { readonly kind: 'half'; readonly who: Thing; readonly of: Thing }
  /** The tallest or heaviest of all, and the smallest or lightest. */
  | { readonly kind: 'most'; readonly who: Thing }
  | { readonly kind: 'least'; readonly who: Thing }
  | { readonly kind: 'overtake'; readonly who: 'you'; readonly ask: Overtaking };

/** What there is to seat: groups of as many things as there are places, one of each to a place. */
export interface Setting {
  readonly size: number;
  readonly groups: readonly (readonly Thing[])[];
  /** Heights or weights, smallest first: then a place is a rank among them, not a carriage. */
  readonly values?: readonly number[];
}

/** Which place each thing has, counted from 0. Whoever is missing still waits on the platform. */
export type Seating = Readonly<Partial<Record<Thing, number>>>;

/** Everybody a clue speaks of. */
export function named(clue: Clue): readonly Thing[] {
  if (clue.kind === 'between') return [clue.who, clue.of, clue.and];
  return 'of' in clue ? [clue.who, clue.of] : [clue.who];
}

/** The place a name stands for in a train of this size, or -1 where there is no such place. */
export function placeAt(place: Place, size: number): number {
  switch (place) {
    case 'first':
      return 0;
    case 'second':
      return size > 1 ? 1 : -1;
    case 'third':
      return size > 2 ? 2 : -1;
    case 'middle':
      return size % 2 ? (size - 1) / 2 : -1;
    case 'nextToLast':
      return size - 2;
    case 'last':
      return size - 1;
  }
}

/** The place you begin in, counted from 1. */
export function startOf(ask: Overtaking, size: number): number {
  switch (ask.type) {
    case 'pass':
      return ask.place + 1;
    case 'passNextToLast':
      return size;
    case 'before':
      return ask.now;
    default:
      return ask.from;
  }
}
/** One place at a time: forwards past somebody (−1), or back when somebody comes past (+1). */
function stepsOf(ask: Overtaking): readonly number[] {
  const steps = (count: number, step: number) => Array.from({ length: count }, () => step);
  switch (ask.type) {
    case 'passMany':
      return steps(ask.count, -1);
    case 'passed':
    // To find out where you were, the race runs backwards.
    case 'before':
      return steps(ask.count, 1);
    case 'chase':
      return [...steps(ask.up, -1), ...steps(ask.down, 1)];
    default:
      return [-1];
  }
}

/** Runs the race of the overtaking riddle and says which place you end up in, counted from 1. */
export function runRace(ask: Overtaking, size: number): number {
  let at = startOf(ask, size);
  for (const step of stepsOf(ask)) {
    if (at < 1 || at > size) return -1;
    at += step;
  }
  return at < 1 || at > size ? -1 : at;
}

/**
 * Whether a seating keeps the clue. `null` while somebody it speaks of has no place yet: then
 * nobody can say.
 */
export function status(clue: Clue, seating: Seating, { size, values }: Setting): boolean | null {
  const at = seating[clue.who];
  if (at === undefined) return null;
  const kept = (yes: boolean) => ('not' in clue && clue.not ? !yes : yes);
  switch (clue.kind) {
    case 'at':
      return kept(at === placeAt(clue.place, size));
    case 'either':
      return at === placeAt(clue.place, size) || at === placeAt(clue.or, size);
    case 'value':
      return kept(values?.[at] === clue.value);
    case 'most':
      return at === size - 1;
    case 'least':
      return at === 0;
    case 'overtake':
      return at + 1 === runRace(clue.ask, size);
  }
  const of = seating[clue.of];
  if (of === undefined) return null;
  switch (clue.kind) {
    case 'before':
      return clue.close ? at === of - 1 : at < of;
    case 'behind':
      return clue.close ? at === of + 1 : at > of;
    case 'beside':
      return kept(Math.abs(at - of) === 1);
    case 'apart':
      return Math.abs(at - of) === clue.count + 1;
    case 'with':
      return kept(at === of);
    case 'double':
      return values![at]! === 2 * values![of]!;
    case 'half':
      return 2 * values![at]! === values![of]!;
    case 'more':
    case 'less': {
      const gap = clue.kind === 'more' ? values![at]! - values![of]! : values![of]! - values![at]!;
      return clue.by === null ? gap > 0 : gap === clue.by;
    }
    case 'between': {
      const and = seating[clue.and];
      if (and === undefined) return null;
      return (of < at && at < and) || (and < at && at < of);
    }
  }
}

/** The clue is kept: everybody it speaks of has a place, and the places are as it says. */
export const holds = (clue: Clue, seating: Seating, setting: Setting): boolean =>
  status(clue, seating, setting) === true;

function permutations(count: number): readonly (readonly number[])[] {
  if (count === 0) return [[]];
  return permutations(count - 1).flatMap((one) =>
    Array.from({ length: count }, (_, at) => [...one.slice(0, at), count - 1, ...one.slice(at)]),
  );
}

/** Every way to seat everybody. */
export function allSeatings({ size, groups }: Setting): readonly Seating[] {
  const orders = permutations(size);
  let all: Partial<Record<Thing, number>>[] = [{}];
  for (const group of groups)
    all = all.flatMap((one) =>
      // The child in the overtaking riddle runs alone among nobody in particular.
      group.length < size
        ? Array.from({ length: size }, (_, place) => ({ ...one, [group[0]!]: place }))
        : orders.map((order) => {
            const next = { ...one };
            group.forEach((thing, index) => (next[thing] = order[index]!));
            return next;
          }),
    );
  return all;
}

/** Every seating that keeps all the clues. A riddle has exactly one. */
export function solve(clues: readonly Clue[], setting: Setting): readonly Seating[] {
  return allSeatings(setting).filter((one) => clues.every((clue) => holds(clue, one, setting)));
}

/** The clues nobody needs: without any one of them there is still only one solution. */
export function superfluous(clues: readonly Clue[], setting: Setting): readonly number[] {
  return clues.flatMap((_, index) =>
    solve(
      clues.filter((__, other) => other !== index),
      setting,
    ).length === 1
      ? [index]
      : [],
  );
}

// ---- Step by step --------------------------------------------------------------------------------------

/** One look at one clue. */
export interface Step {
  /** Which clue, by its place in the list. */
  readonly clue: number;
  /** Who can be seated now. Nobody, when the clue only rules places out. */
  readonly seats: readonly Thing[];
}
export interface Deduction {
  readonly steps: readonly Step[];
  /** Everybody has a seat in the end, without guessing and without two clues at once. */
  readonly solved: boolean;
}

/** How hard a riddle is: every look at a clue counts, and one that seats nobody counts twice. */
export const effort = ({ steps }: Deduction): number =>
  steps.length + steps.filter(({ seats }) => !seats.length).length;

/**
 * Solves a riddle the way a child does: one clue at a time, seating whoever has only one place
 * left. Before it settles for a clue that only rules something out (a "not here" on a carriage),
 * it looks through all of them for one that gives a seat.
 */
export function deduce(clues: readonly Clue[], setting: Setting): Deduction {
  const { size, groups } = setting;
  const all = (1 << size) - 1;
  let open = new Map<Thing, number>(groups.flat().map((thing) => [thing, all]));
  const steps: Step[] = [];
  const count = (one: Map<Thing, number>) => [...one.values()].reduce((sum, n) => sum + bits(n), 0);
  const seated = (one: Map<Thing, number>) =>
    [...one].filter(([, places]) => bits(places) === 1).map(([thing]) => thing);

  while (seated(open).length < open.size) {
    let best: { step: Step; after: Map<Thing, number>; left: number } | null = null;
    const before = seated(open);
    for (const [index, clue] of clues.entries()) {
      const after = settle(narrow(clue, open, setting), groups, all);
      const left = count(after);
      if (left === count(open)) continue;
      const seats = seated(after).filter((thing) => !before.includes(thing));
      const direct = seats.length > 0;
      const better = !best || (direct ? !best.step.seats.length : left < best.left);
      if (better && !(best?.step.seats.length && !direct))
        best = { step: { clue: index, seats }, after, left };
      if (direct) break;
    }
    if (!best) return { steps, solved: false };
    steps.push(best.step);
    open = best.after;
  }
  return { steps, solved: true };
}

function bits(places: number): number {
  let count = 0;
  for (let rest = places; rest; rest &= rest - 1) count++;
  return count;
}

/** Keeps only the places that can still make the clue true. */
function narrow(
  clue: Clue,
  open: ReadonlyMap<Thing, number>,
  setting: Setting,
): Map<Thing, number> {
  const things = named(clue);
  const group = (thing: Thing) => setting.groups.findIndex((one) => one.includes(thing));
  const able = things.map(() => 0);
  const seating: Partial<Record<Thing, number>> = {};
  const go = (index: number) => {
    if (index === things.length) {
      if (holds(clue, seating, setting))
        things.forEach((thing, at) => (able[at]! |= 1 << seating[thing]!));
      return;
    }
    const thing = things[index]!;
    for (let place = 0; place < setting.size; place++) {
      if (!(open.get(thing)! & (1 << place))) continue;
      const taken = things
        .slice(0, index)
        .some((other) => group(other) === group(thing) && seating[other] === place);
      if (taken) continue;
      seating[thing] = place;
      go(index + 1);
    }
    delete seating[thing];
  };
  go(0);
  const next = new Map(open);
  things.forEach((thing, at) => next.set(thing, able[at]!));
  return next;
}

/** What follows by itself: a taken place is nobody else's, and the last one left takes the last. */
function settle(
  open: Map<Thing, number>,
  groups: readonly (readonly Thing[])[],
  all: number,
): Map<Thing, number> {
  for (let changed = true; changed;) {
    changed = false;
    for (const group of groups) {
      for (const thing of group) {
        const mine = open.get(thing)!;
        if (bits(mine) !== 1) continue;
        for (const other of group) {
          if (other === thing || !(open.get(other)! & mine)) continue;
          open.set(other, open.get(other)! & ~mine);
          changed = true;
        }
      }
      for (let place = 1; group.length > 1 && place <= all; place <<= 1) {
        const able = group.filter((thing) => open.get(thing)! & place);
        if (able.length !== 1 || open.get(able[0]!) === place) continue;
        open.set(able[0]!, place);
        changed = true;
      }
    }
  }
  return open;
}
