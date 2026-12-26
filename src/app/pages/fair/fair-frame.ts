import type { Combo, Kit } from './fair-tasks';
import type { Bag, FairPart, Guest, Kind } from './fair-things';
import type { FaceSet } from './fair-twists';

/** What one bar shows, and how high it is. */
export interface BarView {
  readonly kind: Kind | null;
  /** The number or the sum on the dice it counts; "…" is written on the one for all others. */
  readonly number: number | null;
  /** Two balls that are what was wished for, or a group of the die's numbers. */
  readonly mark?: 'hit' | FaceSet;
  readonly count: number;
}
export interface TallyView {
  readonly bars: readonly BarView[];
  /** Draws so far: the world moves when it goes up. */
  readonly total: number;
  /** What came last: the balls (one per bag), the wheel's field, the dice, the bars that grew. */
  readonly kinds: readonly Kind[];
  readonly field: number;
  readonly dice: readonly number[];
  readonly grew: readonly number[];
}

export interface WaysView {
  readonly kit: Kit;
  /** One entry per place on the shelf; null is an empty one. */
  readonly shelf: readonly (Combo | null)[];
  /** The empty places are marked. Without marks the child has to know when all are there. */
  readonly marked: boolean;
  /** What the child holds: a choice per part, null where none is made yet. Null: hands empty. */
  readonly hand: readonly (number | null)[] | null;
  /** The parts to choose from lie in the shelf (how many ways?) until the turn is solved. */
  readonly menu: boolean;
  /** The place on the shelf that has the same thing already. */
  readonly twin: number | null;
}

export interface WheelView {
  readonly fields: readonly Kind[];
  readonly fixed: readonly boolean[];
  /** How many of the wheel's `WHEEL_STEPS` steps each field is wide; without it all are the same. */
  readonly widths?: readonly number[];
}

export interface GuestView {
  readonly guest: Guest;
  /** Waiting for an answer, or served: with a balloon for a first try, a lantern otherwise. */
  readonly has: 'question' | 'balloon' | 'lamp';
}

/**
 * What Rosa's stall draws: plain state from the game, never decisions. The 3D world and the flat
 * fallback both read it; `fair-layout` says where everything goes.
 */
export interface FairFrame {
  readonly turn: number;
  readonly kind: 'word' | 'more' | 'bags' | 'fill' | 'wheel' | 'dice' | 'ways' | 'count';
  readonly bags: readonly Bag[];
  /** The balls lie colour by colour (the help after a second slip), else mixed. */
  readonly sorted: boolean;
  readonly wheel: WheelView | null;
  /** The faces that show on top. */
  readonly dice: readonly number[] | null;
  readonly ways: WaysView | null;
  readonly tally: TallyView | null;
  readonly guests: readonly GuestView[];
  /** Guests the round has room for, so everybody keeps their place. */
  readonly places: number;
  /** The parts of the fair whose lamps are on. */
  readonly lit: readonly FairPart[];
  readonly solved: boolean;
  readonly finale: boolean;
  /** The round is played against the lantern: string lights hang on the stall. */
  readonly timed: boolean;
  /** How much oil the lantern has left, 1 to 0; null without a lantern. */
  readonly timer: number | null;
  readonly gone: boolean;
  readonly mood: 'wait' | 'happy' | 'oops';
  /** Goes up with every slip. */
  readonly misses: number;
}

/** Whether this bar counts everything the others do not. */
export const isRest = ({ kind, number, mark }: Omit<BarView, 'count'>): boolean =>
  !kind && number === null && !mark;

/** From one draw to the next. The worst luck comes ball by ball, slowly enough to think along. */
export const DRAW_SECONDS = { bag: 0.34, wheel: 0.46, dice: 0.16, sure: 0.75 } as const;
export const drawSeconds = (kind: FairFrame['kind']): number =>
  kind === 'wheel' ? DRAW_SECONDS.wheel : kind === 'dice' ? DRAW_SECONDS.dice : DRAW_SECONDS.bag;
/** The guest cheers before the first ball is drawn. */
export const DRAW_DELAY = 1.5;
/** Controls wait this long after a slip. */
export const MISS_SECONDS = 0.7;
/** A finished cone flies from the counter onto the shelf. */
export const SHELVE_SECONDS = 0.55;

/** The same shuffle for the same turn, so balls do not jump about while a bag is on the counter. */
export function mixedOrder(count: number, turn: number): readonly number[] {
  const order = Array.from({ length: count }, (_, n) => n);
  let state = (turn + 3) * 2654435761;
  for (let n = count - 1; n > 0; n--) {
    state = (Math.imul(state ^ (state >>> 15), 48271) + 11) >>> 0;
    const other = state % (n + 1);
    [order[n], order[other]] = [order[other], order[n]];
  }
  return order;
}
