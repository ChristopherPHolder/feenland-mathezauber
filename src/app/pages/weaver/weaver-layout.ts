/**
 * Where everything on Tilda's loom goes. The 3D world sets its camera from `loomFor`, the flat
 * fallback draws with `project`, and the page lays its buttons and numbers over the scene with
 * the same numbers, so all three agree to the pixel.
 *
 * World units: x runs along the ribbon with 0 in the loom's middle, y is up from the ground, z
 * comes towards the camera. The ribbon and the blanket lie in the plane z = 0. A narrow loom (a
 * phone, a tablet upright) weaves its ribbon in two bands, a wide one in one.
 */

import type { TaskKind } from './weaver-tasks';

export const CAMERA = { fov: 20, tilt: 6 } as const;
/** The size the scene is laid out for before it has been measured (and in tests). */
export const DEFAULT_SIZE = { width: 800, height: 460 } as const;

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const HALF_FOV = Math.tan(radians(CAMERA.fov) / 2);
const SIN = Math.sin(radians(CAMERA.tilt));
const COS = Math.cos(radians(CAMERA.tilt));

/** From the ground to the ribbon: the loom's feet, the lower beam and the basket's rim. */
const FOOT = 0.85;
/** The upper beam, and Tilda on her perch above it, hopping. */
const HEAD = 2.35;
/** How far the loom's posts stand outside the weaving. */
export const POST = 0.42;
const MARGIN = 0.34;

export interface Loom {
  readonly narrow: boolean;
  readonly width: number;
  readonly height: number;
  /** World width of the weaving, between the posts. */
  readonly inner: number;
  /** The band of height the ribbon is woven in. */
  readonly work: { readonly bottom: number; readonly top: number };
  /** The blanket above it: its first row hangs at the top. */
  readonly cloth: {
    readonly bottom: number;
    readonly top: number;
    readonly rows: number;
    readonly rowHeight: number;
    /** How many times a row's twelve beads run across the loom. */
    readonly repeats: number;
  };
  /** The middle of the upper beam. */
  readonly beam: number;
  readonly camera: { readonly distance: number; readonly y: number };
  /** Pixels one world unit covers in the ribbon's plane. */
  readonly scale: number;
}

/** The loom that fills a scene of this size. */
export function loomFor(width: number, height: number): Loom {
  const w = width || DEFAULT_SIZE.width;
  const h = height || DEFAULT_SIZE.height;
  const narrow = w < 640 || w / h < 1.35;
  const inner = narrow ? 6.6 : 12.4;
  const workHeight = narrow ? 2.5 : 1.75;
  const least = FOOT + workHeight + HEAD + (narrow ? 0.7 : 1.1);
  const scale = Math.min(w / (inner + 2 * (POST + MARGIN)), h / least);
  const visible = h / scale;
  // Spare height goes to the blanket, and beyond a full blanket to the trees.
  const rowHeight = narrow ? 0.44 : 0.42;
  const clothHeight = Math.min(9 * rowHeight, visible - FOOT - workHeight - HEAD);
  const spare = Math.max(0, visible - FOOT - workHeight - HEAD - clothHeight);
  const bottom = FOOT + spare * 0.35;
  const top = bottom + workHeight;
  const clothTop = top + clothHeight;
  return {
    narrow,
    width: w,
    height: h,
    inner,
    work: { bottom, top },
    cloth: {
      bottom: top,
      top: clothTop,
      rows: Math.max(1, Math.floor((clothHeight - 0.12) / rowHeight)),
      rowHeight,
      repeats: narrow ? 1 : 2,
    },
    beam: clothTop + 0.24,
    camera: { distance: visible / (2 * HALF_FOV), y: visible / 2 },
    scale,
  };
}

/** The camera's place: a little above the loom, looking down at its middle. */
export function cameraPlace({ camera }: Loom): { x: number; y: number; z: number } {
  return { x: 0, y: camera.y + camera.distance * SIN, z: camera.distance * COS };
}

/** A world point on screen, in pixels from the scene's top left: the pinhole camera of Three.js. */
export function project(loom: Loom, x: number, y: number, z = 0): { x: number; y: number } {
  const { distance, y: centre } = loom.camera;
  const dy = y - centre - distance * SIN;
  const dz = z - distance * COS;
  const depth = -dy * SIN - dz * COS;
  const upward = dy * COS - dz * SIN;
  const scale = loom.height / (2 * HALF_FOV * depth);
  return { x: loom.width / 2 + x * scale, y: loom.height / 2 - upward * scale };
}

export interface Spot {
  readonly x: number;
  readonly y: number;
  /** How wide the bead or tile is. */
  readonly size: number;
}
export interface Band {
  readonly from: number;
  readonly to: number;
  readonly y: number;
  readonly height: number;
}
export interface RibbonPlace {
  readonly spots: readonly Spot[];
  /** Where the ribbon rolls on unseen. */
  readonly gap: Spot | null;
  /** How high the roll is that hides the rest: over both ribbons of a pair. */
  readonly gapHeight: number;
  readonly bands: readonly Band[];
  /** From bead to bead. */
  readonly pitch: number;
  /** How far under a bead's middle its place number stands; 0 without numbers. */
  readonly label: number;
}

/** Room between the two sides of a border, for the mirror. */
export const MIRROR_GAP = 0.44;

/** Lays `count` pegs out on the loom, with a gap after `gapAfter` of them. */
export function placeRibbon(
  loom: Loom,
  count: number,
  {
    gapAfter = null,
    places = false,
    mirror = false,
    pair = false,
    jumps = false,
    kind,
  }: {
    gapAfter?: number | null;
    places?: boolean;
    mirror?: boolean;
    pair?: boolean;
    jumps?: boolean;
    kind?: TaskKind;
  } = {},
): RibbonPlace {
  if (!count) return { spots: [], gap: null, gapHeight: 1, bands: [], pitch: 1, label: 0 };
  if (pair) return placePair(loom, count / 2, gapAfter !== null, places);
  const cells = count + (gapAfter === null ? 0 : 1);
  // Beads a finger taps (mending, framing a piece) need room; the others may stand closer, so a
  // short ribbon stays in one line on a phone.
  const touched = kind === 'mend' || kind === 'piece';
  const limits = loom.narrow ? (touched ? [6, 14] : [8, 16]) : [12, 24];
  const rows = cells <= limits[0] || mirror ? 1 : cells <= limits[1] ? 2 : 3;
  const perRow = Math.ceil(cells / rows);
  const room = loom.inner - (mirror ? MIRROR_GAP : 0);
  const height = loom.work.top - loom.work.bottom;
  const pitch = Math.min(loom.narrow ? 1.25 : 1.3, room / perRow);
  const rowPitch = Math.min(height / rows, pitch * (places ? 1.5 : 1.34));
  const size = Math.min(pitch * 0.86, rowPitch * (places || jumps ? 0.62 : 0.78));
  const label = places ? size * 0.5 + rowPitch * 0.13 : 0;
  const middle = (loom.work.top + loom.work.bottom) / 2;
  // Room for the place numbers under the beads, or for the bows over the numbers.
  const lift = places ? 0.11 : jumps ? -0.1 : 0;
  const at = (cell: number): Spot => {
    const row = Math.floor(cell / perRow);
    const column = cell % perRow;
    const shift = mirror ? (column < perRow / 2 ? -MIRROR_GAP / 2 : MIRROR_GAP / 2) : 0;
    return {
      x: (column - (perRow - 1) / 2) * pitch + shift,
      y: middle + ((rows - 1) / 2 - row) * rowPitch + lift * rowPitch,
      size,
    };
  };
  const all = Array.from({ length: cells }, (_, cell) => at(cell));
  const gap = gapAfter === null ? null : all[gapAfter];
  const reach = (perRow * pitch) / 2 + (mirror ? MIRROR_GAP / 2 : 0);
  return {
    spots: gapAfter === null ? all : all.filter((_, cell) => cell !== gapAfter),
    gap,
    gapHeight: rowPitch * 0.94,
    bands: Array.from({ length: rows }, (_, row) => ({
      from: -reach,
      to: reach,
      y: middle + ((rows - 1) / 2 - row) * rowPitch,
      height: rowPitch * 0.94,
    })),
    pitch,
    label,
  };
}

/** Two ribbons of `count` pegs, bead under bead; both roll on unseen after the last one. */
function placePair(loom: Loom, count: number, rolls: boolean, places: boolean): RibbonPlace {
  const cells = count + (rolls ? 1 : 0);
  // The place numbers stand under the lower ribbon, once for both.
  const foot = places ? 0.44 : 0;
  const pitch = Math.min(loom.narrow ? 1.05 : 1.25, loom.inner / cells);
  const rowPitch = Math.min((loom.work.top - loom.work.bottom - foot) / 2, pitch * 1.42);
  const size = Math.min(pitch * 0.86, rowPitch * 0.72);
  const height = rowPitch * 0.88;
  const middle = (loom.work.top + loom.work.bottom + foot) / 2;
  const x = (cell: number) => (cell - (cells - 1) / 2) * pitch;
  const rows = [middle + rowPitch / 2, middle - rowPitch / 2];
  const reach = (cells * pitch) / 2;
  return {
    spots: rows.flatMap((y) => Array.from({ length: count }, (_, n) => ({ x: x(n), y, size }))),
    gap: rolls ? { x: x(count), y: middle - foot / 2, size } : null,
    gapHeight: rowPitch + height + foot,
    bands: [
      { from: -reach, to: reach, y: rows[0], height },
      { from: -reach, to: reach, y: rows[1] - foot / 2, height: height + foot },
    ],
    pitch,
    label: places ? height / 2 + 0.16 : 0,
  };
}

/** A box round neighbouring pegs, by its middle. */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** The stamp's frame round pegs `from` to `to` (without `to`): one box per row they lie in. */
export function frameRects(place: RibbonPlace, from: number, to: number): readonly Rect[] {
  const rows = new Map<number, Spot[]>();
  for (const spot of place.spots.slice(from, to))
    rows.set(spot.y, [...(rows.get(spot.y) ?? []), spot]);
  return [...rows.values()].map((spots) => {
    const [first, last] = [spots[0], spots[spots.length - 1]];
    return {
      x: (first.x + last.x) / 2,
      y: first.y,
      width: last.x - first.x + place.pitch * 0.98,
      height: Math.min(first.size * 1.24, place.bands[0].height + 0.1),
    };
  });
}

export interface StairPlace {
  /** The middle of each step's lowest tile. */
  readonly feet: readonly Spot[];
  readonly gap: Spot | null;
  /** From tile to tile, upwards. */
  readonly rise: number;
  /** Tiles are bricks: wider than high, so a tall step is still easy to count. */
  readonly wide: number;
  /** The board the tiles stand on. */
  readonly floor: number;
}

/**
 * How many tiles the staircase leaves room for. While a step is built that depends on the steps
 * the child can see, so the picture keeps its scale and gives no answer away.
 */
export function tallestStep(stairs: readonly { tiles: number | null; mine: boolean }[]): number {
  const seen = Math.max(0, ...stairs.map(({ mine, tiles }) => (mine ? 0 : (tiles ?? 0))));
  const open = stairs.some(({ tiles }) => tiles === null);
  return Math.max(open ? 12 : 8, Math.ceil(seen * 1.5), ...stairs.map(({ tiles }) => tiles ?? 0));
}

/** Lays a staircase out: `tallest` tiles must fit under the upper beam. */
export function placeStairs(
  loom: Loom,
  count: number,
  tallest: number,
  gapAfter: number | null = null,
): StairPlace {
  const cells = count + (gapAfter === null ? 0 : 1);
  const floor = loom.work.bottom + 0.38;
  const room = loom.cloth.top - 0.35 - floor;
  const pitch = Math.min(1.5, loom.inner / Math.max(1, cells));
  const rise = Math.min(pitch * 0.88, room / Math.max(6, tallest), 0.72);
  const all = Array.from({ length: cells }, (_, cell) => ({
    x: (cell - (cells - 1) / 2) * pitch,
    y: floor + rise / 2,
    size: rise * 0.94,
  }));
  return {
    feet: gapAfter === null ? all : all.filter((_, cell) => cell !== gapAfter),
    gap: gapAfter === null ? null : all[gapAfter],
    rise,
    wide: Math.min(pitch * 0.72, rise * 2),
    floor,
  };
}

/** The middle of bead `column` in row `row` of the blanket (row 0 hangs at the top). */
export function clothSpot(loom: Loom, row: number, column: number): Spot {
  const { cloth, inner } = loom;
  const pitch = (inner - 0.2) / (12 * cloth.repeats);
  return {
    x: (column - (12 * cloth.repeats - 1) / 2) * pitch,
    y: cloth.top - 0.12 - (row + 0.5) * cloth.rowHeight,
    size: Math.min(pitch, cloth.rowHeight) * 0.84,
  };
}
