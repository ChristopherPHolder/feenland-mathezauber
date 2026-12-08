import type { Link } from './garden-math';

export type GardenPhase = 'intro' | 'play' | 'solved' | 'complete';

/**
 * What the garden scenes draw: plain state from the game, never decisions. The 3D garden and
 * the flat fallback both read it, and both stand their camera where `poseFor(frame.focus, …)`
 * in `garden-layout.ts` says, so the page's tap targets sit right over the stones.
 *
 * Stones are numbered 1 to 100 like the Hunderterfeld: 1 at the back left, 10 at the back
 * right, 100 at the front right. A stone only shows its number when it is in `shown` or `lit`;
 * every other stone stays blank, so the scene never gives an answer away.
 */
export interface GardenFrame {
  /** Which turn of the round this is, so a scene starts each turn fresh. */
  readonly turn: number;
  readonly phase: GardenPhase;
  /** The stones the camera frames: this turn's cut-out, or all hundred. */
  readonly focus: readonly number[];
  /** This turn's cut-out: its stones rise out of the grass. Empty outside a turn. */
  readonly cells: readonly number[];
  /** Stones of the cut-out whose number shows: the given ones and those written right. */
  readonly shown: readonly number[];
  /** Stones finished in earlier turns of the round: they glow and keep their number. */
  readonly lit: readonly number[];
  /** The stone being written (it shows `typed`, or a question mark), or null. */
  readonly selected: number | null;
  /** The digits typed on the selected stone so far. */
  readonly typed: string;
  /** The stone Momo the rabbit sits on, or null when she waits beside the garden. */
  readonly momo: number | null;
  /**
   * Help after slips: an arrow from a known stone to the selected one with what the step
   * changes ("+1", "+10"). It names the rule, never the number.
   */
  readonly help: { readonly from: number; readonly to: number; readonly link: Link } | null;
  /** Moonlight: three clean cut-outs in a row, the stones glow gold. */
  readonly golden: boolean;
  /** The moon piece, the round's last turn: the moon hangs full over the garden. */
  readonly finale: boolean;
  /** Fireflies hovering over the cut-out right now (0 to 3); -1 when playing without them. */
  readonly fireflies: number;
  /** Fireflies caught this round: the jar beside the garden fills. */
  readonly jar: number;
  /** Lanterns around the garden: one per level played, lit gold for three stars. */
  readonly lanterns: readonly (0 | 1 | 2 | 3)[];
  /** Counters that go up once per event, so a scene can play it once. */
  /** A stone was written right: Momo hops onto it. */
  readonly hops: number;
  /** A wrong number: the selected stone wobbles. */
  readonly wobbles: number;
  /** A cut-out was finished: Momo flips, the fireflies fly into the jar. */
  readonly solves: number;
}
