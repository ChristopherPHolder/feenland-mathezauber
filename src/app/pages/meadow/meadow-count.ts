import type { Sheet, Visitor } from './meadow-levels';

/**
 * The count: creatures cross the meadow path one after another and the child taps the matching
 * tally button for each. Pure and clock-driven: every function takes the game time in seconds,
 * so the page, the 3D world, the flat scene and the tests all agree on where everyone is.
 */

/** How fast the creatures come. "No rush" lets each one wait on the path until it is counted. */
export const MEADOW_PACES = [
  { id: 'off', label: 'paceOff', gap: 0 },
  { id: 'relaxed', label: 'paceRelaxed', gap: 3.4 },
  { id: 'normal', label: 'paceNormal', gap: 2.5 },
  { id: 'fast', label: 'paceFast', gap: 1.8 },
] as const;

export type MeadowPace = (typeof MEADOW_PACES)[number]['id'];

export function parseMeadowPace(value: unknown): MeadowPace {
  return MEADOW_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}

/** Where a waiting creature stops on the path in "No rush": the middle, in front of Fern. */
export const HOLD_AT = 0.5;
/** Seconds a creature takes to cross when nothing hurries it. */
const CALM_CROSSING = 5.5;
/** The moon moth drifts across more slowly than the rest, and never waits. */
const MOTH_SLOWER = 1.7;
/** A short breath before the first creature, and before the next one in "No rush". */
const LEAD_IN = 0.8;
const NEXT_AFTER_COUNT = 0.6;
/** Calm motion slows the creatures down (and the world drops their bounce). */
export const CALM_SLOWER = 1.35;

export interface Walker {
  readonly id: number;
  readonly kind: Visitor;
  /** The category on the tally, -1 for the moon moth. */
  readonly category: number;
  /** Game time it stepped onto the path, shifted forward when it waited to be counted. */
  readonly start: number;
  readonly duration: number;
  /** It stops at `HOLD_AT` until it is counted. */
  readonly waits: boolean;
  readonly counted: boolean;
  /** It reached the end of the path without a tally mark. */
  readonly missed: boolean;
}

export interface CountState {
  /** How many creatures of the order have stepped onto the path. */
  readonly sent: number;
  readonly nextAt: number;
  readonly walkers: readonly Walker[];
  readonly tally: readonly number[];
  readonly missed: number;
  /** Taps on a button no crossing creature matched. */
  readonly wrong: number;
  readonly moth: 'away' | 'out' | 'spotted' | 'gone';
  readonly done: boolean;
}

export interface CountRules {
  readonly pace: MeadowPace;
  /** Calm motion: everyone walks a little slower. */
  readonly calm: boolean;
}

export function startCount(sheet: Sheet, now: number): CountState {
  return {
    sent: 0,
    nextAt: now + LEAD_IN,
    walkers: [],
    tally: sheet.kinds.map(() => 0),
    missed: 0,
    wrong: 0,
    moth: sheet.moth >= 0 ? 'away' : 'gone',
    done: false,
  };
}

const gapOf = (rules: CountRules) =>
  (MEADOW_PACES.find((pace) => pace.id === rules.pace)?.gap ?? 0) * (rules.calm ? CALM_SLOWER : 1);

/** Seconds one creature takes from one end of the path to the other. */
export function crossingTime(rules: CountRules): number {
  const gap = gapOf(rules);
  return gap ? gap * 2.3 : CALM_CROSSING * (rules.calm ? CALM_SLOWER : 1);
}

/** How far along the path a creature is at `now`, from 0 (stepping on) to 1 (gone). */
export function walkerProgress(walker: Walker, now: number): number {
  const raw = (now - walker.start) / walker.duration;
  return walker.waits && !walker.counted ? Math.min(raw, HOLD_AT) : raw;
}

/** On the path and still to be counted. */
const open = (walker: Walker, now: number) =>
  !walker.counted && !walker.missed && walkerProgress(walker, now) < 1 && walker.category >= 0;

/**
 * Moves the count on to `now`: sends the next creatures out, lets the moon moth out at its
 * moment, marks creatures that left the path uncounted, and finishes once everyone is gone.
 */
export function advance(
  state: CountState,
  sheet: Sheet,
  now: number,
  rules: CountRules,
): CountState {
  if (state.done) return state;
  const gap = gapOf(rules);
  const duration = crossingTime(rules);
  let { sent, nextAt, moth } = state;
  let walkers = [...state.walkers];
  while (sent < sheet.order.length && now >= nextAt) {
    // In "No rush" the next one waits until everyone on the path has been counted.
    if (!gap && walkers.some((walker) => open(walker, now))) break;
    const category = sheet.order[sent];
    walkers.push({
      id: sent,
      kind: sheet.kinds[category],
      category,
      start: nextAt,
      duration,
      waits: !gap,
      counted: false,
      missed: false,
    });
    if (moth === 'away' && sent === sheet.moth) {
      moth = 'out';
      walkers.push({
        id: 999,
        kind: 'moth',
        category: -1,
        start: nextAt + duration * 0.15,
        duration: duration * MOTH_SLOWER,
        waits: false,
        counted: false,
        missed: false,
      });
    }
    sent++;
    nextAt = gap ? nextAt + gap : Infinity;
  }
  let missed = state.missed;
  walkers = walkers.map((walker) => {
    if (walker.counted || walker.missed || walkerProgress(walker, now) < 1) return walker;
    if (walker.category >= 0) missed++;
    return { ...walker, missed: true };
  });
  const mothWalker = walkers.find((walker) => walker.kind === 'moth');
  if (moth === 'out' && mothWalker && walkerProgress(mothWalker, now) >= 1) moth = 'gone';
  // Creatures fade from the list a moment after they leave, so the path stays light.
  walkers = walkers.filter((walker) => walkerProgress(walker, now) < 1.3);
  const done = sent >= sheet.order.length && walkers.length === 0;
  return { ...state, sent, nextAt, walkers, missed, moth, done };
}

export type TapResult =
  | { readonly result: 'counted'; readonly state: CountState; readonly walker: Walker }
  | { readonly result: 'wrong'; readonly state: CountState; readonly waiting: Visitor | null }
  | { readonly result: 'empty'; readonly state: CountState };

/**
 * A tap on a tally button. It counts the creature of that kind that has been on the path the
 * longest. A tap no creature on the path matches adds no mark: tallies stay honest, and only a
 * creature that slipped past makes them less exact.
 */
export function tapTally(
  state: CountState,
  sheet: Sheet,
  category: number,
  now: number,
  rules: CountRules,
): TapResult {
  const onPath = state.walkers.filter((walker) => open(walker, now));
  const target = onPath.find((walker) => walker.category === category);
  if (!target) {
    if (!onPath.length) return { result: 'empty', state };
    return {
      result: 'wrong',
      state: { ...state, wrong: state.wrong + 1 },
      waiting: onPath[0].kind,
    };
  }
  // A creature waiting in the middle walks on from where it stood.
  const held = target.waits && (now - target.start) / target.duration >= HOLD_AT;
  const start = held ? now - HOLD_AT * target.duration : target.start;
  const walker = { ...target, counted: true, start };
  const tally = state.tally.map((n, i) => (i === category ? n + 1 : n));
  const walkers = state.walkers.map((item) => (item.id === target.id ? walker : item));
  let next: CountState = { ...state, tally, walkers };
  if (!gapOf(rules)) next = { ...next, nextAt: now + NEXT_AFTER_COUNT };
  return { result: 'counted', state: advance(next, sheet, now, rules), walker };
}

/** The moon moth button: spotted while it is still on the path. */
export function spotMoth(state: CountState, now: number): CountState {
  const moth = state.walkers.find((walker) => walker.kind === 'moth');
  if (state.moth !== 'out' || !moth || walkerProgress(moth, now) >= 1) return state;
  return {
    ...state,
    moth: 'spotted',
    walkers: state.walkers.map((walker) =>
      walker === moth ? { ...walker, counted: true } : walker,
    ),
  };
}

/** Whether the moon moth is fluttering past right now, so its button shows. */
export function mothOut(state: CountState): boolean {
  return state.moth === 'out';
}
