import type { CreatureId } from './dive-creatures';
import type { TaskKind } from './dive-levels';
import type { Rope } from './dive-tasks';

/**
 * Everything a scene needs to draw one moment of a dive. The 3D world and the flat scene draw the
 * same frame and decide nothing.
 */
export interface DiveFrame {
  /** A new number brings another piece of rope. */
  readonly turn: number;
  readonly kind: TaskKind;
  readonly rope: Rope;
  /** The marks on the rope, from the top down. */
  readonly marks: readonly Mark[];
  /** How deep the sea is here, for the light. */
  readonly sea: number;
  /** Where the boat is on the rope; null while it waits at the surface. */
  readonly boat: number | null;
  /** What the sign on the boat says, and what the sign above asks for. */
  readonly tag: string | null;
  readonly goal: string | null;
  /** The stations on this piece of rope. */
  readonly stations: readonly Station[];
  /** The way from the boat to the station that is asked for. */
  readonly way: Way | null;
  /** The animals to bring into order, or to a station. */
  readonly swimmers: readonly Swimmer[];
  /** The animal in the dark; its light goes on with the right answer. */
  readonly creature: CreatureId;
  /** Only a few seconds: it goes back to `wait` by itself. */
  readonly mood: 'wait' | 'oops' | 'happy';
  /** Counts up with every slip. */
  readonly misses: number;
  /** Counts up with every stroke of the pumps. */
  readonly strokes: number;
  /** The last dive of the level. */
  readonly special: boolean;
  /** Where a rough guess was wanted, once it is given. */
  readonly truth: number | null;
}
export interface Mark {
  readonly at: number;
  /** 2: says its number, 1: a whole step, 0: half a step. */
  readonly size: 0 | 1 | 2;
  readonly text: string | null;
}
export interface Station {
  readonly at: number;
  readonly text: string;
  /** The boat is there, or everybody who belongs there. */
  readonly lit: boolean;
  /** The one the question is about. */
  readonly wanted: boolean;
}
export interface Way {
  readonly from: number;
  readonly to: number;
  readonly text: string;
}
export interface Swimmer {
  readonly id: CreatureId;
  readonly text: string;
  readonly depth: number;
  /** It has found its place on the rope. */
  readonly home: boolean;
  /** It lives nearer to another station. */
  readonly other: boolean;
}
/** Dives about several animals; the boat makes room for them. */
export const gathers = (kind: TaskKind): boolean => kind === 'order' || kind === 'visit';

/** After a slip the round waits this long, in seconds. */
export const MISS_SECONDS = 0.9;
/** A new piece of rope comes into the picture. */
export const SINK = 0.8;
/** From the last answer until the light finds the animal. */
export const DIVE = 1.3;
export const REVEAL = 0.5;
export const diveSeconds = DIVE + REVEAL;
