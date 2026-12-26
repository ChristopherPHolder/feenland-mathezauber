/**
 * Where everything on Rosa's stall goes. The 3D world sets its camera from `stallFor`, the flat
 * fallback draws with `project`, and the page lays its buttons and numbers over the scene with
 * the same numbers, so all three agree to the pixel.
 *
 * World units: x runs along the counter with 0 in the middle, y is up from the ground, z comes
 * towards the camera. What stands on the counter is in the plane z = 0; the guests wait in front.
 */
import type { FairFrame } from './fair-frame';

export const CAMERA = { fov: 22, tilt: 5 } as const;
/** The size the scene is laid out for before it has been measured (and in tests). */
export const DEFAULT_SIZE = { width: 800, height: 460 } as const;

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const HALF_FOV = Math.tan(radians(CAMERA.fov) / 2);
const SIN = Math.sin(radians(CAMERA.tilt));
const COS = Math.cos(radians(CAMERA.tilt));

/** The awning over the stall. */
const HEAD = 0.95;
/** The guests' strip in front of the counter. */
const COUNTER = 1.75;

/** The strip in pixels that the time track fills at the top of the scene. */
export const trackRoom = (width: number, height: number) => (width < 480 || height < 330 ? 39 : 48);
/** Under the track the rim of the awning still shows, with the string lights. A phone on its side
 * can only spare a little of it: the wheel's fields need their size. */
const lightsRoom = (height: number) => (height < 330 ? 2 : 26);

export interface Stall {
  /** Upright scenes put the shelf over the counter, wide ones beside it. */
  readonly narrow: boolean;
  readonly width: number;
  readonly height: number;
  /** World width between the posts, and what the screen shows of the world. */
  readonly inner: number;
  readonly shown: { readonly width: number; readonly height: number };
  /** The counter's top. */
  readonly counter: number;
  /** Where the awning begins. */
  readonly top: number;
  readonly camera: { readonly distance: number; readonly y: number };
  /** Pixels one world unit covers on the counter. */
  readonly scale: number;
}

/** The stall that fills a scene of this size; `timed` keeps room for the time track. */
export function stallFor(width: number, height: number, timed = false): Stall {
  const w = width || DEFAULT_SIZE.width;
  const h = height || DEFAULT_SIZE.height;
  const narrow = w / h < 1.3;
  const inner = narrow ? 6.6 : 10;
  const stands = COUNTER + (narrow ? 4.5 : 3.45);
  const fit = (head: number) => Math.min(w / (inner + 0.7), h / (stands + head));
  const head = timed ? Math.max(HEAD, (trackRoom(w, h) + lightsRoom(h)) / fit(HEAD)) : HEAD;
  const least = stands + head;
  const scale = fit(head);
  const visible = h / scale;
  const spare = visible - least;
  // Spare height lifts the counter a little; the rest goes to what stands on it.
  const counter = COUNTER + Math.min(0.55, spare * 0.3);
  return {
    narrow,
    width: w,
    height: h,
    inner,
    shown: { width: w / scale, height: visible },
    counter,
    top: Math.min(visible - head, counter + (narrow ? 5.7 : 4.2)),
    camera: { distance: visible / (2 * HALF_FOV), y: visible / 2 },
    scale,
  };
}

/** The camera's place: a little above the stall, looking down at its middle. */
export function cameraPlace({ camera }: Stall): { x: number; y: number; z: number } {
  return { x: 0, y: camera.y + camera.distance * SIN, z: camera.distance * COS };
}

export interface Point {
  readonly x: number;
  readonly y: number;
}
/** A world point on screen, in pixels from the scene's top left: the pinhole camera of Three.js. */
export function project(stall: Stall, x: number, y: number, z = 0): Point {
  const { distance, y: centre } = stall.camera;
  const dy = y - centre - distance * SIN;
  const dz = z - distance * COS;
  const depth = -dy * SIN - dz * COS;
  const upward = dy * COS - dz * SIN;
  const scale = stall.height / (2 * HALF_FOV * depth);
  return { x: stall.width / 2 + x * scale, y: stall.height / 2 - upward * scale };
}

export interface Round {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

// ---- The bag ---------------------------------------------------------------------------------------

/** A bag's belly; its neck and bow stand on top of it, up to `BAG_TOP` radii over the middle. */
export const BAG_TOP = 1.5;

export function placeBags(stall: Stall, count: number): readonly Round[] {
  const room = stall.top - stall.counter;
  if (count === 2) {
    const r = Math.min(stall.narrow ? 1.32 : 1.5, (room - 0.1) / (1 + BAG_TOP));
    const x = stall.narrow ? 1.9 : Math.max(2.35, r + 1.05);
    return [-1, 1].map((side) => ({ x: side * x, y: stall.counter + r * 0.98, r }));
  }
  const r = Math.min(stall.narrow ? 1.62 : 1.6, (room - 0.1) / (1 + BAG_TOP));
  return [{ x: stall.narrow ? -1.55 : -2, y: stall.counter + r * 0.98, r }];
}

/** Rows of balls from the bottom up: height of the row's middle, in ball radii-free bag units. */
const FEW = { ball: 0.27, rows: [-0.6, -0.12, 0.34, 0.7] } as const;
const MANY = { ball: 0.225, rows: [-0.68, -0.27, 0.14, 0.52] } as const;

/** Where `count` balls lie in a bag of radius 1 round (0, 0), from the bottom row up. */
export function packBalls(count: number): { readonly r: number; readonly spots: readonly Point[] } {
  const { ball, rows } = count <= 7 ? FEW : MANY;
  const room = rows.map((y) =>
    Math.max(1, Math.floor((2 * Math.sqrt(Math.max(0, 0.9 - y * y))) / (2.06 * ball))),
  );
  const spots: Point[] = [];
  let left = count;
  rows.forEach((y, row) => {
    const n = Math.min(left, row === rows.length - 1 ? left : room[row]);
    left -= n;
    for (let index = 0; index < n; index++)
      spots.push({
        x: (index - (n - 1) / 2) * 2.06 * ball,
        // The outer balls of a row ride up the round side of the bag a little.
        y: y + Math.abs(index - (n - 1) / 2) * 0.05 * (row === 0 ? 1.6 : 1),
      });
  });
  return { r: ball, spots };
}

// ---- Wheel and dice ----------------------------------------------------------------------------------

/** The wheel. In a wide scene it stands on the ground beside the guests, so it can be big. */
export function placeWheel(stall: Stall): Round {
  if (stall.narrow) {
    const r = Math.min(2.1, (stall.top - stall.counter - 0.35) / 2);
    return { x: -(stall.inner / 2) + r + 0.05, y: stall.counter + r + 0.12, r };
  }
  const r = Math.min(2.55, (stall.top - 0.4) / 2.06);
  return { x: -2.35, y: r + 0.42, r };
}
/** Where a field's symbol and its button are: a share of the radius. */
export const FIELD_AT = 0.73;
/** Where a field begins and how wide it is, as shares of the whole wheel. */
export function fieldShare(index: number, count: number, widths?: readonly number[]) {
  if (!widths) return { from: index / count, wide: 1 / count };
  const all = widths.reduce((sum, width) => sum + width, 0);
  const before = widths.slice(0, index).reduce((sum, width) => sum + width, 0);
  return { from: before / all, wide: widths[index] / all };
}
/** Field 0 starts at the top and the fields go clockwise. */
export function fieldSpot(
  wheel: Round,
  index: number,
  count: number,
  widths?: readonly number[],
): Point {
  const { from, wide } = fieldShare(index, count, widths);
  const angle = (from + wide / 2) * Math.PI * 2;
  return {
    x: wheel.x + Math.sin(angle) * wheel.r * FIELD_AT,
    y: wheel.y + Math.cos(angle) * wheel.r * FIELD_AT,
  };
}

export function placeDice(stall: Stall, count: number): readonly Round[] {
  const size = stall.narrow ? 1.35 : 1.45;
  const middle = stall.narrow ? -1.7 : -2.2;
  const gap = size * 1.24;
  return Array.from({ length: count }, (_, n) => ({
    x: middle + (n - (count - 1) / 2) * gap,
    y: stall.counter + size / 2,
    r: size / 2,
  }));
}

// ---- The bars ------------------------------------------------------------------------------------------

export interface Tubes {
  readonly xs: readonly number[];
  readonly width: number;
  /** The first token lies here; under it stands what the bar counts. */
  readonly floor: number;
  readonly high: number;
}

export function placeTubes(stall: Stall, kind: FairFrame['kind'], count: number): Tubes {
  const { counter, narrow } = stall;
  const floor = counter + 0.66;
  const high = narrow ? 1.7 : Math.min(2.2, stall.top - floor - 0.5);
  if (kind === 'bags') {
    const width = narrow ? 0.42 : 0.56;
    const apart = narrow ? 0.27 : 0.42;
    return { xs: [-apart, apart], width, floor, high };
  }
  const [from, to] = narrow
    ? kind === 'wheel'
      ? [placeWheel(stall).x + placeWheel(stall).r + 0.12, 3.22]
      : [0.3, 3.2]
    : kind === 'wheel'
      ? [0.55, 2.75]
      : [-0.05, 2.75];
  const pitch = Math.min(0.92, (to - from) / Math.max(1, count));
  const middle = (from + to) / 2;
  return {
    xs: Array.from({ length: count }, (_, n) => middle + (n - (count - 1) / 2) * pitch),
    width: pitch * 0.74,
    floor,
    high,
  };
}

/** Draws the bars have room for: ten at first, then as many as the tallest needs. */
export const barRoom = (counts: readonly number[]): number => Math.max(10, ...counts);

/** The board the bars stand on: its middle, foot, width and height. */
export function chartBoard({ xs, width, floor, high }: Tubes) {
  const left = xs[0] - width / 2 - 0.16;
  const right = xs[xs.length - 1] + width / 2 + 0.16;
  // Never slimmer than Rosa, who may stand behind it.
  const across = xs.length > 1 ? right - left : Math.max(1.7, right - left);
  return { x: (left + right) / 2, y: floor - 0.6, width: across, height: high + 1.08 };
}

// ---- The shelf -----------------------------------------------------------------------------------------

export interface Cell {
  readonly x: number;
  readonly y: number;
  /** The size of the thing that stands here, about as wide as high. */
  readonly size: number;
}
export interface Shelf {
  readonly cells: readonly Cell[];
  /** The boards: middle and width, one per row. */
  readonly boards: readonly { readonly x: number; readonly y: number; readonly width: number }[];
  /** Where the child puts things together. */
  readonly hand: Cell;
}

/** The room the shelf fills: beside the child's hands in a wide scene, over them in a narrow one. */
function shelfRoom(stall: Stall) {
  const { counter, top, narrow } = stall;
  return narrow
    ? { left: -3.15, right: 3.15, bottom: counter + 1.95, top: top - 0.05 }
    : { left: -1.05, right: 4.75, bottom: counter + 0.2, top: top - 0.05 };
}

/** Lays out rows of things on the shelf, each row centred, all as big as the room lets them be. */
function shelve(stall: Stall, rows: readonly number[], wide: number): Shelf {
  const room = shelfRoom(stall);
  const high = (room.top - room.bottom) / rows.length;
  const most = Math.max(...rows);
  const size = Math.min(high * 0.86, (room.right - room.left) / most / wide, 1.7);
  const middle = (room.left + room.right) / 2;
  const cells: Cell[] = [];
  const boards = rows.map((count, row) => {
    const y = room.top - (row + 1) * high + (high - size) * 0.35;
    for (let n = 0; n < count; n++)
      cells.push({ x: middle + (n - (count - 1) / 2) * size * wide, y: y + size / 2, size });
    return { x: middle, y, width: Math.min(room.right - room.left, most * size * wide + 0.3) };
  });
  const { counter, narrow } = stall;
  const hand = narrow
    ? { x: -1.35, y: counter + 0.92, size: 1.75 }
    : { x: -2.3, y: counter + 1.05, size: 1.95 };
  return { cells, boards, hand };
}

/** The shelf with `count` places, in as many rows as give the biggest things. */
export function placeShelf(stall: Stall, count: number, row = false): Shelf {
  const room = shelfRoom(stall);
  // A row of lanterns is wider than it is high.
  const wide = row ? 1.78 : 0.96;
  let best = 1;
  let size = 0;
  for (let rows = 1; rows <= 4; rows++) {
    const across = Math.ceil(count / rows);
    const fits = Math.min(
      ((room.top - room.bottom) / rows) * 0.86,
      (room.right - room.left) / across / wide,
      1.7,
    );
    if (fits > size + 0.02) [best, size] = [rows, fits];
  }
  const across = Math.ceil(count / best);
  const rows = Array.from({ length: best }, (_, n) =>
    Math.max(0, Math.min(across, count - n * across)),
  );
  return shelve(stall, rows, wide);
}
/** The parts to choose from, one kind of part per row. */
export const placeMenu = (stall: Stall, rows: readonly number[]): Shelf =>
  shelve(stall, rows, 1.02);

// ---- Rosa, her guests and the lantern ---------------------------------------------------------------

/** Rosa behind the counter: her feet, and how big she is (1 is 2.6 units tall). */
export function placeRosa(
  stall: Stall,
  kind: FairFrame['kind'],
  charting = false,
): Point & { readonly size: number } {
  const { counter, narrow, top } = stall;
  const y = counter - 0.35;
  if (charting && kind !== 'ways' && kind !== 'count') {
    // The board with the bars takes her place: she climbs up and looks out over it, or steps
    // aside where the awning is too low.
    if (narrow) {
      const size = 1.12;
      return {
        x: kind === 'bags' ? 0 : kind === 'wheel' ? 2.15 : 1.75,
        y: Math.min(counter + 1.95, top - size * 2.2),
        size,
      };
    }
    if (kind === 'bags') return { x: 4.35, y, size: 0.95 };
  }
  if (kind === 'ways' || kind === 'count')
    return narrow ? { x: 1.75, y, size: 0.82 } : { x: -4.05, y, size: 1.12 };
  if (kind === 'bags') return { x: 0, y, size: narrow ? 1.5 : Math.min(1.4, (top - y) / 2.75) };
  if (narrow) return { x: kind === 'wheel' ? 2.25 : 1.8, y, size: 1.5 };
  return { x: 3.85, y, size: 1.22 };
}

/** The strip in front of the counter. Beside the big wheel it is shorter. */
function strip(stall: Stall, kind: FairFrame['kind']) {
  const to = stall.inner / 2 - 0.3;
  const from = kind === 'wheel' && !stall.narrow ? 0.75 : -to;
  return { from, to, wide: to - from };
}
/**
 * Where a guest stands: the one whose turn it is in the middle, with room for the wish beside
 * it; those who have been served gather at the left with what they got.
 */
export function guestSpot(
  stall: Stall,
  kind: FairFrame['kind'],
  index: number,
  places: number,
  current: boolean,
) {
  const { from, wide } = strip(stall, kind);
  if (current) return { x: from + wide * 0.47, size: Math.min(1.08, stall.counter * 0.56) };
  const pitch = Math.min(0.62, (wide * 0.32) / Math.max(1, places - 2));
  return { x: from + 0.15 + index * pitch, size: 0.72 };
}
/** The bubble with the wish, beside the guest whose turn it is. */
export function placeWish(stall: Stall, kind: FairFrame['kind']) {
  const { to } = strip(stall, kind);
  const guest = guestSpot(stall, kind, 0, 1, true);
  const left = guest.x + guest.size * 0.72;
  const right = to + 0.35;
  const width = Math.min(3.1, right - left);
  const height = Math.min(1.2, stall.counter - 0.5);
  return { x: left + width / 2, y: 0.24 + height / 2, width, height };
}

/** The lantern hangs from the awning at the left. */
export function placeLantern(stall: Stall, kind: FairFrame['kind']): Point {
  if (stall.narrow) return { x: kind === 'wheel' ? 3 : -2.95, y: stall.top - 0.55 };
  return { x: kind === 'wheel' ? 4.55 : -4.55, y: stall.top - 0.6 };
}

// ---- The string lights --------------------------------------------------------------------------------

export const BULB_TONES = ['#ffd84a', '#ff7f9c', '#6cc4ff', '#7fe08a'] as const;
/** The bulbs that are left flicker from this share of the time on. */
export const RESTLESS_FROM = 0.72;
/** The bulbs along the awning; the odd one is the middle one. */
export const AWNING_BULBS = 23;

/** When each bulb of a row goes out: 0 is first. From both ends to the middle, in turns. */
export const bulbOrder = (count: number): readonly number[] =>
  Array.from({ length: count }, (_, n) => (n < count / 2 ? n * 2 : (count - 1 - n) * 2 + 1)).map(
    (rank) => Math.min(rank, count - 1),
  );
/** Whether the bulb with this place in the order still burns when this share of the time is gone. */
export const isLit = (rank: number, count: number, gone: number): boolean =>
  gone < (rank + 1) / count;
