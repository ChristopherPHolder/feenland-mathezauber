import type { Owner, Side } from './lake-board';
import type { Rival } from './lake-mind';

/** Who sits on the far shore; with a friend beside the child, a bunny watches the two. */
export type Guest = Rival | 'bunny';

/**
 * Everything a scene needs to draw one moment of the lake. The 3D world and the flat scene draw the
 * same frame and decide nothing.
 */
export interface LakeFrame {
  /** A number of its own for every lake: a new one lets new pads come up. */
  readonly lake: number;
  readonly cols: number;
  readonly rows: number;
  readonly owners: readonly Owner[];
  /** Places without a pad: a rock lies there. */
  readonly rocks: readonly number[];
  readonly turn: Side;
  /** How far along its row of numbers each firefly sits, 0 to 1; null before its first flight. */
  readonly perch: readonly [number | null, number | null];
  /** The firefly whose turn it is has flown to a number and looks for its pad. */
  readonly flying: boolean;
  /** The last lantern set, and how many there were in all: each step plays its little scene. */
  readonly last: { readonly pad: number; readonly side: Side } | null;
  readonly placed: number;
  /** The last pad that did not fit, and how many there were. */
  readonly slipPad: number | null;
  readonly slips: number;
  /** The finished row, and whose it is. */
  readonly line: readonly number[] | null;
  readonly winner: Side | null;
  readonly guest: Guest;
  readonly mood: 'wait' | 'think' | 'happy' | 'glum';
  /** The child plays by candlelight: the picture leaves room for the time track. */
  readonly timed: boolean;
  /** How much of the candle is left, 1 to 0 (out); null while none burns down. */
  readonly candle: number | null;
}

/** From the firefly's start to the lantern on its pad, in seconds. */
export const FLIGHT = 0.55;
/** Then the lanterns of a finished row go up into the night, one after the other. */
export const RISE_WAIT = 0.75;
export const RISE_STEP = 0.24;
