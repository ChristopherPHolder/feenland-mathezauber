import type { Place } from './theatre-plays';
import type { Tableau } from './theatre-script';

/** The curtain needs this long to close, and again to open, in seconds. */
export const CURTAIN_SECONDS = 0.75;

/** What the stage shows: the game decides, the stage only draws. */
export interface TheatreFrame {
  /** A number of its own for every story; a new one means a new set, behind the closed curtain. */
  readonly story: number;
  readonly place: Place;
  readonly tableau: Tableau;
  /** What the cloth and the empty board show: "?" or the number the child tries. */
  readonly asked: string;
  readonly curtain: boolean;
  /** Share of the audience's patience that is left, or null without a timer. */
  readonly patience: number | null;
  /** The show runs against the audience's patience: the picture leaves room for the time track. */
  readonly timed: boolean;
  readonly restless: boolean;
  readonly golden: boolean;
  readonly finale: boolean;
  readonly finished: boolean;
  /** Counters that only grow: each step plays its effect once. */
  readonly cheers: number;
  readonly slips: number;
}
