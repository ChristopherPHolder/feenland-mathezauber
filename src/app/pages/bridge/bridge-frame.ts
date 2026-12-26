import type { AnimalKind } from '../../shared/animals/animals';
import type { Verdict } from './bridge-levels';

/**
 * What the river scene draws: plain state from the game, never decisions. The 3D world and the
 * flat fallback both read it. Lengths are in steps of the log's ruler; `bridge-layout` says
 * where a step is in the world and on screen.
 */
export interface BridgeFrame {
  /** Which gap of the round this is. When it goes up, the bridge scrolls on to the next gap. */
  readonly gap: number;
  /** How many gaps the round has, for the bridge's length and the lodge at its end. */
  readonly gaps: number;
  /** Steps across the ruler under the log. */
  readonly span: number;
  /** Steps from the ruler's zero to the gap's left post. */
  readonly gapAt: number;
  /** Steps a piece already bridges from the left post (drawn lying there), else 0. */
  readonly placed: number;
  /** The placed part is this many pieces of one length, side by side; one when left out. */
  readonly pieces?: number;
  /** Steps of the gap a second piece bridges at its far end; none when left out. */
  readonly after?: number;
  /** Steps of the gap still open: what a fitting piece measures. */
  readonly length: number;
  /** Where the cut mark is, in steps. Benno stands there. */
  readonly cut: number;
  /**
   * The piece Benno last cut, and what became of it. Set when the child taps Chomp (`cuts` goes
   * up with it): the world then plays gnaw → toss → land on its own clock, see the timings
   * below. Null again once a fresh log lies on the bench.
   */
  readonly attempt: { readonly piece: number; readonly verdict: Verdict } | null;
  /** A sign names the gap's width: its signpost stands in the river under the open gap. */
  readonly signpost: boolean;
  /** Who leads the friends over the bridge on this level. */
  readonly friend: AnimalKind;
  /** The gap is mended: the friends walk over it. */
  readonly mended: boolean;
  /** Three first-try cuts in a row: Benno's teeth and the next log glow gold. */
  readonly golden: boolean;
  /** The last, long gap before the lodge. */
  readonly finale: boolean;
  /** Share of the rain cloud's way left (1 far off, 0 overhead), or null with no timer. */
  readonly timer: number | null;
  /** The time track lies across the top: the scene leaves it free. */
  readonly timed?: boolean;
  /** The cloud arrived before this gap was mended: it rains until the gap is done. */
  readonly raining: boolean;
  /** One lantern per level on the lodge, lit once that level was finished. */
  readonly lanterns: readonly boolean[];
  /** The round is over: the friends are at the lodge. */
  readonly finished: boolean;
  /** Benno's face: waiting, pleased with a fit, or "oops". */
  readonly mood: 'wait' | 'happy' | 'oops';
  /** Counters that go up once per event, so the scene can play a burst. */
  readonly cuts: number;
  readonly fits: number;
  readonly misses: number;
}

/** How long Benno gnaws before the log parts, in seconds. */
export const GNAW_SECONDS = 0.8;
/** How long the piece flies from the bench to the bridge. */
export const TOSS_SECONDS = 0.9;
/** When the piece lands, counted from the tap on Chomp. */
export const LANDS_SECONDS = GNAW_SECONDS + TOSS_SECONDS;
/** A piece that does not fit lies there this long, so the hole or the overhang can be seen. */
export const SHOW_MISS_SECONDS = 1.3;
/** Then it drops into the river (short) or rolls off (long) and is gone after this long. */
export const FALL_SECONDS = 0.9;
/** When a fresh log is on the bench after a miss, counted from the tap on Chomp. */
export const RETRY_SECONDS = LANDS_SECONDS + SHOW_MISS_SECONDS + FALL_SECONDS;
/** How long the friends take to walk over a mended gap, counted from the landing. */
export const CROSS_SECONDS = 1.8;
/** How long the bridge takes to scroll on to the next gap. */
export const SCROLL_SECONDS = 1.1;

/** The lanterns on the lodge, one per level. */
export const LANTERN_COLORS: readonly string[] = [
  '#ffd166',
  '#ff9f68',
  '#ff6b6b',
  '#f78fb3',
  '#c792ea',
  '#82aaff',
  '#56c8d8',
  '#5fd3a0',
  '#b5e48c',
  '#ffe66d',
  '#fff1c1',
  '#f4a7d3',
  '#9be7ff',
  '#e2c290',
  '#ff8a5c',
  '#7ee0c0',
  '#d6b3ff',
  '#ffc94d',
  '#8fc7ff',
  '#ff9ec4',
];
