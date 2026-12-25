import type { Help } from './picky-game';
import type { PickyNeeds } from './picky-layout';
import type { Eaters, PickyTask } from './picky-stages';
import type { ThingId } from './picky-things';

/** Something on its way: to whoever eats it, or to somebody who spits it out. */
export interface Meal {
  /** A number of its own for everything that is served. */
  readonly n: number;
  readonly id: ThingId;
  /** Where it was on the table. */
  readonly place: number;
  /** Who tastes it, and who likes it. */
  readonly to: Eaters;
  readonly who: Eaters;
}
/**
 * Everything a scene needs to draw one moment. The 3D world and the flat scene draw the same frame
 * and decide nothing.
 */
export interface PickyFrame {
  /** A number of its own for every fresh table. */
  readonly game: number;
  /** What each monster looks like, as a number in `LOOKS`. */
  readonly guests: readonly number[];
  readonly table: readonly (ThingId | null)[];
  /** So many answers lie on the table all the time. */
  readonly cards: number;
  /** The words are under the things. */
  readonly words: boolean;
  readonly meal: Meal | null;
  /** two: this one is given to somebody next. */
  readonly chosen: number | null;
  /** The place under a mouse. */
  readonly cursor: number | null;
  readonly help: Pick<Help, 'places'> | null;
  /** Whose turn it is to be guessed; the others look on. */
  readonly asked: number | null;
  /** How often the bell has rung, and how near the next time is (0 to 1). */
  readonly bells: number;
  readonly near: number | null;
  readonly mood: 'play' | 'glad' | 'sad' | 'party';
  /** In a film: nothing is above the scene. */
  readonly whole?: boolean;
}
/** How big somebody is: with two at the table the one whose turn it is leans forward. */
export const turnOf = ({ asked, guests, mood }: PickyFrame, n: number): number =>
  asked === null || guests.length < 2 || mood === 'party' ? 1 : asked === n ? 1.06 : 0.88;
/** What has to have its place. The feast has a cake in the middle of the table. */
export const needsOf = (frame: PickyFrame, timed: boolean): PickyNeeds =>
  frame.mood === 'party'
    ? { guests: frame.guests.length, things: 3, cards: 0, together: false, words: false, timed }
    : {
        guests: frame.guests.length,
        things: frame.table.length,
        cards: frame.cards,
        together: frame.cards > 0,
        words: frame.words,
        timed,
        whole: frame.whole,
      };
/** The same for a table, with its answers: they come when everything is eaten, or lie there all the time. */
export const needsOfTask = (
  { kind, rules, things, cards, words }: PickyTask,
  timed: boolean,
  whole = false,
): PickyNeeds => ({
  whole,
  guests: rules.length,
  things: things.length,
  cards: cards[0]!.length,
  together: kind === 'bites',
  words,
  timed,
});

/** On its way into the mouth, and out again. */
export const FLY = 0.42;
export const TASTES = 0.62;
/** After that the next one may be served. */
export const SERVES = FLY + TASTES * 0.75;
/** A wrong answer: a moment to look at why. */
export const LOOKS_AT = 3.6;
/** Somebody has been guessed. */
export const GUESSED = 1.7;
/** The table is cleared, and the answers come. */
export const CLEARS = 0.6;
/** The feast at the end, before the finish card comes. */
export const PARTY = 4;
