import { turnOf } from '../../shared/three/time-gone';
import type { Gate } from './maze-board';
import { cellBox, gateAt, type Layout, project, trackInset } from './maze-layout';

/** A book that lives beside the floor: where its foot shows, and how big it is, in pixels. */
export interface Sleeper {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  /** From the edge to the middle: 0 falls asleep first. */
  readonly order: number;
}
/** Never more than this. */
export const MOST = 14;
/** How wide an open book is for its height, and how much of its height one sees. */
const WIDE = 1.12;
const TALL = 1;
const SIZES = [104, 92, 82, 72, 64, 56, 48, 42] as const;

/**
 * Where there is room for books round the floor: beside the pieces and the arrows, below the time
 * track. As big as there is room for at least six of them.
 */
export function sleepersFor(
  at: Layout,
  arrows: readonly Gate[],
  timed: boolean,
): readonly Sleeper[] {
  const { width, height, size, cx, cy } = at;
  const first = cellBox(at, 0);
  const last = cellBox(at, size * size - 1);
  const pad = at.scale * 0.14;
  const board = { left: Math.min(first.x, last.x) - pad, right: last.x + last.width + pad, top: first.y - at.scale * 0.42, bottom: last.y + last.height + pad }; // prettier-ignore
  const gates = arrows.map((gate) => gateAt(at, gate));
  const roof = timed ? trackInset(width, height) : 6;
  let best: { x: number; y: number }[] = [];
  let big = 0;
  for (const s of SIZES) {
    const [w, h] = [s * WIDE, s * TALL];
    const found: { x: number; y: number }[] = [];
    // Rows from the bottom up, each filled from its outer ends.
    for (let y = height - 6; y - h > roof; y -= Math.max(8, h * 0.25))
      for (let k = 0; k * 10 < width / 2 - w / 2; k++)
        for (const x of [w / 2 + 3 + k * 10, width - w / 2 - 3 - k * 10]) {
          const [left, right, top] = [x - w / 2, x + w / 2, y - h];
          if (right > board.left && left < board.right && y > board.top && top < board.bottom) continue; // prettier-ignore
          if (gates.some((gate) => right > gate.x - gate.size * 0.62 && left < gate.x + gate.size * 0.62 && y > gate.y - gate.size * 0.62 && top < gate.y + gate.size * 0.62)) continue; // prettier-ignore
          if (found.some((one) => Math.abs(one.x - x) < w * 1.04 && Math.abs(one.y - y) < h * 1.06)) continue; // prettier-ignore
          found.push({ x, y });
        }
    if (found.length > best.length) [best, big] = [found, s];
    if (found.length >= 6) break;
  }
  const far = ({ x, y }: { x: number; y: number }) => Math.hypot(x - cx, (y - cy) * 1.1);
  return best
    .sort((a, b) => far(b) - far(a))
    .slice(0, MOST)
    .map((one, order) => ({ ...one, size: big, order }));
}
/** How deep a book sleeps: 0 wide awake, 1 under its blanket. */
export const sleepOf = (gone: number, order: number, count: number): number =>
  turnOf(Math.min(1, gone * 1.04), order, count, 1 + Math.min(2, count / 4));

/** The blankets, one colour after the other. */
export const BLANKETS = ['#6fa3e8', '#f08aa8', '#6cc4a0', '#f2b95a', '#b195ea'] as const;

/** The place on the floor of the hall that shows at this pixel. */
export function onFloor(at: Layout, x: number, y: number, floor: number): { x: number; z: number } {
  // A few steps are enough: the camera is far away.
  let z = 0;
  let near = 1;
  for (let n = 0; n < 6; n++) {
    const now = project(at, 0, floor, z);
    near = now.near;
    z += (y - now.y) / (at.scale * near * 0.88);
  }
  return { x: (x - at.cx) / (at.scale * near), z };
}
/** The light of the candle: from the whole hall down to the floor of pieces, which stays bright. */
export function lightRadius({ width, height, scale, size }: Layout, gone: number): number {
  const all = Math.hypot(width, height) * 0.9;
  const floor = scale * size * 0.98;
  return Math.max(floor, all + (floor - all) * Math.min(1, gone) ** 0.75);
}
