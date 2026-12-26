import {
  entry,
  goesTo,
  isPainted,
  type Point,
  type Standing,
  openStreets,
  type Street,
  type Town,
} from './paint-net';

/** How steeply the picture looks down on the town. */
export const PITCH = (50 * Math.PI) / 180;
/** A place that is as deep as it is wide looks this much lower. */
const FLAT = Math.sin(PITCH);

export interface PaintLayout {
  readonly width: number;
  readonly height: number;
  /** Everything is measured by this: about the way from corner to corner, in pixels. */
  readonly unit: number;
  readonly corners: readonly Point[];
  /** How wide a street is, and how big a corner. */
  readonly road: number;
  readonly plaza: number;
  /** Where a place of the town's own field shows. */
  readonly place: (point: Point) => Point;
  /** Free of the time track. */
  readonly top: number;
  /** The town has been laid on its side. */
  readonly turned: boolean;
}

export function paintLayout(
  w: number,
  h: number,
  town: Town,
  { timed = false }: { readonly timed?: boolean } = {},
): PaintLayout {
  const width = w || 640;
  const height = h || 480;
  const top = timed ? 58 : 6;
  const free = height - top - 6;
  // The town lies the way the picture does.
  const wide = width > free * 1.12;
  const turned = !town.upright && (wide ? town.rows > town.cols : town.cols > town.rows);
  const [cols, rows] = turned ? [town.rows, town.cols] : [town.cols, town.rows];
  const [right, down] = [Math.max(1, cols - 1), Math.max(1, rows - 1)];
  const unit = Math.min(width / (right + 1.15), free / (down * FLAT + 1.12), 190);
  // What is left over goes between the corners, but not so much that the town falls apart.
  const stepX = Math.min((width - unit * 1.15) / right, unit * 1.4);
  const stepY = Math.min((free - unit * 1.12) / down, unit * FLAT * 1.4);
  const left = (width - stepX * right) / 2;
  // Houses stand up, so there is more room above than below.
  const first = top + (free - stepY * down - unit * 1.12) / 2 + unit * 0.62;
  const place = ({ x, y }: Point): Point =>
    turned
      ? { x: left + y * stepX, y: first + x * stepY }
      : { x: left + x * stepX, y: first + y * stepY };
  return {
    width,
    height,
    unit,
    corners: town.corners.map(place),
    road: unit * 0.2,
    plaza: unit * 0.17,
    place,
    top,
    turned,
  };
}

/** A point on a street, in pixels: `t` runs from 0 at `a` to 1 at `b`. */
export function pointOn({ corners }: PaintLayout, { a, b, bend = 0 }: Street, t: number): Point {
  const [from, to] = [corners[a]!, corners[b]!];
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  // The middle of the curve lies `bend` beside the middle of the line.
  const push = 4 * bend * t * (1 - t);
  return { x: from.x + dx * t - dy * push, y: from.y + dy * t + dx * push };
}
export const along = (street: Street, from: number, t: number): number =>
  street.a === from ? t : 1 - t;

const far = (a: Point, x: number, y: number) => Math.hypot(a.x - x, a.y - y);

/** The corner under a finger. */
export function cornerAt(at: PaintLayout, x: number, y: number, reach = 0.42): number | null {
  let best: number | null = null;
  let least = Math.max(26, at.unit * reach);
  at.corners.forEach((corner, n) => {
    const d = far(corner, x, y);
    if (d < least) [best, least] = [n, d];
  });
  return best;
}
/** How far a finger is from this street, between two places on it. */
export function distanceTo(
  at: PaintLayout,
  street: Street,
  x: number,
  y: number,
  from = 0,
  to = 1,
): number {
  // prettier-ignore
  let least = Infinity;
  for (let n = 0; n <= 12; n++)
    least = Math.min(least, far(pointOn(at, street, from + ((to - from) * n) / 12), x, y));
  return least;
}
/** Only a tap this close to another truck means the truck; else it is the way to its corner. */
export const ON_TRUCK = 0.24;
/**
 * The street a tap means, of those that can be driven: the one it touches, or the one to that
 * corner. Whose turn it is comes first, unless the tap is clearly nearer to the other truck's street.
 */
export function streetAt(at: PaintLayout, now: Standing, turn: number, x: number, y: number) {
  let best: number | null = null;
  let least = Math.max(28, at.unit * 0.42);
  now.at.forEach((from, truck) => {
    if (from === null) return;
    const wait = truck === turn ? 0 : at.unit * 0.1;
    for (const n of openStreets(now, truck)) {
      const street = now.town.streets[n]!;
      // Near the truck all streets are close, so only the further part counts.
      const [start, end] = street.a === entry(now.town, n, from) ? [0.35, 1] : [0, 0.65];
      // White streets come first; nobody lays a plank by accident.
      const plank = isPainted(now, n) ? at.unit * 0.1 : 0;
      const d = distanceTo(at, street, x, y, start, end) + wait + plank;
      if (d < least) [best, least] = [n, d];
    }
  });
  return best as number | null;
}
/** The one of these streets that a tap means. */
export function oneOf(
  at: PaintLayout,
  town: Town,
  streets: readonly number[],
  x: number,
  y: number,
): number | null {
  // prettier-ignore
  let best: number | null = null;
  let least = Math.max(30, at.unit * 0.4);
  for (const n of streets) {
    const d = distanceTo(at, town.streets[n]!, x, y, 0.2, 0.8);
    if (d < least) [best, least] = [n, d];
  }
  return best;
}
/** The street a finger has drawn: it has come to the other corner, on the way that was nearest to it. */
export function drawnTo(
  at: PaintLayout,
  now: Standing,
  truck: number,
  way: readonly Point[],
): number | null {
  const last = way.at(-1);
  const from = now.at[truck];
  if (!last || from === null || from === undefined) return null;
  const corner = cornerAt(at, last.x, last.y, 0.27);
  if (corner === null || corner === from) return null;
  let best: number | null = null;
  let least = Infinity;
  for (const n of openStreets(now, truck)) {
    const street = now.town.streets[n]!;
    if (goesTo(now, truck, n) !== corner) continue;
    const d = way.reduce((sum, { x, y }) => sum + distanceTo(at, street, x, y), 0) / way.length;
    if (d < least) [best, least] = [n, d];
  }
  return best;
}

// ---- What stands beside the streets ------------------------------------------------------------------------

export interface Plot {
  readonly kind: 'house' | 'tree' | 'bush';
  readonly x: number;
  readonly y: number;
  /** Which house, and which colour. */
  readonly look: number;
  /** It gets its colour when these are painted. */
  readonly streets: readonly number[];
}
/** So much of the ground behind a thing is hidden by it, and how far that has to be from a street. */
const HIDES = { house: [0.44, 0.44], tree: [0.36, 0.24], bush: [0.1, 0.12] } as const;
/**
 * Houses and trees where there is room between the streets, always the same ones for a town. None
 * of them hides a street.
 */
export function plotsOf(town: Town, turned = false): readonly Plot[] {
  const { cols, rows, streets, corners, lake, river } = town;
  const own = { corners } as PaintLayout;
  const signs = [...(town.tunnel ?? []), town.goal, town.gate?.key].filter((n) => n !== undefined);
  const near = (x: number, y: number) => streets.map((street) => distanceTo(own, street, x, y));
  const out: Plot[] = [];
  const free = (x: number, y: number, room: number) =>
    out.every((one) => Math.hypot(one.x - x, one.y - y) >= room);
  if (lake) {
    // An island has room for a tree or two where no bridge starts.
    corners.forEach(({ x, y }, corner) => {
      const bridges = streets.flatMap(({ a, b }, n) => (a === corner || b === corner ? [n] : []));
      for (let n = 0; n < 8; n++) {
        const turn = (n / 8) * Math.PI * 2 + 0.3;
        const [px, py] = [x + Math.cos(turn) * 0.25, y + Math.sin(turn) * 0.25];
        if (Math.min(...near(px, py)) < 0.17 || !free(px, py, 0.2)) continue;
        out.push({ kind: n % 3 ? 'bush' : 'tree', x: px, y: py, look: out.length, streets: bridges }); // prettier-ignore
      }
    });
    return out;
  }
  const spots: { x: number; y: number; d: number; near: readonly number[] }[] = [];
  for (let y = -0.5; y <= rows - 0.5; y += 0.125)
    for (let x = -0.5; x <= cols - 0.5; x += 0.125) {
      if (river !== undefined && Math.abs(x - river) < 0.34) continue;
      // A tunnel, a flag and a key can be seen from afar.
      if (signs.some((n) => Math.hypot(corners[n]!.x - x, corners[n]!.y - y) < 0.42)) continue;
      const all = near(x, y);
      const d = Math.min(...all);
      if (d > 0.2 && d < 0.72)
        spots.push({ x, y, d, near: all.flatMap((one, n) => (one < d + 0.22 ? [n] : [])) });
    }
  const settle = (kind: Plot['kind'], least: number, best: number, room: number, most: number) => {
    const [high, clear] = HIDES[kind];
    const open = (x: number, y: number) =>
      [0.5, 1].every((share) => {
        const up = high * share;
        return Math.min(...(turned ? near(x - up, y) : near(x, y - up))) >= clear;
      });
    const all = spots.filter(({ d, x, y }) => d >= least && open(x, y)).sort((a, b) => Math.abs(a.d - best) - Math.abs(b.d - best)); // prettier-ignore
    let count = 0;
    for (const { x, y, near: its } of all)
      if (count < most && free(x, y, room)) {
        out.push({ kind, x, y, look: out.length, streets: its });
        count++;
      }
  };
  settle('house', 0.42, 0.46, 0.72, 11);
  settle('tree', 0.26, 0.3, 0.42, 9);
  settle('bush', 0.21, 0.24, 0.36, 9);
  return out;
}

/** The middle of the river, from one side of the picture to the other; null where there is none. */
export function riverLine({ place }: PaintLayout, { river, rows }: Town): readonly Point[] | null {
  if (river === undefined) return null;
  return Array.from({ length: 41 }, (_, n) => {
    const y = -2.2 + (n / 40) * (rows + 3.4);
    return place({ x: river + Math.sin(y * 3.1) * 0.05, y });
  });
}
