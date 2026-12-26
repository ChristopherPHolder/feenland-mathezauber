import { type Body, EARTHS, type Planet } from './planets-sky';

/**
 * Where everything in the sky is on the screen, in pixels. The 3D world, the flat scene and the
 * buttons over them use these same places, so a finger on a planet is a finger on that planet at
 * every size of the screen.
 */
export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Spot extends Point {
  /** The planet, the ring of the sizes, and what a finger may touch. */
  readonly r: number;
  readonly hit: number;
}
export interface SkyLayout {
  readonly width: number;
  readonly height: number;
  /** The Sun lies at the lower or at the left edge. */
  readonly upright: boolean;
  readonly sun: Point & { readonly r: number };
  /** The radius of every path, from the Sun outwards. */
  readonly paths: readonly number[];
  /** Where on its path a planet waits, as an angle; 0 is to the right, growing upwards. */
  readonly angles: readonly number[];
  readonly spots: readonly Spot[];
  /** A planet of middling size. */
  readonly unit: number;
}

const DEFAULT = { width: 366, height: 460 };
/** What the time track takes off the top. */
export const trackInset = (height: number): number => (height < 300 ? 40 : 52);

/**
 * On the map every planet is big enough to be seen. The order of the sizes is right, but not how
 * much bigger one is than the other: that is what the rings are for.
 */
export const MAP_SIZE: Readonly<Record<Planet, number>> = {
  mercury: 0.62,
  venus: 0.84,
  earth: 0.88,
  mars: 0.72,
  jupiter: 1.3,
  saturn: 1.08,
  uranus: 0.98,
  neptune: 0.95,
};
/** To and fro along the paths, so that two neighbours never touch. */
const ZIGZAG = [-0.17, 0.19, -0.14, 0.2, -0.17, 0.2, -0.2, 0.16];

const boxOf = (width: number, height: number) => ({
  width: width || DEFAULT.width,
  height: height || DEFAULT.height,
});

export function skyLayout(
  boxWidth: number,
  boxHeight: number,
  count: number,
  { timed = false }: { timed?: boolean } = {},
): SkyLayout {
  const { width, height } = boxOf(boxWidth, boxHeight);
  const top = timed ? trackInset(height) : 0;
  const upright = height - top > width * 0.95;
  // Along: away from the Sun. Across: the other way.
  const long = upright ? height - top : width;
  const wide = upright ? width : height - top;
  const cap = Math.max(26, Math.min(84, long * 0.09));
  const r = wide * 0.62;
  const step = (long - cap) / (count + 0.42);
  const middle = upright ? width / 2 : top + wide / 2;
  const sun = upright ? { x: middle, y: height + r - cap, r } : { x: cap - r, y: middle, r };
  const unit = Math.min(step * 0.6, wide * 0.115, 54);
  const paths = Array.from({ length: count }, (_, n) => r + step * (n + 0.74));
  const angles = paths.map((path, n) => {
    const off = Math.asin((ZIGZAG[n]! * wide) / path);
    return upright ? Math.PI / 2 - off : off;
  });
  const spots = paths.map((path, n) => ({
    x: sun.x + Math.cos(angles[n]!) * path,
    y: sun.y - Math.sin(angles[n]!) * path,
    r: unit,
    hit: Math.max(24, unit * 1.18),
  }));
  return { width, height, upright, sun, paths, angles, spots, unit };
}

/** Where the pump of a planet stands: at its lower left, so that a tap on it is a tap on the planet. */
export function pumpSpot(at: Spot, planet: Planet, unit: number): Point & { readonly r: number } {
  const out = Math.min(MAP_SIZE[planet] * 1.1, 1.05) * unit;
  return { x: at.x - out, y: at.y + unit * 0.48, r: unit * 0.52 };
}

/** All of it from far away: the Sun in the middle and every path as a whole ring. */
export function wideLayout(near: SkyLayout, top = 0): SkyLayout {
  const { width, height, paths } = near;
  const half = Math.min(width, height - top) / 2 - 8;
  const step = half / (paths.length + 1.7);
  const r = step * 1.3;
  const sun = { x: width / 2, y: top + (height - top) / 2, r };
  const unit = Math.min(step * 0.62, near.unit);
  const wide = paths.map((_, n) => r + step * (n + 0.85));
  return {
    ...near,
    sun,
    unit,
    paths: wide,
    spots: wide.map((path, n) => ({
      x: sun.x + Math.cos(near.angles[n]!) * path,
      y: sun.y - Math.sin(near.angles[n]!) * path,
      r: unit,
      hit: unit,
    })),
  };
}

// ---- The rings of the sizes ----------------------------------------------------------------------

export interface SizeLayout {
  readonly width: number;
  readonly height: number;
  /** Pixels for one Earth. */
  readonly earth: number;
  /** A ring for each body; its `r` is true to scale. */
  readonly spots: readonly Spot[];
  /** Where the name of each is written. */
  readonly names: readonly Point[];
}
/** What a finger needs, and what a name needs under its ring. */
const FINGER = 54;
const NAME = 22;
const GAP = 8;

/** All ways of cutting a list into one to three rows that keep its order. */
function rowsOf(count: number): readonly (readonly number[])[] {
  const all: number[][] = [[count]];
  for (let a = 1; a < count; a++) {
    all.push([a, count - a]);
    for (let b = a + 1; b < count; b++) all.push([a, b - a, count - b]);
  }
  return all;
}

/**
 * Rings from small to large, as big as the picture allows. The largest planet is almost thirty times as wide
 * as the smallest, so the rows are cut wherever that leaves the most room.
 */
export function sizeLayout(
  boxWidth: number,
  boxHeight: number,
  rings: readonly Body[],
  { timed = false }: { timed?: boolean } = {},
): SizeLayout {
  const { width, height } = boxOf(boxWidth, boxHeight);
  const top = (timed ? trackInset(height) : 0) + 6;
  const [w, h] = [width - 16, height - top - 8];
  const across = (body: Body, earth: number) => Math.max(FINGER, EARTHS[body] * earth);
  const cut = (shape: readonly number[]) => {
    let from = 0;
    return shape.map((count) => rings.slice(from, (from += count)));
  };
  const fits = (rows: readonly (readonly Body[])[], earth: number) =>
    rows.every((row) => row.reduce((sum, body) => sum + across(body, earth) + GAP, -GAP) <= w) &&
    rows.reduce(
      (sum, row) => sum + Math.max(...row.map((body) => across(body, earth))) + NAME + GAP,
      -GAP,
    ) <= h;
  const tried = rowsOf(rings.length).map((shape) => {
    const rows = cut(shape);
    let [low, high] = [0, Math.min(w, h)];
    for (let n = 0; n < 30; n++) {
      const middle = (low + high) / 2;
      if (fits(rows, middle)) low = middle;
      else high = middle;
    }
    // A cut has to be worth it: one row shows the order best. And no one stands alone for nothing.
    const uneven = Math.max(...shape) - Math.min(...shape);
    return { earth: low, rows, worth: low * (1.1 - shape.length * 0.1 - uneven * 0.004) };
  });
  const best = tried.reduce((one, other) => (other.worth > one.worth ? other : one));
  const { rows } = best;
  // Never so big that the small ones stop being small, but a wide picture is not left empty.
  const earth = Math.min(best.earth, Math.max(96, Math.min(w * 0.34, h * 0.55)));
  const tall = rows.map((row) => Math.max(...row.map((body) => across(body, earth))) + NAME);
  const spare =
    Math.max(0, h - tall.reduce((sum, one) => sum + one + GAP, -GAP)) / (rows.length + 1);
  const spots: Spot[] = [];
  const names: Point[] = [];
  let y = top;
  rows.forEach((row, n) => {
    y += spare;
    const used = row.reduce((sum, body) => sum + across(body, earth), 0);
    const air = Math.min(40, (w - used) / (row.length + 1));
    let x = 8 + (w - used - air * (row.length - 1)) / 2;
    const floor = y + tall[n]! - NAME;
    for (const body of row) {
      const need = across(body, earth);
      const r = (EARTHS[body] * earth) / 2;
      // They all stand on one floor.
      spots.push({ x: x + need / 2, y: floor - Math.max(r, FINGER / 2), r, hit: need / 2 });
      names.push({ x: x + need / 2, y: floor + NAME / 2 });
      x += need + air;
    }
    y += tall[n]! + GAP;
  });
  return { width, height, earth, spots, names };
}

/** The place nearest to where something was let go, unless that is in the middle of nowhere. */
export function nearestSpot(spots: readonly Spot[], at: Point): number | null {
  let best: number | null = null;
  let near = Infinity;
  spots.forEach(({ x, y, hit }, n) => {
    const away = Math.hypot(at.x - x, at.y - y) - hit;
    if (away < near) [near, best] = [away, n];
  });
  return near < 46 ? best : null;
}

/** The places of a frame, whatever they are: paths round the Sun, or rings. */
export function spotsFor(
  {
    kind,
    seats,
    rings,
  }: { kind: 'sky' | 'sizes'; seats: readonly unknown[]; rings: readonly Body[] },
  width: number,
  height: number,
  timed: boolean,
): readonly Spot[] {
  return kind === 'sky'
    ? skyLayout(width, height, seats.length, { timed }).spots
    : sizeLayout(width, height, rings, { timed }).spots;
}
