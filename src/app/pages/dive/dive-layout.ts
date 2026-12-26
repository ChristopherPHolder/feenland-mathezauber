import { gathers, type DiveFrame, type Swimmer, type Way } from './dive-frame';
import type { Rope } from './dive-tasks';

/**
 * Where everything lies, in pixels of the scene's box. The flat scene and the labels use the
 * pixels as they are; the 3D world hangs its things at the same places.
 */
export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Layout {
  readonly width: number;
  readonly height: number;
  /** The rope hangs here, from `top` to `bottom`. */
  readonly rope: { readonly x: number; readonly top: number; readonly bottom: number };
  /** The boat hangs beside the rope: this far to the right of it. */
  readonly boat: number;
  /** The animal in the dark. */
  readonly creature: Point;
  /** The sign that asks for a depth. */
  readonly goal: Point;
  /** One size for the boat and the animals. */
  readonly unit: number;
}

const DEFAULT = { width: 366, height: 380 };

export function layoutFor(boxWidth: number, boxHeight: number, timed = false): Layout {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const small = height < 330;
  const unit = Math.max(20, Math.min(52, Math.min(width * 0.1, height * 0.115)));
  // The time track lies across the top.
  const over = timed ? (small ? 42 : 52) : small ? 6 : 10;
  const top = over + unit * (small ? 0.55 : 0.8);
  const bottom = height - unit * (small ? 0.55 : 0.8);
  // Wide pictures keep rope and boat together, not at the far edge.
  const x = Math.max(78, Math.min(width * 0.25, width / 2 - unit * 4.2));
  const boat = x + unit * 2.5;
  const right = Math.min(width - unit * 1.7, x + unit * 9);
  return {
    width,
    height,
    rope: { x, top, bottom },
    boat,
    creature: { x: Math.max(boat + unit * 2.6, right), y: (top + bottom) / 2 + unit * 0.6 },
    goal: {
      // On a narrow screen it keeps clear of the boat and its handle.
      x: Math.max(
        Math.min(width - 60, boat + unit * 4.6),
        (boat + unit + Math.min(width, x + unit * 10.5)) / 2,
      ),
      y: over + unit * 0.75,
    },
    unit,
  };
}

/** Where a depth lies on the rope. Depths past the ends stay at the ends. */
export function depthY({ rope }: Pick<Layout, 'rope'>, { from, to }: Rope, depth: number): number {
  const share = Math.max(0, Math.min(1, (depth - from) / (to - from)));
  return rope.top + share * (rope.bottom - rope.top);
}
/** The depth at a height in the picture. */
export function depthAt({ rope }: Pick<Layout, 'rope'>, { from, to }: Rope, y: number): number {
  const share = Math.max(0, Math.min(1, (y - rope.top) / (rope.bottom - rope.top)));
  return from + share * (to - from);
}

/** The middle of the boat. Without a depth it waits at the top, out of the way of the animals. */
export function boatPlace(at: Layout, frame: Pick<DiveFrame, 'boat' | 'rope' | 'kind'>): Point {
  if (gathers(frame.kind)) return { x: at.rope.x + at.unit * 5, y: at.rope.top };
  if (frame.boat === null) return { x: at.boat, y: at.rope.top };
  return { x: at.boat, y: depthY(at, frame.rope, frame.boat) };
}

/** The boat makes room for the animals that have to find their place. */
export const boatSize = ({ kind }: Pick<DiveFrame, 'kind'>): number => (gathers(kind) ? 0.62 : 1);

/** The boat's light shines past here; the animal comes to the boat when it is found. */
export function creaturePlace(
  at: Layout,
  frame: Pick<DiveFrame, 'boat' | 'rope' | 'mood' | 'kind'>,
): Point {
  if (frame.mood !== 'happy') return at.creature;
  const { y } = boatPlace(at, frame);
  const room = at.unit * 1.2;
  return {
    x: at.creature.x,
    y: Math.max(at.rope.top + room, Math.min(at.rope.bottom - room, y)),
  };
}

/** Beside the rope, from the boat to the station; the number stands beside its middle. */
export function wayPlace(
  at: Layout,
  rope: Rope,
  { from, to }: Pick<Way, 'from' | 'to'>,
): { readonly x: number; readonly from: number; readonly to: number; readonly text: Point } {
  const [start, end] = [depthY(at, rope, from), depthY(at, rope, to)];
  const x = at.rope.x + at.unit * 0.85;
  return { x, from: start, to: end, text: { x: x + at.unit * 0.35, y: (start + end) / 2 } };
}

/** The animals to bring into order wait on the right, and then hang on the rope at their depth. */
export function swimmerPlace(
  at: Layout,
  rope: Rope,
  swimmers: readonly Pick<Swimmer, 'depth' | 'home'>[],
  index: number,
): Point {
  const { depth, home } = swimmers[index]!;
  const { unit } = at;
  if (home) {
    // Neighbours on the rope stand aside, so that both can be seen.
    const rank = swimmers.filter((other) => other.home && other.depth < depth).length;
    return { x: at.rope.x + unit * (rank % 2 ? 3.7 : 1.5), y: depthY(at, rope, depth) };
  }
  const { top, bottom } = at.rope;
  const each = (bottom - top - unit * 0.6) / swimmers.length;
  return {
    x: at.creature.x - (index % 2) * unit * 0.8,
    y: top + unit * 0.5 + each * (index + 0.5),
  };
}

/** Pixels to one unit of the world. */
export const scaleOf = ({ width, height }: Pick<Layout, 'width' | 'height'>): number =>
  Math.min(width, height * 1.3) / 10;

/** Where the whale is: her nose, how long she is, the bubble's radius and how near she is, 0 to 1. */
export interface WhalePlace {
  readonly x: number;
  readonly y: number;
  readonly long: number;
  readonly bubble: number;
  readonly near: number;
}
/** Out of the picture, on the right. */
export const WHALE_AWAY = -0.5;

/**
 * The whale comes from the right edge to the boat as the time runs out: `come` is 0 when it
 * starts and 1 when she is there; below 0 she is still outside. She grows on the way, because she
 * comes nearer, and so does the bubble on her nose. Once it has `popped` she swims the last bit.
 */
export function whalePlace(at: Layout, boat: Point, come: number, popped = 0): WhalePlace {
  const { width, unit, rope } = at;
  const deep = rope.bottom - rope.top;
  const near = Math.max(0, Math.min(1, come));
  const full = Math.max(unit * 4, Math.min(width * 0.62, deep * 1.35, unit * 11));
  const long = come <= WHALE_AWAY ? 0 : full * (0.42 + 0.58 * near);
  const bubble = unit * (0.14 + 0.62 * near);
  // The bubble just touches the boat's window when she arrives, and then her nose does.
  const there = boat.x + unit * (1.25 + 1.4 * (1 - popped));
  const start = Math.min(width * 0.9, width - unit * 1.6);
  const outside = Math.max(0, -come / -WHALE_AWAY) * (width * 0.2 + long);
  // Half of her is this high: she stays between the surface and the floor.
  const half = long * 0.22;
  const goal = Math.max(rope.top + half, Math.min(rope.bottom - half, boat.y));
  const from = rope.top + deep * 0.62;
  const wave = Math.sin(near * Math.PI * 3) * unit * 0.35 * (1 - near);
  return {
    x: start + (there - start) * near + outside,
    y: from + (goal - from) * near * near + wave,
    long,
    bubble,
    near,
  };
}
