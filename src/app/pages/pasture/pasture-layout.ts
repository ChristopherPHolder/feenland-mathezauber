import { timeTrackRoom } from '@feenland/ui';
import {
  allCells,
  boxOf,
  colOf,
  edgesOf,
  placeOfEdge,
  rowOf,
  type Cells,
  type Grid,
} from './pasture-shapes';

/**
 * Where everything stands on the screen. The plot lies flat at height 0, one unit per tile, its
 * middle at the origin; the camera looks down on it from the front. The 3D world, the flat scene
 * and the buttons over them all use this one projection, so a finger on a tile is a finger on that
 * tile, at every screen size.
 *
 * The plot is the ground of a hillside. What stands on it stands straight up, and on a slope that
 * is a lean towards the hill (`LEAN`): fences, trees and dragons are seen from the front although
 * the camera looks steeply down on the tiles.
 */
export const PITCH = (68 * Math.PI) / 180;
export const LEAN = (38 * Math.PI) / 180;
/** From the camera to the middle of the plot. Far away, so rows at the back stay big enough. */
export const DISTANCE = 60;
const SIN = Math.sin(PITCH);
const COS = Math.cos(PITCH);
/** Room round the plot for the fence and the edge of the ground, in tiles. */
const RIM = 0.2;
/** How high a fence at the back reaches over the plot. */
const FENCE_TOP = 0.38;
const BIGGEST_TILE = 118;

export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Rect extends Point {
  readonly width: number;
  readonly height: number;
}
export interface Layout {
  readonly width: number;
  readonly height: number;
  readonly grid: Grid;
  /** The dragon and its order stand beside the plot instead of over it. */
  readonly wide: boolean;
  /** Pixels per tile at the middle of the plot, and where that middle shows. */
  readonly scale: number;
  readonly cx: number;
  readonly cy: number;
  /** Where the hill ends and the sky begins. */
  readonly crest: number;
  /** The bubble with the order. */
  readonly bubble: Rect;
  /** Where the waiting dragon's feet are, and how tall it is, in pixels. */
  readonly dragon: Point & { readonly size: number };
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
/** The point of the ground under a point of the screen. */
export function unproject(at: Layout, px: number, py: number): { x: number; z: number } {
  const a = (px - at.cx) / (at.scale * DISTANCE);
  const b = (at.cy - py) / (at.scale * DISTANCE);
  const z = (b * DISTANCE) / (b * COS - SIN);
  return { x: a * (DISTANCE - z * COS), z };
}
/** A point so far up from the ground, straight up on the slope. */
export const stand = (x: number, z: number, up: number): readonly [number, number, number] => [
  x,
  up * Math.cos(LEAN),
  z - up * Math.sin(LEAN),
];

/** From cells counted from the back left corner to the world. */
export const worldX = (grid: Grid, x: number): number => x - grid.cols / 2;
export const worldZ = (grid: Grid, z: number): number => z - grid.rows / 2;
export const cellMiddle = (grid: Grid, cell: number): { x: number; z: number } => ({
  x: worldX(grid, colOf(grid, cell) + 0.5),
  z: worldZ(grid, rowOf(grid, cell) + 0.5),
});

/** The plot's outline on the screen with its fence, for a middle at (0, 0) and one pixel per tile. */
function outline(grid: Grid) {
  const at = { cx: 0, cy: 0, scale: 1 } as Layout;
  const x = grid.cols / 2 + RIM;
  const back = project(at, ...stand(x, -grid.rows / 2, FENCE_TOP));
  const front = project(at, x, 0, grid.rows / 2 + RIM);
  return { half: Math.max(back.x, front.x), top: back.y, bottom: front.y };
}

const DEFAULT = { width: 366, height: 434 };

/** Places the plot, the bubble and the dragon in a box of so many pixels, under the time track. */
export function layoutFor(boxWidth: number, boxHeight: number, grid: Grid, timed = false): Layout {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const top = timeTrackRoom(timed, width, height);
  const at = place(width, height - top, grid);
  if (!top) return at;
  return {
    ...at,
    height,
    cy: at.cy + top,
    crest: at.crest + top,
    bubble: { ...at.bubble, y: at.bubble.y + top },
    dragon: { ...at.dragon, y: at.dragon.y + top },
  };
}

function place(width: number, height: number, grid: Grid): Layout {
  const wide = width > height * 1.35;
  const low = height < 330;
  const pad = wide && low ? 5 : Math.min(14, height * 0.03);
  const { half, top, bottom } = outline(grid);
  // Room for the plot: under the dragon, or beside it.
  const side = wide ? Math.min(width * 0.37, 330) : 0;
  const band = wide
    ? low
      ? pad
      : height * 0.07
    : Math.min(300, Math.max(100, height * (height < 380 ? 0.3 : 0.33)));
  const room = { x: side, y: band, width: width - side - pad, height: height - band - pad };
  const scale = Math.min(room.width / (2 * half), room.height / (bottom - top), BIGGEST_TILE);
  const cx = room.x + room.width / 2;
  // Low in its room on an upright screen, in the middle of it on a wide one.
  const spare = room.height - scale * (bottom - top);
  const cy = room.y + spare * (wide ? 0.55 : 0.62) - scale * top;
  if (wide) {
    const size = Math.min(side * 0.74, height * (low ? 0.4 : 0.42));
    const bubble: Rect = {
      x: pad,
      y: pad,
      width: side - pad * 1.5,
      height: Math.min(170, height - size - pad * (low ? 2 : 4)),
    };
    return {
      width,
      height,
      grid,
      wide,
      scale,
      cx,
      cy,
      crest: Math.max(18, height * 0.13),
      bubble,
      dragon: { x: side * 0.47, y: height - pad * (low ? 1 : 2.2), size },
    };
  }
  const size = Math.min(band * 0.86, width * 0.3);
  const left = size * 1.02 + pad;
  return {
    width,
    height,
    grid,
    wide,
    scale,
    cx,
    cy,
    crest: band * 0.62,
    bubble: { x: left, y: pad, width: Math.min(width - left - pad, 420), height: band - pad * 1.6 },
    dragon: { x: size * 0.5 + pad, y: band + pad * 0.4, size },
  };
}

// ---- For the buttons over the plot --------------------------------------------------------------------

/** The box round a tile on the screen. */
export function cellBox(at: Layout, cell: number): Rect {
  const { x, z } = cellMiddle(at.grid, cell);
  return boxRound([
    project(at, x - 0.5, 0, z - 0.5),
    project(at, x + 0.5, 0, z - 0.5),
    project(at, x - 0.5, 0, z + 0.5),
    project(at, x + 0.5, 0, z + 0.5),
  ]);
}
/** The box round several tiles. */
export function cellsBox(at: Layout, cells: Cells): Rect {
  const { col, row, wide, high } = boxOf(at.grid, cells);
  const x = worldX(at.grid, col);
  const z = worldZ(at.grid, row);
  return boxRound([
    project(at, x, 0, z),
    project(at, x + wide, 0, z),
    project(at, x, 0, z + high),
    project(at, x + wide, 0, z + high),
  ]);
}
function boxRound(points: readonly Point[]): Rect {
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}
/** The middle of a side on the screen. */
export function edgeSpot(at: Layout, edge: number): Point {
  const { x, z } = placeOfEdge(at.grid, edge);
  return project(at, worldX(at.grid, x), 0, worldZ(at.grid, z));
}
/** The tile under a point of the screen, or null beside the plot. */
export function cellUnder(at: Layout, px: number, py: number): number | null {
  const { x, z } = unproject(at, px, py);
  const col = Math.floor(x + at.grid.cols / 2);
  const row = Math.floor(z + at.grid.rows / 2);
  if (col < 0 || row < 0 || col >= at.grid.cols || row >= at.grid.rows) return null;
  return row * at.grid.cols + col;
}
/** The nearest of these sides, as long as the finger is close to it. */
export function edgeUnder(
  at: Layout,
  px: number,
  py: number,
  edges: readonly number[],
): number | null {
  let best: number | null = null;
  let least = Math.max(26, at.scale * 0.46);
  for (const edge of edges) {
    const spot = edgeSpot(at, edge);
    const distance = Math.hypot(spot.x - px, spot.y - py);
    if (distance < least) {
      least = distance;
      best = edge;
    }
  }
  return best;
}
/** All corners of the plot's tiles that touch these cells, for the pegs. */
export function pegsOf(grid: Grid, cells: Cells): readonly { x: number; z: number }[] {
  const found = new Map<string, { x: number; z: number }>();
  for (const cell of cells) {
    const { x, z } = cellMiddle(grid, cell);
    for (const [dx, dz] of [
      [-0.5, -0.5],
      [0.5, -0.5],
      [-0.5, 0.5],
      [0.5, 0.5],
    ])
      found.set(`${x + dx},${z + dz}`, { x: x + dx, z: z + dz });
  }
  return [...found.values()];
}
/** Every side of the plot, for the specs. */
export const allEdges = (grid: Grid): readonly number[] => [
  ...new Set(allCells(grid).flatMap((cell) => [...edgesOf(grid, cell)])),
];

// ---- Who else is on the hill ----------------------------------------------------------------------------

/** Where an animal can stand: its feet, and how tall it may be, in pixels. */
export interface RestSpot extends Point {
  readonly size: number;
}
/** Smaller than this nobody would know what it is. */
const SMALLEST = 34;

/**
 * Places on the hill where nothing else is: clear of the plot, the waiting dragon, its order and
 * the time track. The first is high up on the hill, the others lie low. A small screen has room
 * for fewer, or for none.
 */
export function restSpots(at: Layout, count: number): readonly RestSpot[] {
  const { width, height, grid, bubble, dragon, scale } = at;
  const plot = cellsBox(at, allCells(grid));
  const rim = Math.max(5, scale * RIM);
  const taken: Rect[] = [
    { x: 0, y: -999, width, height: 999 + timeTrackRoom(true, width, height) + 2 },
    {
      x: plot.x - rim,
      y: plot.y - rim * 2,
      width: plot.width + rim * 2,
      height: plot.height + rim * 3,
    },
    bubble,
    {
      x: dragon.x - dragon.size * 0.68,
      y: dragon.y - dragon.size,
      width: dragon.size * 1.36,
      height: dragon.size * 1.1,
    },
  ];
  const biggest = Math.min(height * 0.24, width * 0.17, scale * 1.05, 118);
  const spots: RestSpot[] = [];
  for (let nr = 0; nr < count; nr++) {
    const cap = biggest * (nr ? 0.8 : 1);
    let best: RestSpot | null = null;
    let most = 0;
    for (let col = 1; col < 32; col++)
      for (let row = 0; row <= 24; row++) {
        const x = (width * col) / 32;
        const y = at.crest + 12 + ((height - at.crest - 18) * row) / 24;
        const size = Math.min(cap, room(x, y, width, height, taken));
        if (size < SMALLEST) continue;
        const high = (y - at.crest) / (height - at.crest);
        // Big counts most; then high up for the first, further down for the others.
        const worth = size * (1 + 0.25 * (nr ? high : 1 - high));
        if (worth > most) [best, most] = [{ x, y, size }, worth];
      }
    if (!best) break;
    spots.push(best);
    taken.push({
      x: best.x - best.size * 0.55,
      y: best.y - best.size,
      width: best.size * 1.1,
      height: best.size * 1.12,
    });
  }
  return spots;
}
/** How tall something with its feet here can be without touching any of these. */
function room(x: number, y: number, width: number, height: number, taken: readonly Rect[]): number {
  // Clear of the edges too, with room for a shadow below.
  let size = Math.min(Math.min(x, width - x) / 0.55, (height - y - 4) / 0.14);
  for (const box of taken) {
    if (y < box.y - 3) continue;
    const aside = Math.max(box.x - x, x - box.x - box.width);
    const above = y - (box.y + box.height);
    size = Math.min(size, Math.max(aside / 0.55, above));
  }
  return size;
}

/** The banks of a brook `long` tiles long, all the way round: how far to the side, how far along. */
export function brookBank(
  long: number,
  half: number,
  more: number,
): readonly (readonly [side: number, along: number])[] {
  const steps = long * 6;
  const reach = long / 2 + more;
  const middle = Array.from({ length: steps + 1 }, (_, step) => {
    const along = -reach + (2 * reach * step) / steps;
    return [0.045 * Math.sin(along * Math.PI), along] as const;
  });
  return [
    ...middle.map(([side, along]) => [side + half, along] as const),
    ...middle.map(([side, along]) => [side - half, along] as const).reverse(),
  ];
}
