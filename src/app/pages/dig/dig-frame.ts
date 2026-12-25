import type { Square } from './dig-game';
import type { Line } from './dig-lines';
import type { DigTask } from './dig-stages';

export type Tool = 'brush' | 'flag';

/**
 * Everything a scene needs to draw one moment. The 3D world and the flat scene draw the same frame
 * and decide nothing.
 */
export interface DigFrame {
  /** A number of its own for every wall of a round. */
  readonly game: number;
  readonly task: DigTask;
  readonly squares: readonly Square[];
  /** The lines whose number is done. */
  readonly read: { readonly rows: readonly boolean[]; readonly columns: readonly boolean[] };
  /** The square under a mouse or in the focus. */
  readonly cursor: number | null;
  /** The old map: a line to look at, a square of it, or a flag that stands on a stone. */
  readonly line: Line | null;
  readonly hint: { readonly square: number; readonly is: 'stone' | 'none' } | null;
  readonly wrong: number | null;
  /** How often the brush found nothing, and where it did last. */
  readonly slips: number;
  readonly slip: number | null;
  /** How often the storm has blown. */
  readonly storms: number;
  /** How near the storm is, from 0 to 1; null without a timer. */
  readonly near: number | null;
  readonly mood: 'dig' | 'done' | 'party';
}

/** The sand of a square on its way down. */
export const FALLS = 0.45;
/** The storm blows over the wall. */
export const BLOWS = 1.3;
/** The mosaic shines, before the next wall comes. */
export const SHOW = 4;
/** All the meerkats together, before the finish card comes. */
export const PARTY = 4;
