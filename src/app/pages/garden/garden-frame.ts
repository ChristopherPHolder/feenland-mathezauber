import type { GardenTask, Link } from './garden-math';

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
  /**
   * The kind of turn. `fill`: a cut-out to write. `way`: Momo follows arrows from a numbered
   * stone (`route`). `find`: the whole garden lies in view and the child taps a stone; nothing
   * rises (`cells` is empty) and only rulers, anchors and stones tapped so far show numbers.
   * A family turn draws as `find` too: its stones found so far are in `lit`.
   */
  readonly task: Exclude<GardenTask, 'family'>;
  /** The stones the camera frames: this turn's cut-out, or all hundred. */
  readonly focus: readonly number[];
  /** This turn's cut-out: its stones rise out of the grass. Empty outside a turn. */
  readonly cells: readonly number[];
  /** Stones of the cut-out whose number shows: the given ones and those written right. */
  readonly shown: readonly number[];
  /**
   * A family that is complete: its stones in counting order, so they light up one after another
   * and the child sees the column, row or slant they make. Empty at any other time.
   */
  readonly ribbon: readonly number[];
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
  /**
   * A way turn: every stone of Momo's way in order, from her start to where she lands; null on
   * other turns. The scene must not mark the last stone in any way unless it is in `cells`.
   */
  readonly route: readonly number[] | null;
  /**
   * A way walked on the ground: an arrow lies between each pair of stones of `route`. False
   * when only the page shows the arrows, as chips.
   */
  readonly arrows: boolean;
  /**
   * A find turn: the stone tapped last by mistake, or null. It wobbles and turns up its number
   * (it is in `shown` from then on), so the child can steer from it.
   */
  readonly poked: number | null;
  /**
   * How much of the evening is gone while the fireflies wait, 0 to 1: a golden sun sinks and the
   * trees' shadow creeps over the garden. Null or missing without a timer.
   */
  readonly evening?: number | null;
  /** The last firefly has left: it is night, and the crickets sing until the turn is solved. */
  readonly dark?: boolean;
  /** The time track lies across the top: the scene leaves it free. */
  readonly timed?: boolean;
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
  /**
   * A way was answered: Momo runs the whole `route` hop by hop, and each stone turns up its
   * number as she lands on it (they are all in `shown` from this moment).
   */
  readonly runs: number;
}

/**
 * Seconds between Momo's landings while she runs a way. The page times its sounds and the next
 * turn by it, and both scenes hop by it, so the three stay in step.
 */
export const RUN_HOP = 0.3;
