import type { BridgeFrame } from './bridge-frame';
import { DECK, PIECE, RULER_WIDTH, stepX } from './bridge-layout';

/**
 * The plain sums behind the river world: where a gap is on the bridge, which deck sections and
 * pilings stand around it, where a tossed piece flies and how a piece that does not fit lies and
 * falls. No Three.js, so they are tested without a canvas.
 *
 * The bridge is drawn in "strip" space: the gap being mended has its ruler's middle at 0, the
 * next gap comes in one `PITCH` to the right, and the whole strip slides left when it arrives.
 */

/** How far apart two gaps are along the bridge: further than any screen is wide. */
export const PITCH = 26;
/** A piling stands under the deck every this far; ten of them make one pitch. */
export const JOINT = PITCH / 10;
/** The deck is drawn this far left and right of the gap. */
export const DECK_REACH = { left: -40, right: 66 } as const;
/** A piling keeps this clear of a gap's edge; the shelf pilings stand this far inside the deck. */
const SHELF = 0.07;
/** Where the finale's deck meets the bank the lodge stands on. */
export const BANK_EDGE = RULER_WIDTH / 2 + 0.55;
/** How far the bridge slides on when the round is over, so the lodge comes into view. */
export const FINISH_SHIFT = 4.6;

export type GapShape = Pick<
  BridgeFrame,
  'span' | 'gapAt' | 'placed' | 'pieces' | 'length' | 'after'
>;

export interface GapSpan {
  /** The gap's left edge. */
  readonly left: number;
  /** Where the piece already lying in it ends and the open part begins. */
  readonly open: number;
  /** Where the open part ends: the gap's right edge, or a second piece that lies there. */
  readonly right: number;
  /** The gap's right edge. */
  readonly far: number;
  /** Pilings in the gap: under the joints of pieces of one length, or at both ends of a hole. */
  readonly props: readonly number[];
}

/** A gap's edges along the bridge, with its ruler's middle at `origin`. */
export function gapSpan(shape: GapShape, origin = 0): GapSpan {
  const at = (steps: number) => origin + stepX(shape.span, shape.gapAt + steps);
  const { placed, length, after = 0, pieces = 0 } = shape;
  const props =
    pieces > 0
      ? Array.from({ length: pieces }, (_, index) => at(((index + 1) * placed) / pieces))
      : after > 0
        ? [at(placed), at(placed + length)]
        : [];
  return {
    left: at(0),
    open: at(placed),
    right: at(placed + length),
    far: at(placed + length + after),
    props,
  };
}

/** How long `steps` are in world units on a ruler `span` steps long. */
export function worldLength(span: number, steps: number): number {
  return (RULER_WIDTH * steps) / span;
}

export interface Stretch {
  readonly from: number;
  readonly to: number;
}

/**
 * The deck's log sections between `from` and `to`: one per stretch between two joints, cut
 * short at every gap, so the deck never covers a gap and every section ends on a piling.
 */
export function deckSections(
  gaps: readonly GapSpan[],
  from: number = DECK_REACH.left,
  to: number = DECK_REACH.right,
  joint: number = JOINT,
): Stretch[] {
  const sections: Stretch[] = [];
  const holes = [...gaps].sort((a, b) => a.left - b.left);
  let at = from;
  const fill = (until: number) => {
    while (at < until - 1e-6) {
      const next = Math.min(until, (Math.floor(at / joint + 1e-6) + 1) * joint);
      sections.push({ from: at, to: next });
      at = next;
    }
  };
  for (const hole of holes) {
    if (hole.far <= at || hole.left >= to) continue;
    fill(Math.max(at, hole.left));
    at = Math.max(at, hole.far);
  }
  fill(to);
  return sections;
}

/**
 * Where pilings stand: on the joints, but never in or right at a gap, and one just inside the
 * deck at each gap edge, whose cap is the shelf a fitting piece comes to rest on.
 */
export function pilingSpots(
  gaps: readonly GapSpan[],
  from: number = DECK_REACH.left,
  to: number = DECK_REACH.right,
  joint: number = JOINT,
): number[] {
  const shelves = gaps
    .flatMap((gap) => [gap.left - SHELF, ...gap.props, gap.far + SHELF])
    .filter((x) => x >= from && x <= to);
  const spots: number[] = [];
  for (let x = Math.ceil(from / joint) * joint; x <= to + 1e-6; x += joint) {
    const inGap = gaps.some((gap) => x > gap.left - SHELF && x < gap.far + SHELF);
    const crowded = shelves.some((shelf) => Math.abs(shelf - x) < 0.7);
    if (!inGap && !crowded) spots.push(x);
  }
  return [...spots, ...shelves].sort((a, b) => a - b);
}

export interface Place {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** A point on the toss from `from` to `to` at share `k` of the flight, lifted in an arc. */
export function tossPoint(k: number, from: Place, to: Place, lift: number): Place {
  const t = Math.max(0, Math.min(1, k));
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t + lift * 4 * t * (1 - t),
    z: from.z + (to.z - from.z) * t,
  };
}

/** How a piece lies: its middle, and how far its right end is lifted, in radians. */
export interface Lie extends Place {
  readonly tilt: number;
}

/** How steeply a piece that is too long leans on the right-hand deck at most. */
const MAX_LEAN = 0.45;

/**
 * Where a piece `length` long comes to rest on a gap that is open from `open` to `right`:
 * - a fit lies flush in the gap;
 * - a short one lies from the left edge and leaves a hole to its right;
 * - a long one has its left end in the gap and leans up onto the right-hand deck, or lies on top
 *   of the deck when the gap is too narrow to lean in.
 */
export function restPlace(
  verdict: 'fit' | 'short' | 'long',
  open: number,
  right: number,
  length: number,
): Lie {
  if (verdict === 'fit') return { x: (open + right) / 2, y: PIECE.y, z: PIECE.z, tilt: 0 };
  if (verdict === 'short') return { x: open + length / 2, y: PIECE.y, z: PIECE.z, tilt: 0 };
  const lean = Math.atan2(DECK.radius * 2, right - open);
  if (lean > MAX_LEAN) {
    return { x: open + length / 2, y: DECK.top + DECK.radius, z: PIECE.z, tilt: 0 };
  }
  const half = length / 2;
  return {
    x: open + Math.cos(lean) * half,
    y: PIECE.y + Math.sin(lean) * half + 0.03,
    z: PIECE.z,
    tilt: lean,
  };
}

/** How many friends cross the bridge. */
export const FRIENDS = 3;
/** How far apart they stand in their queue. */
const QUEUE = 0.66;

/** Where friend `index` (0 leads) waits left of a gap whose left edge is at `left`. */
export function waitSpot(left: number, index: number): number {
  return left - 0.62 - index * QUEUE;
}

/** Where friend `index` stands once over a gap whose right edge is at `right`. */
export function crossedSpot(right: number, index: number): number {
  return right + 0.62 + (FRIENDS - 1 - index) * QUEUE;
}

/**
 * How far friend `index` is over a gap, 0 to 1, at share `k` of the crossing: the leader sets
 * off first and the others follow, and all are over when it ends.
 */
export function crossShare(k: number, index: number): number {
  const stagger = 0.14;
  const run = 1 - stagger * (FRIENDS - 1);
  return Math.max(0, Math.min(1, (k - index * stagger) / run));
}

const smoothStep = (k: number) => {
  const t = Math.max(0, Math.min(1, k));
  return t * t * (3 - 2 * t);
};

/**
 * Calm motion: nothing flies. A piece grows in where it comes to rest instead, over the time the
 * toss would take, so it has "landed" at the same moment. Its size at share `k` of that time.
 */
export function settleIn(k: number): number {
  return Math.max(0.001, smoothStep(k));
}

/** Calm motion: a piece that does not fit shrinks away where it lies. Its size at share `k`. */
export function settleOut(k: number): number {
  return Math.max(0.001, 1 - smoothStep(k));
}

/**
 * Calm motion: a friend does not run over the gap. It shrinks where it waits and grows again on
 * the far side: which side it is on at share `k` of its crossing, and how big it is.
 */
export function calmCross(k: number): { over: boolean; size: number } {
  const t = Math.max(0, Math.min(1, k));
  return { over: t >= 0.5, size: Math.max(0.001, smoothStep(Math.abs(1 - 2 * t))) };
}

/** How far the rain cloud's puffs reach above and below its middle, at full size. */
export const CLOUD_REACH = { up: 0.64, down: 0.42, bob: 0.05, gap: 0.08 } as const;
/** The cloud never hangs higher than this, however much sky there is. */
const CLOUD_HIGH = 3.7;
/** It is never smaller than this share of itself. */
const CLOUD_SMALLEST = 0.5;

/**
 * Where the rain cloud hangs and how big it is, for a picture whose top edge is at height `top`
 * (at the cloud's depth) over friends that reach up to `heads`. It always stays inside the
 * picture: where the sky is too low for all of it, it shrinks, and only then comes down over
 * the friends' heads.
 */
export function cloudFit(top: number, heads: number): { y: number; scale: number } {
  const ceiling = top - CLOUD_REACH.gap - CLOUD_REACH.bob;
  const room = ceiling - heads;
  const scale = Math.max(CLOUD_SMALLEST, Math.min(1, room / (CLOUD_REACH.up + CLOUD_REACH.down)));
  return { y: Math.min(CLOUD_HIGH, ceiling - CLOUD_REACH.up * scale), scale };
}

/** The river over its usual level: just before the rain, in the rain, and in front of the dam. */
export const FLOOD = { full: 0.86, rain: 1, dam: 0.2, over: 0.13 } as const;

/** The timer (1 to 0, null without one) and whether the cloud is there. */
export interface Flooding {
  readonly timer: number | null;
  readonly raining: boolean;
}

/**
 * How high the river stands over its usual level behind Benno's dam. It climbs the bridge's posts
 * as steadily as the time runs, and always stays under the deck.
 */
export function riverLevel({ timer, raining }: Flooding): number {
  if (raining) return FLOOD.rain;
  return timer === null ? 0 : FLOOD.full * (1 - Math.max(0, Math.min(1, timer)));
}

/**
 * The water in front of the dam for a river `level` high: it stays below the bench's top until
 * the rain, which washes a finger's breadth over it, under the log.
 */
export function damLevel(level: number): number {
  const { full, rain, dam, over } = FLOOD;
  return (dam * Math.min(level, full)) / full + (over * Math.max(0, level - full)) / (rain - full);
}
