import type { Resident } from './awake-house';

/**
 * Everything a scene needs to draw one moment. The 3D world and the flat scene draw the same frame
 * and decide nothing.
 */
export interface AwakeFrame {
  /** A number of its own for every search: another house stands there. */
  readonly game: number;
  readonly floors: number;
  readonly cols: number;
  /** The numbers go on from floor to floor, so the house keeps its shape on every screen. */
  readonly fixed: boolean;
  readonly residents: readonly Resident[];
  /** The numbers on the sills matter in this house. */
  readonly plates: boolean;
  /** Whose light is on. */
  readonly lit: readonly number[];
  /** Where the last light was put out: the others follow from there. */
  readonly origin: number | null;
  /** "Bigger than this one?": the house is cut in two there. */
  readonly cut: number | null;
  /** Flora has asked something so many times. */
  readonly asks: number;
  /** Somebody wants to keep the light on: how often that happened, and who it was. */
  readonly slips: number;
  readonly slip: number | null;
  /** A window can be tapped now: to put a light out, or because the child knows who it is. */
  readonly taps: boolean;
  /** The one who could not sleep, once found. */
  readonly found: number | null;
  /** How near the sunrise is, from 0 to 1; null without a timer. */
  readonly dawn: number | null;
  /** The magpie looks for somebody, too: how many lights are left on its list. */
  readonly magpie: number | null;
  /** On an upside-down night: does yes mean no now? Null on every other night. */
  readonly upsideDown: boolean | null;
  /** The story of this level. */
  readonly story: number;
  readonly mood: 'play' | 'found' | 'party';
}

/** Flora reads to the one who could not sleep, before the next house. */
export const READS = 3.4;
/** Everybody sleeps, before the finish card comes. */
export const PARTY = 4.4;
/** From one window to the next when many lights go out at once. */
export const WAVE = 0.045;
