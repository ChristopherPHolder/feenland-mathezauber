import { groundOf } from './nuts-layout';
import { LEAVES } from './nuts-looks';

/*
 * The time as the leaves of the oak: they come down one after the other, the crown gets barer and
 * the heap on the ground grows. The 3D world and the flat scene use the same leaves. In cells from
 * the top place of the machine, with `y` going down.
 */

export interface FallingLeaf {
  /** Where it hangs, and where it lies later. */
  readonly home: { readonly x: number; readonly y: number };
  readonly rest: { readonly x: number; readonly y: number };
  /** It falls when this share of the time is gone. */
  readonly at: number;
  readonly turn: number;
  readonly size: number;
  readonly color: string;
}
/** A tuft of the crown: it gets thinner and is gone. */
export interface Tuft {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  /** While this share of the time goes by. */
  readonly from: number;
  readonly to: number;
  readonly color: string;
}

/** The same numbers every time, spread evenly. */
const spread = (n: number, by: number): number => (n * by) % 1;
const GOLDEN = 0.618034;
const ROOT = 0.754878;
/** The crown is this wide on both sides, and goes on behind the bar on top. */
export const crownWide = (rows: number): number => 2.6 + rows * 0.42;
const CROWN = { top: -4, low: -0.6 };

/** The lower edge of the crown: it hangs down at the sides and leaves room for the flap. */
const hangs = (x: number, wide: number): number =>
  CROWN.low - 1.05 * Math.max(0, 1 - (Math.abs(x) / wide) * 1.25);

export function tufts(rows: number, many = 46): readonly Tuft[] {
  const wide = crownWide(rows);
  return Array.from({ length: many }, (_, n) => {
    const x = (spread(n + 1, GOLDEN) * 2 - 1) * wide;
    const deep = (n + 0.5) / many;
    const from = spread(n + 3, ROOT) * 0.74;
    return {
      x,
      y: CROWN.top + (hangs(x, wide) - 0.35 - CROWN.top) * deep,
      w: 1.5 + spread(n, 0.37) * 0.8,
      h: 1.05 + spread(n, 0.53) * 0.45,
      from,
      to: from + 0.24,
      color: LEAVES[(n * 3 + (n >> 2)) % LEAVES.length]!,
    };
  });
}

/** How high the heap is here: a low drift before the stands, and high on both sides of the oak. */
export function heapAt(x: number, rows: number): number {
  const foot = rows / 2 + 0.55;
  const out = Math.min(1, Math.max(0, (Math.abs(x) - foot) / 0.9));
  return 0.1 + out * out * (3 - 2 * out) * 1.15;
}
/** Where the drift before the stands begins, below the ground they are on. */
const BEFORE = 0.2;

export function fallingLeaves(
  rows: number,
  many: number,
  /** How far the ground can be seen to the left, to the right and downwards. */
  room = { left: -4, right: 4, deep: 0.9 },
): readonly FallingLeaf[] {
  const wide = crownWide(rows);
  const ground = groundOf(rows);
  return Array.from({ length: many }, (_, n) => {
    const x = (spread(n + 1, GOLDEN) * 2 - 1) * wide;
    const order = (n + 0.5) / many;
    // It lies on the side it hangs on, and the heap grows from below.
    const span = room.right - room.left;
    const lies = room.left + span * spread(n + 1, ROOT);
    const low = ground + room.deep;
    const top = ground + BEFORE - heapAt(lies, rows) + 0.1;
    const lift = Math.min(1, order * 0.75 + spread(n, 0.29) * 0.35);
    return {
      home: { x, y: CROWN.top + (hangs(x, wide) - CROWN.top) * spread(n + 7, 0.5698) },
      rest: { x: lies, y: low + (top - low) * lift },
      at: 0.02 + order * 0.94,
      turn: spread(n, GOLDEN) * 360,
      size: 0.85 + spread(n, 0.41) * 0.5,
      color: LEAVES[n % LEAVES.length]!,
    };
  });
}
/** What is left of a tuft, from 1 to 0. */
export const leftOf = ({ from, to }: Tuft, gone: number): number =>
  1 - Math.min(1, Math.max(0, (gone - from) / (to - from)));
