import { sizeLayout, skyLayout, trackInset } from './planets-layout';
import type { Body } from './planets-sky';

/**
 * The way of the comet while the time runs out: from a small light in the far corner along the free
 * edge of the sky towards the Sun, and from there it races through. So its tail always points away
 * from the Sun, as the tail of a real comet does. It stays beside the planets and their places, and
 * behind them.
 */
export interface CometLane {
  readonly from: { readonly x: number; readonly y: number };
  readonly to: { readonly x: number; readonly y: number };
  /** The lane bends towards the middle of the picture by so many pixels. */
  readonly bend: number;
  /** The radius of its head at the end. */
  readonly r: number;
}
export interface CometPlace {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  /** Where it flies, in radians: 0 is to the right, growing upwards. */
  readonly turn: number;
}

export function cometLane(
  task: { kind: 'sky' | 'sizes'; seats: readonly unknown[]; rings: readonly Body[] },
  boxWidth: number,
  boxHeight: number,
): CometLane {
  if (task.kind === 'sizes') {
    const { width, height } = sizeLayout(boxWidth, boxHeight, task.rings, { timed: true });
    const top = trackInset(height);
    const r = Math.max(13, Math.min(28, Math.min(width, height - top) * 0.075));
    return {
      from: { x: width - r * 1.6, y: top + r + 4 },
      to: { x: width * 0.3, y: top + r + 12 },
      bend: r * 0.4,
      r,
    };
  }
  const at = skyLayout(boxWidth, boxHeight, task.seats.length, { timed: true });
  const { width, height, upright, spots } = at;
  const top = trackInset(height);
  // Between the edge and the planets on that side.
  const free = Math.min(
    ...spots.map(({ x, y, r }) => (upright ? width - x - r : y - r - top)),
    upright ? width * 0.25 : height * 0.25,
  );
  const r = Math.max(11, Math.min(32, free * 0.38));
  const from = { x: width - r - 8, y: top + r * 0.6 + 6 };
  const bright = upright ? at.sun.y - at.sun.r : at.sun.x + at.sun.r;
  const to = upright
    ? { x: width - r - 8, y: from.y + (bright - from.y) * 0.72 }
    : { x: bright + (from.x - bright) * 0.28, y: top + r + 10 };
  return { from, to, bend: free * 0.12, r };
}

function pointOn({ from, to, bend }: CometLane, k: number) {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const long = Math.hypot(dx, dy) || 1;
  const out = Math.sin(k * Math.PI) * bend;
  // Along the top it bends down, along the side to the left.
  const side = Math.abs(dx) > Math.abs(dy) ? -1 : 1;
  return {
    x: from.x + dx * k - (dy / long) * out * side,
    y: from.y + dy * k + (dx / long) * out * side,
  };
}
export function cometPlace(lane: CometLane, gone: number): CometPlace {
  const k = Math.max(0, Math.min(1, gone));
  const here = pointOn(lane, k);
  const next = pointOn(lane, k + 0.01);
  return {
    ...here,
    r: lane.r * (0.28 + 0.72 * k ** 1.2),
    turn: Math.atan2(here.y - next.y, next.x - here.x),
  };
}
