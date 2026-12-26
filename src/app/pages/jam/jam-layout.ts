import type { Crawler } from './jam-leaf';

/**
 * Where everything lies on the screen. The cells of the leaf are one unit apart at height 0, the
 * middle of the leaf at the origin, and the camera looks down on it from the front. The 3D world,
 * the flat scene and the buttons over them all use this one projection, so a finger on a
 * caterpillar is a finger on that caterpillar at every size of the screen.
 */
export const PITCH = (60 * Math.PI) / 180;
/** From the camera to the leaf: far away, so the cells at the back stay big. */
export const DISTANCE = 36;
export const SIN = Math.sin(PITCH);
export const COS = Math.cos(PITCH);
/** From the last cell to the edge of the leaf. */
export const RIM = 0.3;
/** The branch runs along the right side of the leaf, this far from its last cell. */
export const BRANCH = 0.9;
const BIGGEST = 112;
/** Rosa's strawberry lies on the left edge of the leaf, this far from the first cell of her row. */
export const BERRY = 0.42;

export interface Grid {
  readonly cols: number;
  readonly rows: number;
}
export interface Point {
  readonly x: number;
  readonly y: number;
}
/** A place on the ground. */
export interface Spot {
  readonly x: number;
  readonly z: number;
}
export interface Layout {
  readonly width: number;
  readonly height: number;
  readonly grid: Grid;
  /** Pixels per unit at the middle of the leaf, and where that middle shows. */
  readonly scale: number;
  readonly cx: number;
  readonly cy: number;
}

/** A point of the world on the screen. */
export function project(at: Layout, x: number, y: number, z: number): Point & { near: number } {
  // What is nearer to the camera looks bigger, by this much.
  const near = DISTANCE / (DISTANCE - y * SIN - z * COS);
  return {
    x: at.cx + at.scale * x * near,
    y: at.cy - at.scale * (y * COS - z * SIN) * near,
    near,
  };
}
/** The place on the ground that shows at this pixel. */
export function groundAt({ scale, cx, cy }: Layout, px: number, py: number): Spot {
  const q = (py - cy) / scale;
  const z = (q * DISTANCE) / (SIN * DISTANCE + q * COS);
  return { x: ((px - cx) / scale) * (1 - (z * COS) / DISTANCE), z };
}
export const cellAt = ({ cols, rows }: Grid, cell: number): Spot => ({
  x: (cell % cols) - (cols - 1) / 2,
  z: Math.floor(cell / cols) - (rows - 1) / 2,
});
/** The middle of a caterpillar, wherever in its lane it is. */
export function middleOf({ cols, rows }: Grid, one: Crawler, at: number = one.at): Spot {
  const along = at + (one.length - 1) / 2;
  return one.lie === 'across'
    ? { x: along - (cols - 1) / 2, z: one.lane - (rows - 1) / 2 }
    : { x: one.lane - (cols - 1) / 2, z: along - (rows - 1) / 2 };
}

const DEFAULT = { width: 366, height: 420 };
/** What the time track takes off the top of a scene this high. */
export const trackInset = (height: number): number => (height < 300 ? 40 : 52);

export function layoutFor(
  boxWidth: number,
  boxHeight: number,
  { cols, rows }: Grid,
  {
    timed = false,
    duo = false,
    berry = false,
  }: { timed?: boolean; duo?: boolean; berry?: boolean } = {},
): Layout {
  const width = boxWidth || DEFAULT.width;
  const full = boxHeight || DEFAULT.height;
  const inset = timed ? trackInset(full) : 0;
  const height = full - inset;
  const pad = Math.min(8, height * 0.02);
  const grid = { cols, rows };
  const unit = { grid, width, height: full, scale: 1, cx: 0, cy: 0 };
  // Benno's flower and his part of the branch are behind the leaf.
  const back = rows / 2 + (duo ? BRANCH + 0.45 : RIM);
  const top = project(unit, 0, duo ? 0.2 : 0.55, -back).y;
  const bottom = project(unit, 0, 0, rows / 2 + RIM).y;
  const right = cols / 2 + BRANCH + 0.42;
  const left = -cols / 2 - (berry ? BERRY + 0.36 : RIM);
  const scale = Math.min(
    (width - 2 * pad) / (right - left),
    (height - 2 * pad) / (bottom - top),
    BIGGEST,
  );
  const spare = height - 2 * pad - scale * (bottom - top);
  return {
    ...unit,
    scale,
    cx: width / 2 - (scale * (right + left)) / 2,
    cy: inset + pad + spare / 2 - scale * top,
  };
}

/** The box of a caterpillar on the screen, for its button. */
export function crawlerBox(at: Layout, one: Crawler) {
  const { x, z } = middleOf(at.grid, one);
  const [w, d] = one.lie === 'across' ? [one.length, 1] : [1, one.length];
  const from = project(at, x - w / 2, 0, z - d / 2);
  const to = project(at, x + w / 2, 0, z + d / 2);
  const left = Math.min(from.x, project(at, x - w / 2, 0, z + d / 2).x);
  return { x: left, y: from.y, width: to.x - left, height: to.y - from.y };
}
/** Where Rosa's strawberry lies. */
export function berryAt(grid: Grid, rosa: Crawler): Spot {
  const { z } = middleOf(grid, rosa);
  return { x: -grid.cols / 2 - BERRY, z };
}
/** The caterpillar under a finger, or the nearest one when it lands just beside. */
export function crawlerUnder(
  { grid }: Layout,
  crawlers: readonly Crawler[],
  { x, z }: Spot,
): Crawler | null {
  let best: Crawler | null = null;
  let least = 0.42;
  for (const one of crawlers) {
    const middle = middleOf(grid, one);
    const [w, d] = one.lie === 'across' ? [one.length, 1] : [1, one.length];
    const away = Math.max(Math.abs(x - middle.x) - w / 2, Math.abs(z - middle.z) - d / 2);
    if (away < least) [best, least] = [one, away];
  }
  return best;
}

// ---- The branch ----------------------------------------------------------------------------------------

/** Where the flower of somebody who wants to leave blooms. */
export function flowerAt(grid: Grid, one: Crawler): Spot {
  const { x, z } = middleOf(grid, one);
  return one.lie === 'across'
    ? { x: grid.cols / 2 + BRANCH - 0.2, z }
    : { x, z: -grid.rows / 2 - BRANCH + 0.2 };
}
/** Where the nth of so many cocoons hangs, from the back to the front. */
export function cocoonAt({ cols, rows }: Grid, n: number, total: number): Spot {
  const room = rows - 0.6;
  return {
    x: cols / 2 + BRANCH + 0.06,
    z: total < 2 ? 0 : -room / 2 + (n * room) / (total - 1),
  };
}
/** The way from its lane over the flower and along the branch to the place of its cocoon. */
export function wayOut(grid: Grid, one: Crawler, n: number, total: number): readonly Spot[] {
  const start = middleOf(grid, one);
  const end = cocoonAt(grid, n, total);
  if (one.lie === 'across') return [start, { x: end.x, z: start.z }, end];
  const back = -grid.rows / 2 - BRANCH;
  return [start, { x: start.x, z: back }, { x: end.x, z: back }, end];
}
/** A place on a way of straight pieces, `s` units from its start; beyond its ends it goes on. */
export function alongWay(way: readonly Spot[], s: number): Spot & { dx: number; dz: number } {
  let left = s;
  for (let n = 1; ; n++) {
    const from = way[n - 1]!;
    const to = way[n]!;
    const long = Math.hypot(to.x - from.x, to.z - from.z);
    const last = n === way.length - 1;
    if (left > long && !last) {
      left -= long;
      continue;
    }
    const dx = long ? (to.x - from.x) / long : 0;
    const dz = long ? (to.z - from.z) / long : 1;
    return { x: from.x + dx * left, z: from.z + dz * left, dx, dz };
  }
}
export const lengthOf = (way: readonly Spot[]): number =>
  way.slice(1).reduce((sum, to, n) => sum + Math.hypot(to.x - way[n]!.x, to.z - way[n]!.z), 0);

// ---- Bodies ------------------------------------------------------------------------------------------------

/** From the tail to the head a caterpillar is a row of balls: how many, and how far apart. */
export function ballsOf({ length }: Crawler): { count: number; gap: number } {
  const count = length * 2;
  return { count, gap: (length - 0.92) / (count - 1) };
}
/**
 * Whether its head is at the far end of the lane (right, or front). Those who want to leave look
 * where they want to go; the upright ones look at the child, the others now this way, now that.
 */
export function headsOn({ id, lie }: Crawler): 1 | -1 {
  if (id === 'A') return 1;
  if (id === 'B') return -1;
  return lie === 'upright' || id.charCodeAt(0) % 2 ? 1 : -1;
}
