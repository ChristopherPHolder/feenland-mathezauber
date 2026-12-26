import { type PaintPlay, picksStart, picksStreet, whiteAt } from './paint-game';
import {
  goesTo,
  hasKey,
  isPainted,
  isThere,
  openStreets,
  paintLeft,
  type Step,
  type Town,
} from './paint-net';

/**
 * Everything needed to draw one moment. The town (in 3D or flat) draws the frame and decides nothing.
 */
export interface PaintFrame {
  /** A number of its own for every fresh town. */
  readonly number: number;
  readonly town: Town;
  readonly trail: readonly Step[];
  /** The corner of every truck. */
  readonly at: readonly (number | null)[];
  readonly turn: number;
  /** For every street: there, only planned (one of those to choose from), or not there. */
  readonly streets: readonly ('there' | 'plan' | 'gone')[];
  /** The corners where a truck could go next, or start. */
  readonly next: readonly number[];
  /** How full the tank of every truck is, from 0 to 1. */
  readonly full: readonly number[];
  /** The white streets at every corner, once somebody has asked for help. */
  readonly counts: readonly number[] | null;
  /** Somebody has fetched the key, and the gate is open. */
  readonly open: boolean;
  /** Painting; no way on; the town is done; it goes and the next one comes; everybody celebrates. */
  readonly mood: 'play' | 'stuck' | 'glad' | 'leaves' | 'party';
  /** The rain has come. */
  readonly rains: boolean;
  /** The colour of the truck: a pot from the collection. */
  readonly truck: string;
}
export interface FrameMore {
  readonly number: number;
  readonly mood?: PaintFrame['mood'];
  readonly rains?: boolean;
  readonly truck: string;
}
export function frameOf(play: PaintPlay, more: FrameMore): PaintFrame {
  const { town, trail, at, turn } = play;
  const choosing = picksStreet(play);
  const moves = play.solved || play.stuck ? [] : openStreets(play, turn);
  // Over a plank only when there is nothing white to go on with.
  const white = moves.filter((n) => !isPainted(play, n));
  return {
    number: more.number,
    town,
    trail,
    at,
    turn,
    streets: town.streets.map((_, n) => {
      if (choosing && town.choice!.streets.includes(n)) return 'plan';
      return isThere(play, n) ? 'there' : 'gone';
    }),
    next: picksStart(play)
      ? town.corners.map((_, n) => n)
      : (white.length ? white : moves).map((n) => goesTo(play, turn, n)),
    full: at.map((_, n) => (town.tank ? paintLeft(play, n) / town.tank : 1)),
    open: hasKey(play),
    counts: play.helped && !play.solved ? whiteAt(play) : null,
    mood: more.mood ?? (play.stuck ? 'stuck' : 'play'),
    rains: more.rains ?? false,
    truck: more.truck,
  };
}

/** So many streets a truck paints in a second. */
export const SPEED = 2.4;
/** The last street is painted, and everybody looks at the town. */
export const GLAD = 3;
/** One town goes, the next one comes. */
export const LEAVES = 0.7;
export const PARTY = 4.2;
