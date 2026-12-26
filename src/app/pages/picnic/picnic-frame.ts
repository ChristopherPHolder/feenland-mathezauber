import type { CloseUp } from './picnic-close-up';
import type { Fraction } from './fractions';
import type { Food, Measure, TaskKind } from './picnic-levels';
import type { FriendKind } from './picnic-friends';
import type { TablePlan } from './picnic-table';

/** One food on the blanket: its pieces as shares of the whole, and which have jam. */
export interface FoodOnBlanket {
  readonly food: Food;
  readonly sizes: readonly number[];
  readonly shaded: readonly boolean[];
  /** The second friend's pieces, and pieces already eaten. */
  readonly second?: readonly boolean[];
  readonly gone?: readonly boolean[];
  /** Under a cloth: the child reasons from the friends and the fraction. */
  readonly covered: boolean;
}

/** What the picnic scene draws: plain state from the game, never decisions. */
export interface PicnicFrame {
  /** Which share of the round this is, so the scene sets the blanket afresh. */
  readonly share: number;
  readonly kind: TaskKind;
  /**
   * What the camera is close to: the one food a child cuts or reads, until it is shared; the two
   * blankets of a comparison; the plates and the basket; the jug or the clock.
   */
  readonly close: CloseUp | null;
  /** How the plates stand while berries are shared. */
  readonly table: TablePlan | null;
  /** The time track lies over the top of the picture. */
  readonly timed: boolean;
  /** The food in the middle; two on a comparison (left and right); none for berries. */
  readonly foods: readonly FoodOnBlanket[];
  /** Berries: in the basket, on each plate, and how many of the last plates are for later. */
  readonly berries: {
    readonly basket: number;
    readonly plates: readonly number[];
    readonly later: number;
  } | null;
  /** A lemonade jug or a picnic clock filled to a fraction. A metre is a ribbon in `foods`. */
  readonly measure: { readonly unit: Exclude<Measure, 'metre'>; readonly share: Fraction } | null;
  /** The friends at the blanket, left to right. */
  readonly guests: readonly FriendKind[];
  /** The question is about the first friend, who waves until it is answered. */
  readonly named: boolean;
  /**
   * "Who gets more?" with one piece each: the friends round the left pie and round the right
   * one, so more friends and smaller slices show at a glance. Null otherwise.
   */
  readonly sides: readonly (readonly FriendKind[])[] | null;
  /** How far the ant line has walked toward the blanket, 0 to 1; null without ants. */
  readonly ants: number | null;
  /** The ants reached the blanket and parade off with the biscuit until the share is made. */
  readonly crumbGone: boolean;
  readonly golden: boolean;
  readonly cake: boolean;
  /** The share is made: the pieces sit on the plates and the friends munch. */
  readonly served: boolean;
  /** Friends who joined the picnic for good, on the back blanket. */
  readonly joined: readonly FriendKind[];
  readonly finished: boolean;
  /** Counters that go up once per event, so the scene can play a burst. */
  readonly rights: number;
  readonly wrongs: number;
  readonly cuts: number;
  readonly deals: number;
}
