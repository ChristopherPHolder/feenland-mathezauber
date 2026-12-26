import type { Verdict } from './planets-game';
import type { Body, Planet } from './planets-sky';

/** A place that can be filled, and who is in it. */
export interface Seat {
  readonly body: Body | null;
  /** The planet that belongs there is not back yet; nothing marks a place nobody left. */
  readonly open: boolean;
}

/**
 * Everything a scene needs to draw one moment. The 3D world and the flat scene draw the same frame
 * and decide nothing.
 */
export interface PlanetsFrame {
  /** A number of its own for every task. */
  readonly game: number;
  /** Paths round the Sun, or a row of rings from small to large. */
  readonly kind: 'sky' | 'sizes';
  readonly seats: readonly Seat[];
  /** The rings of the sizes: whose size each of them has. */
  readonly rings: readonly Body[];
  /** Everybody is still at home, and the comet waits outside. */
  readonly look: boolean;
  /** How often the comet has swept through. */
  readonly sweeps: number;
  /** Wrong tries, and the last one: who tried which place, and how it felt there. */
  readonly misses: number;
  readonly miss: {
    readonly body: Body;
    readonly place: number;
    readonly verdict: Verdict;
    /** It is still wrapped in its cloud. */
    readonly veiled?: boolean;
    /** It came from this path, and whoever sits on the other one tries that. */
    readonly from?: number;
  } | null;
  /** The place that was filled last. */
  readonly put: number | null;
  /** The rocket, and how many flights it has made. */
  readonly rocket: Planet | null;
  readonly flights: number;
  /** Planets with a pump. */
  readonly pumps: readonly Planet[];
  readonly hit: boolean;
  /** How near the comet is, from 0 to 1; null without a timer, and when it has been here. */
  readonly near: number | null;
  readonly mood: 'look' | 'play' | 'done' | 'party';
}

/** The comet sweeps through. */
export const SWEEP = 1.5;
/** Somebody tries the wrong place and goes back into the box. */
export const TRIES = 1.3;
/** Two planets on their way to each other's path. */
export const TRADES = 0.7;
/** The rocket on its way: a start, and a little for every path. */
export const flightTime = (paths: number): number => 0.55 + paths * 0.16;
/** All planets go round the Sun, before the next task. */
export const TURNS = 4.2;
/** The last sky, before the finish card comes. */
export const PARTY = 5;
