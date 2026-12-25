import { timeTrackRoom } from '@feenland/ui';

/**
 * Where everything stands, on the screen and in the 3D room. One pinhole camera is shared by the
 * Three.js world, the flat scene and the buttons over the things, so a button always lies on the
 * thing it packs. Lengths in the room are world units; the middle of the bed's front edge, where
 * the suitcase stands, is the origin.
 */

/** A box on the screen, in pixels from the scene's top left corner. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** How far the camera stands from the origin, and how far it looks down (radians). */
export const CAMERA_DISTANCE = 15;
export const CAMERA_PITCH = (11 * Math.PI) / 180;
const SIN = Math.sin(CAMERA_PITCH);
const COS = Math.cos(CAMERA_PITCH);

/** The room that has to fit around the origin: the dragon, the case, the hero, the window. */
export const ROOM = { width: 4.7, above: 3.35, below: 0.56 } as const;
/** The shelf's things stand in this plane, a little in front of the bed. */
export const SHELF_Z = 0.55;
/** A thing is at most this wide and tall at scale 1 (see suitcase-models). */
export const THING_SIZE = 1;

export interface Lens {
  /** Focal length in pixels. */
  readonly focal: number;
  /** Where the origin lies on the screen. */
  readonly x: number;
  readonly y: number;
}

export interface Cell extends Box {
  /** Where the thing's foot stands on the screen: the middle of the cell's plank. */
  readonly footX: number;
  readonly footY: number;
}

export interface SuitcaseLayout {
  readonly width: number;
  readonly height: number;
  /** The shelf stands beside the bed on wide screens and under it on upright ones. */
  readonly beside: boolean;
  readonly room: Box;
  readonly shelf: Box;
  readonly columns: number;
  readonly rows: number;
  readonly cells: readonly Cell[];
  readonly lens: Lens;
  /** Pixels one world unit covers at the shelf's front. */
  readonly unit: number;
  /** World scale of the things on the shelf. */
  readonly scale: number;
}

/** Room for a thing's name under it, in pixels. */
export function labelHeight(cellWidth: number): number {
  return cellWidth < 74 ? 26 : cellWidth < 104 ? 28 : 34;
}

/** A thing's round bottom hangs a little lower than its foot: keep the name clear of it. */
const labelGap = (cellHeight: number) => Math.max(5, cellHeight * 0.045);

const NAME_WIDTH = 86;
/** And in less than this the names lie on top of each other. */
const SMALL_NAME = 62;
/** Smaller than this and nobody sees what a thing is: then rather a name that is cut short. */
const PICTURE_SIZE = 32;

/** The grid whose cells show the things biggest. */
function grid(count: number, w: number, h: number): readonly [columns: number, rows: number] {
  let best: readonly [number, number] = [count, 1];
  let size = -Infinity;
  for (let columns = 2; columns <= Math.min(6, count); columns++) {
    const rows = Math.ceil(count / columns);
    const cellWidth = w / columns;
    const fit = Math.min(cellWidth, h / rows - labelHeight(cellWidth));
    // Fewer gaps in the last row win a tie.
    // Narrower than this and a name like Taschenlampe no longer fits under its thing.
    const cramped = Math.max(0, NAME_WIDTH - cellWidth) + Math.max(0, SMALL_NAME - cellWidth) * 3;
    const hidden = Math.max(0, PICTURE_SIZE - fit);
    const score = fit - (columns * rows - count) * 0.5 - cramped * 2 - hidden * 6;
    if (score > size) {
      size = score;
      best = [columns, rows];
    }
  }
  return best;
}

const DEFAULT = { width: 800, height: 520 };

/** How much of an upright screen the room may take: less of it for three rows of things. */
function roomShare(count: number, h: number): number {
  if (h < 460) return count > 6 ? 0.36 : 0.45;
  return count > 9 ? 0.46 : 0.52;
}

/** With `timed` the room and the shelf start below the time track. */
export function suitcaseLayout(
  count: number,
  width: number,
  height: number,
  timed = false,
): SuitcaseLayout {
  const w = width || DEFAULT.width;
  const full = height || DEFAULT.height;
  const inset = timeTrackRoom(timed, w, full);
  const plan = layoutBelow(count, w, full - inset, w / full > 1.25);
  if (!inset) return plan;
  const down = <B extends Box>(box: B): B => ({ ...box, y: box.y + inset });
  return {
    ...plan,
    height: full,
    room: down(plan.room),
    shelf: down(plan.shelf),
    cells: plan.cells.map((cell) => ({ ...down(cell), footY: cell.footY + inset })),
    lens: { ...plan.lens, y: plan.lens.y + inset },
  };
}

function layoutBelow(count: number, w: number, h: number, beside: boolean): SuitcaseLayout {
  const gap = Math.max(6, Math.min(w, h) * 0.018);
  let room: Box;
  let shelf: Box;
  if (beside) {
    // The room keeps its shape; the shelf takes what is left, at least 42 % of the width.
    const wanted = (h * ROOM.width) / (ROOM.above + ROOM.below);
    // On a small phone held sideways a long list needs more of it, and the room gets smaller.
    const least = w < 560 && h < 270 && count > 6 ? 0 : 0.46;
    const most = least ? 0.58 : 0.38;
    const roomWidth = Math.min(w * most, Math.max(w * least, wanted));
    room = { x: 0, y: 0, w: roomWidth, h };
    // Clear of the shelf's top board.
    const top = gap + h * 0.035;
    shelf = { x: roomWidth, y: top, w: w - roomWidth - gap * 1.6, h: h - top - gap };
  } else {
    const wanted = (w * (ROOM.above + ROOM.below)) / ROOM.width;
    const roomHeight = Math.min(h * roomShare(count, h), wanted);
    room = { x: 0, y: 0, w, h: roomHeight };
    shelf = { x: gap, y: roomHeight, w: w - gap * 2, h: h - roomHeight - gap };
  }
  const roomUnit = Math.min(room.w / ROOM.width, room.h / (ROOM.above + ROOM.below));
  const lens: Lens = {
    focal: roomUnit * CAMERA_DISTANCE,
    x: room.x + room.w / 2,
    y: beside ? room.h - (room.h - roomUnit * ROOM.above) * 0.62 : room.h - roomUnit * ROOM.below,
  };
  const [columns, rows] = grid(count, shelf.w, shelf.h);
  const cellWidth = shelf.w / columns;
  const cellHeight = shelf.h / rows;
  const label = labelHeight(cellWidth);
  const cells = Array.from({ length: count }, (_, index): Cell => {
    const row = Math.floor(index / columns);
    // A short last row stands in the middle.
    const inRow = row === rows - 1 ? count - row * columns : columns;
    const x = shelf.x + (index % columns) * cellWidth + ((columns - inRow) * cellWidth) / 2;
    const y = shelf.y + row * cellHeight;
    return {
      x,
      y,
      w: cellWidth,
      h: cellHeight,
      footX: x + cellWidth / 2,
      footY: y + cellHeight - label - labelGap(cellHeight),
    };
  });
  const middle = depthOf({ x: 0, y: -1, z: SHELF_Z });
  const unit = lens.focal / middle;
  const size = Math.min(cellWidth * 0.84, (cellHeight - label - labelGap(cellHeight)) * 0.86);
  return {
    width: w,
    height: h,
    beside,
    room,
    shelf,
    columns,
    rows,
    cells,
    lens,
    unit,
    scale: size / (unit * THING_SIZE),
  };
}

/** How far a point is in front of the camera. */
export function depthOf(p: Point3): number {
  return CAMERA_DISTANCE - p.y * SIN - p.z * COS;
}

/** Where a point of the room lies on the screen. */
export function project(lens: Lens, p: Point3): { x: number; y: number } {
  const depth = depthOf(p);
  return {
    x: lens.x + (lens.focal * p.x) / depth,
    y: lens.y - (lens.focal * (p.y * COS - p.z * SIN)) / depth,
  };
}

/** The point of the upright plane at depth `z` that lies under a pixel. */
export function unproject(lens: Lens, x: number, y: number, z: number): Point3 {
  // The ray through the pixel: forward, plus a share of up and right.
  const up = (lens.y - y) / lens.focal;
  const right = (x - lens.x) / lens.focal;
  const dirZ = -COS - up * SIN;
  const dirY = -SIN + up * COS;
  const s = (z - CAMERA_DISTANCE * COS) / dirZ;
  return { x: right * s, y: CAMERA_DISTANCE * SIN + dirY * s, z };
}
