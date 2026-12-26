import type {
  Field,
  Heading,
  Landing,
  Pose,
  StepKind,
  Village,
  Villager,
  WaySoFar,
} from './post-village';

/**
 * What the dragon does: it waits, flies one card (`StepKind`), glides to a house by itself once
 * the child has found it, flutters back to where it began, or is just there on a new letter.
 */
export type Flying = StepKind | 'wait' | 'glide' | 'back' | 'arrive';

/** What the village shows: the game decides, the scene only draws. */
export interface PostFrame {
  readonly village: Village;
  /** A number of its own for every letter, so nothing of the last one is left lying about. */
  readonly letter: number;
  readonly pose: Pose;
  /** The heading in quarter turns, never wrapped, so the dragon turns the way the card says. */
  readonly spin: number;
  readonly flying: Flying;
  /** Goes up with every step, so two cards alike in a row are two flights. */
  readonly beat: number;
  /** How long the step takes. */
  readonly ms: number;
  /** Letters lying about, and whether the dragon has scooped them up. */
  readonly loose: readonly { readonly at: Field; readonly taken: boolean }[];
  /** The houses of a mail round with their numbers, and whether each has its letter. */
  readonly stops?: readonly {
    readonly who: Villager;
    readonly nr: number;
    readonly done: boolean;
  }[];
  /** Signs around the village: where north is, and the letters for north, east, south, west. */
  readonly compass?: { readonly north: Heading; readonly letters: readonly string[] } | null;
  /** The house the letter is for, where the child may see it. */
  readonly to: Villager | null;
  /** Fields the last flight went over: the dots stay for the child to look at. */
  readonly trail: readonly Field[];
  /** Where the cards laid so far lead, while the child may see it: a see-through dragon. */
  readonly ghost: WaySoFar | null;
  /** How the flight ended, while the village makes something of it. */
  readonly landing: Landing | null;
  /** The door that stands open: whose letter came, or who was surprised by the dragon. */
  readonly door: Villager | null;
  /** Letters along the front and numbers up the side. */
  readonly names: boolean;
  /** Share of the time before the rain, or null without a timer. */
  readonly sky: number | null;
  readonly rain: boolean;
  /** The time track lies across the top: the scene leaves it free. */
  readonly timed?: boolean;
  readonly tailwind: boolean;
  readonly express: boolean;
  readonly finished: boolean;
  /** Counters that only grow: each step plays its effect once. */
  readonly cheers: number;
  readonly slips: number;
}
