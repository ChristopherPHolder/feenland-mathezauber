import { askedPart, type SolidWork, thingNow } from './solid-play';
import {
  faceFor,
  fitsPrint,
  isSolid,
  type PartKind,
  type Print,
  type SolidId,
  SOLIDS,
  type ThingId,
} from './solid-shapes';
import { CRATES, riddleAnswer, type SolidTask, type SolidTaskOf } from './solid-tasks';
import {
  DEG,
  type Lens,
  lensAt,
  type Placed,
  type Point,
  restTurn,
  SHELF_TURN,
  shelfLayout,
  type ShelfLayout,
  soloLayout,
  sortLayout,
  turnPoint,
  turnToFace,
} from './solid-view';

/** One solid or flat shape on the stage. */
export interface PictureThing {
  /** The same thing keeps its key while it moves, so it glides instead of jumping. */
  readonly key: string;
  readonly id: ThingId;
  readonly at: Placed;
  /** 0 clear glass, 1 the golden glow of a finished order. */
  readonly glow: number;
  /** How solid it looks: tried solids fade on the shelf, sorted things as they drop. */
  readonly shown: number;
  /** Parts that glow gold, and rings on the ones still dark. */
  readonly lit: { readonly kind: PartKind; readonly parts: readonly number[] } | null;
  /** It sways from side to side, so its thickness shows. */
  readonly sways: boolean;
  /** Where it flies in from, the first time it shows. */
  readonly from?: Placed;
}

/** What the solids stage shows. The flat scene and the 3D world draw exactly this. */
export interface SolidPicture {
  readonly width: number;
  readonly height: number;
  /** What the time track takes off the top. */
  readonly top: number;
  readonly lens: Lens;
  readonly things: readonly PictureThing[];
  /** The paper with the print; `size` in pixels per unit, `room` the paper's side. */
  readonly paper: (Point & { print: Print; size: number; room: number }) | null;
  /** The print's outline once more, over the face held against it. */
  readonly match:
    | (Point & { readonly key: string; print: Print; size: number; fits: boolean })
    | null;
  /** The cloth over the riddle's solid: 0 it lies there, 1 it has flown off. */
  readonly cloth: (Point & { room: number; off: number }) | null;
  /** The shelf board, by its upper edge. */
  readonly board: { readonly y: number; readonly left: number; readonly right: number } | null;
}

/** The stage's size on the screen; 0 until it is measured. */
export interface Size {
  readonly width: number;
  readonly height: number;
  /** What the time track takes off the top. */
  readonly top: number;
}

/** How the thing being sorted rests: its thickness shows without the swaying too. */
const SORT_TURN = { yaw: 34 * DEG, pitch: 16 * DEG } as const;

export function solidPicture(
  task: SolidTask,
  work: SolidWork,
  size: Size,
  done: boolean,
): SolidPicture {
  switch (task.kind) {
    case 'light':
      return lightPicture(task, work, size, done);
    case 'sort':
      return sortPicture(task, work, size);
    default:
      return shelfPicture(task, work, size, done);
  }
}

/** Where a solid that turns on its own stands, at rest. */
export function lightPlace(task: SolidTaskOf<'light'>, work: SolidWork, size: Size) {
  const layout = soloLayout(size.width, size.height, task.solid, 1, size.top);
  const at: Placed = {
    ...layout.at,
    size: layout.size,
    ...restTurn(work.quarter, work.below),
  };
  return { ...layout, at };
}

function lightPicture(
  task: SolidTaskOf<'light'>,
  work: SolidWork,
  size: Size,
  done: boolean,
): SolidPicture {
  const { width, height, lens, at } = lightPlace(task, work, size);
  return {
    width,
    height,
    top: size.top,
    lens,
    things: [
      {
        key: 'solo',
        id: task.solid,
        at,
        glow: done ? 1 : 0,
        shown: 1,
        lit: { kind: askedPart(task, work), parts: work.lit },
        sways: false,
      },
    ],
    paper: null,
    match: null,
    cloth: null,
    board: null,
  };
}

/** Where crate `index` of `count` takes things in, on a stage of this size. */
export function crateMouth(count: number, index: number, size: Size, crates: number): Point {
  const { width, height } = size;
  return { x: (width * (index + 0.5)) / count, y: height - crates * 0.45 };
}

function sortPicture(task: SolidTaskOf<'sort'>, work: SolidWork, size: Size): SolidPicture {
  const things: PictureThing[] = [];
  const now = thingNow(task, work);
  const { width, height, lens, crates } = sortLayout(
    size.width,
    size.height,
    now ?? 'cube',
    size.top,
  );
  const last = work.step - 1;
  if (last >= 0) {
    // The thing just sorted drops into its crate and is gone; the crate shows its icon.
    const id = task.things[last]!;
    const list = CRATES[task.rule];
    const mouth = crateMouth(
      list.length,
      list.indexOf(work.placed[last]!),
      { width, height, top: size.top },
      crates,
    );
    things.push({
      key: `sort-${last}`,
      id,
      at: {
        ...mouth,
        ...SORT_TURN,
        size: sortLayout(size.width, size.height, id, size.top).size * 0.3,
      },
      glow: 0.6,
      shown: 0,
      lit: null,
      sways: false,
    });
  }
  if (now) {
    const { at, size: unit } = sortLayout(size.width, size.height, now, size.top);
    const place: Placed = { ...at, size: unit, ...SORT_TURN };
    things.push({
      key: `sort-${work.step}`,
      id: now,
      at: place,
      glow: 0,
      shown: 1,
      lit: null,
      sways: true,
      from: { ...place, y: -at.y, size: unit * 0.6 },
    });
  }
  return {
    width,
    height,
    top: size.top,
    lens,
    things,
    paper: null,
    match: null,
    cloth: null,
    board: null,
  };
}

/** How far a face lies in front of the solid's middle. */
function faceDepth(id: SolidId, normal: readonly [number, number, number]): number {
  const { body, round } = SOLIDS[id];
  if (round) return round.h / 2;
  return Math.max(
    ...body!.corners.map((c) => c[0] * normal[0] + c[1] * normal[1] + c[2] * normal[2]),
  );
}

/** A solid held up so that its face shows straight on, exactly as big as the print beside it. */
export function heldAgainst(id: SolidId, print: Print, lens: Lens, spot: Point, size: number) {
  const face = faceFor(id, print);
  if (!face) return { at: { ...spot, size, ...SHELF_TURN } satisfies Placed, face: null };
  const depth = faceDepth(id, face.normal);
  // The face is nearer to the eye than the middle, so the solid is made that much smaller.
  const real = (size * lens.far) / (lens.far + depth * size);
  const near = lens.far / (lens.far - depth * real);
  const turn = turnToFace(face.normal);
  // The face's own middle: a pyramid's sides lean, and their middle is not the solid's.
  const offset = faceMiddle(id, face.normal);
  const seen = turnPoint(offset, turn);
  return {
    at: {
      x: lens.x + (spot.x - lens.x) / near - seen[0] * real,
      y: lens.y + (spot.y - lens.y) / near + seen[1] * real,
      size: real,
      ...turn,
    } satisfies Placed,
    face,
  };
}

/** The middle of a face's print box on the solid. */
function faceMiddle(
  id: SolidId,
  normal: readonly [number, number, number],
): readonly [number, number, number] {
  const { body, round } = SOLIDS[id];
  if (round) return [0, (normal[1] * round.h) / 2, 0];
  const depth = faceDepth(id, normal);
  const on = body!.corners.filter(
    (c) => Math.abs(c[0] * normal[0] + c[1] * normal[1] + c[2] * normal[2] - depth) < 1e-6,
  );
  const mid = (axis: 0 | 1 | 2) => {
    const values = on.map((c) => c[axis]);
    return (Math.min(...values) + Math.max(...values)) / 2;
  };
  return [mid(0), mid(1), mid(2)];
}

/** The shelf's middle place, for the riddle's cloth. */
export const clothSpot = (layout: ShelfLayout) => ({
  x: layout.width / 2,
  y: layout.left.y,
  room: layout.left.room,
});

function shelfPicture(
  task: SolidTaskOf<'print'> | SolidTaskOf<'riddle'>,
  work: SolidWork,
  size: Size,
  done: boolean,
): SolidPicture {
  const layout = shelfLayout(size.width, size.height, task.solids, size.top);
  const { width, height, left, right, cells, board } = layout;
  const lens = lensAt(layout.lens, height);
  // The paper is as big as the biggest print needs, and everything on it in one scale.
  const scale = (left.room * 0.8) / 1.75;
  const held =
    task.kind === 'print' && work.up ? heldAgainst(work.up, task.print, lens, right, scale) : null;
  const things = task.solids.map((id, index): PictureThing => {
    const cell = cells[index]!;
    const rest: Placed = { ...cell.middle, size: cell.size, ...SHELF_TURN };
    const base = { key: `shelf-${id}`, id, lit: null, sways: false } as const;
    const tried = work.tried.includes(id);
    if (work.up === id && task.kind === 'print')
      return { ...base, at: held!.at, glow: work.found.includes(id) ? 1 : 0, shown: 1 };
    if (work.up === id) {
      const spot = clothSpot(layout);
      const unit = (spot.room * 0.38) / SOLIDS[id].reach;
      const at = { x: spot.x, y: spot.y, size: unit, ...SHELF_TURN };
      return { ...base, at, glow: 1, shown: 1, sways: true };
    }
    const found = work.found.includes(id);
    return { ...base, at: rest, glow: found ? 0.8 : 0, shown: tried ? 0.45 : 1 };
  });
  const spot = clothSpot(layout);
  return {
    width,
    height,
    top: size.top,
    lens,
    things,
    paper:
      task.kind === 'print'
        ? { x: left.x, y: left.y, room: left.room, print: task.print, size: scale }
        : null,
    match:
      task.kind === 'print' && held?.face
        ? {
            key: `shelf-${work.up}`,
            x: right.x,
            y: right.y,
            print: task.print,
            size: scale,
            fits: fitsPrint(work.up!, task.print),
          }
        : null,
    cloth: task.kind === 'riddle' ? { ...spot, off: done ? 1 : 0 } : null,
    board: {
      y: board.y,
      left: cells[0]!.x,
      right: cells.at(-1)!.x + cells.at(-1)!.width,
    },
  };
}

/** The solid a finished task leaves for the gallery. */
export function keepsake(task: SolidTask): SolidId {
  switch (task.kind) {
    case 'light':
      return task.solid;
    case 'riddle':
      return riddleAnswer(task);
    case 'print':
      return task.solids.find((id) => fitsPrint(id, task.print))!;
    case 'sort':
      return [...task.things].reverse().find(isSolid) ?? 'cube';
  }
}
