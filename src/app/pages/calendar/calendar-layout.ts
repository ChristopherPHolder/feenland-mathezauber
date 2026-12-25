import { MONTHS, WEEKDAYS } from './calendar-dates';
import {
  type Answer,
  type Board,
  type Door,
  doorsOf,
  monthAnswer,
  type Page,
  rowsOf,
  weekdayAnswer,
} from './calendar-tasks';

/**
 * Where everything in the Calendar House goes, in pixels from the scene's top left. The 3D world
 * builds its doors into these boxes, the flat scene draws them, and the page lays its buttons
 * over them, so all three agree.
 */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
/** Where somebody stands: the middle of their feet, and how tall they are. */
export interface Stand {
  readonly x: number;
  readonly y: number;
  readonly size: number;
}
export interface SceneLayout {
  readonly board: Board;
  readonly width: number;
  readonly height: number;
  /** Tilo and his visitor stand under the board instead of beside it. */
  readonly narrow: boolean;
  /** Each door, window or field of the wheel; a button covers all of it. */
  readonly cells: ReadonlyMap<Answer, Box>;
  readonly doors: readonly Door[];
  /** The weekdays over the page's columns. */
  readonly heads: readonly Box[];
  /** The page's sign, and the one of the month after. */
  readonly title: Box | null;
  readonly foot: Box | null;
  /** The wall the doors are in: the page's frame, or the house from eaves to doorstep. */
  readonly wall: Box;
  /** The wheel's middle and size. */
  readonly wheel: { readonly x: number; readonly y: number; readonly r: number } | null;
  /** How high the roof stands over the wall. */
  readonly roof: number;
  /** Where the wall meets the ground. */
  readonly ground: number;
  readonly host: Stand;
  readonly guest: Stand;
}

/** Before the scene has been measured, and in tests. */
export const DEFAULT_SIZE = { width: 720, height: 640 } as const;

const clamp = (value: number, least: number, most: number) =>
  Math.max(least, Math.min(most, value));

/** The height the time track takes at the top of the scene, in pixels; 0 without a timer. */
export function trackRoom(timed: boolean | undefined, width: number, height: number): number {
  if (!timed) return 0;
  return width < 440 || height < 400 ? 41 : 52;
}

export function layoutFor(
  board: Board,
  page: Pick<Page, 'year' | 'month' | 'turn' | 'tall'> | null,
  width: number,
  height: number,
  timed = false,
): SceneLayout {
  const w = width || DEFAULT_SIZE.width;
  const h = height || DEFAULT_SIZE.height;
  const top = trackRoom(timed, w, h);
  return top ? lower(place(board, page, w, h - top), top) : place(board, page, w, h);
}

/** The same picture so many pixels further down, in a scene that is higher by as much. */
function lower(at: SceneLayout, by: number): SceneLayout {
  const down = <T extends { readonly y: number }>(one: T): T => ({ ...one, y: one.y + by });
  return {
    ...at,
    height: at.height + by,
    cells: new Map([...at.cells].map(([answer, box]) => [answer, down(box)])),
    heads: at.heads.map(down),
    title: at.title && down(at.title),
    foot: at.foot && down(at.foot),
    wall: down(at.wall),
    wheel: at.wheel && down(at.wheel),
    ground: at.ground + by,
    host: down(at.host),
    guest: down(at.guest),
  };
}

function place(
  board: Board,
  page: Pick<Page, 'year' | 'month' | 'turn' | 'tall'> | null,
  w: number,
  h: number,
): SceneLayout {
  switch (board) {
    case 'wheel':
      return wheelLayout(w, h);
    case 'page':
      return pageLayout(page!, w, h);
    default:
      return houseLayout(w, h);
  }
}

// ---- The wheel of the week ---------------------------------------------------------------------

/** How far out the doors of the wheel sit, and how big one is: shares of the radius. */
export const WHEEL = { ring: 0.68, door: 0.455, hub: 0.36 } as const;

function wheelLayout(width: number, height: number): SceneLayout {
  const narrow = width / height < 1.25;
  const strip = narrow ? clamp(height * 0.19, 58, 190) : clamp(height * 0.1, 24, 90);
  const side = narrow ? 0 : clamp(width * 0.26, 110, 260);
  const r = Math.min((width - side - 12) / 2, (height - strip - 10) / 2);
  const x = narrow ? width / 2 : Math.max(r + 8, (width - side) / 2);
  const y = narrow ? Math.max(r + 5, (height - strip) / 2) : 5 + r;
  const door = r * WHEEL.door;
  const cells = new Map<Answer, Box>(
    WEEKDAYS.map((weekday) => {
      const turn = ((weekday - 1) / 7) * Math.PI * 2;
      return [
        weekdayAnswer(weekday),
        {
          x: x + Math.sin(turn) * r * WHEEL.ring - door / 2,
          y: y - Math.cos(turn) * r * WHEEL.ring - door / 2,
          w: door,
          h: door,
        },
      ];
    }),
  );
  const size = narrow ? strip * 0.98 : clamp(r * 0.62, 80, 230);
  return {
    board: 'wheel',
    width,
    height,
    narrow,
    cells,
    doors: [],
    heads: [],
    title: null,
    foot: null,
    wall: { x: x - r, y: y - r, w: 2 * r, h: 2 * r },
    wheel: { x, y, r },
    roof: 0,
    ground: narrow ? height - strip * 0.62 : height - strip,
    host: { x, y: y + r * 0.33, size: r * 0.64 },
    guest: {
      x: narrow ? width * 0.8 : Math.min(width - size * 0.55, x + r + side * 0.5),
      y: height - strip * (narrow ? 0.08 : 0.25),
      size,
    },
  };
}

// ---- The house with twelve windows -------------------------------------------------------------

function houseLayout(width: number, height: number): SceneLayout {
  const narrow = width / height < 1.12;
  const [columns, rows] = narrow ? [3, 4] : [4, 3];
  const strip = clamp(height * (narrow ? 0.17 : 0.13), 44, 170);
  const roof = clamp(height * 0.15, 40, 150);
  const side = narrow ? 0 : clamp(width * 0.13, 58, 170);
  const eaves = Math.max(10, width * 0.025);
  const wallWidth = Math.min(width - 2 * (side + eaves), (height - strip - roof) * 1.75);
  const wall: Box = {
    x: (width - wallWidth) / 2,
    y: roof + 4,
    w: wallWidth,
    h: height - strip - roof - 4,
  };
  const edge = clamp(wallWidth * 0.02, 5, 18);
  const [cw, ch] = [(wall.w - 2 * edge) / columns, (wall.h - edge * 1.4) / rows];
  const gap = clamp(Math.min(cw, ch) * 0.045, 1.5, 7);
  const cells = new Map<Answer, Box>(
    MONTHS.map((month) => {
      const [column, row] = [(month - 1) % columns, Math.floor((month - 1) / columns)];
      return [
        monthAnswer(month),
        {
          x: wall.x + edge + column * cw + gap,
          y: wall.y + edge * 0.7 + row * ch + gap,
          w: cw - 2 * gap,
          h: ch - 2 * gap,
        },
      ];
    }),
  );
  // Upright they stand in the strip under the wall and leave the lowest signs free.
  const size = narrow ? strip * 0.9 : clamp(side * 1.15, 70, 210);
  const out = narrow ? size * 0.62 : side * 0.52;
  return {
    board: 'house',
    width,
    height,
    narrow,
    cells,
    doors: [],
    heads: [],
    title: null,
    foot: null,
    wall,
    wheel: null,
    roof,
    ground: height - strip,
    host: { x: out, y: height - strip * 0.12, size },
    guest: { x: width - out, y: height - strip * 0.12, size },
  };
}

/** Of a window's box, this much at the bottom is its sign. */
export const SIGN_SHARE = 0.29;

// ---- The page of a month -----------------------------------------------------------------------

function pageLayout(
  page: Pick<Page, 'year' | 'month' | 'turn' | 'tall'>,
  width: number,
  height: number,
): SceneLayout {
  const doors = doorsOf(page);
  const rows = rowsOf(doors);
  const narrow = width < 480 || width / height < 1.12;
  const side = narrow ? 0 : clamp(width * 0.135, 66, 180);
  // On a small phone the doors need the height more than Tilo does.
  const strip = narrow
    ? clamp(height * 0.16, height < 340 ? 30 : 46, 190)
    : clamp(height * 0.07, 14, 64);
  const edge = clamp(width * 0.012, 4, 14);
  const title = clamp(height * 0.085, 26, 62);
  const head = page.tall ? clamp(height * 0.105, 46, 66) : clamp(height * 0.065, 20, 46);
  const foot = page.turn ? title * 0.86 : 0;
  // Doors as big as fit, never much wider than high.
  const room = {
    w: (width - 2 * side - 2 * edge - 4) / 7,
    h: (height - strip - title - head - foot - 2 * edge) / rows,
  };
  const cw = Math.min(room.w, room.h * 1.3);
  const ch = Math.min(room.h, cw * 1.06);
  const wallHeight = title + head + rows * ch + foot + 2 * edge;
  const wall: Box = {
    x: (width - 7 * cw) / 2 - edge,
    y: Math.max(1, (height - strip - wallHeight) * (narrow ? 0.4 : 0.7)),
    w: 7 * cw + 2 * edge,
    h: wallHeight,
  };
  const left = wall.x + edge;
  const top = wall.y + edge + title;
  const gap = clamp(cw * 0.03, 1, 4);
  const cells = new Map<Answer, Box>(
    doors.map(({ answer, column, row }) => [
      answer,
      {
        x: left + column * cw + gap,
        y: top + head + row * ch + gap,
        w: cw - 2 * gap,
        h: ch - 2 * gap,
      },
    ]),
  );
  const ground = Math.max(wall.y + wall.h, height - strip);
  const size = narrow
    ? Math.min(strip * 1.05, (height - ground) * 1.02 + 12)
    : clamp(side * 1.12, 70, 220);
  const out = narrow ? size * 0.62 : (width - wall.w) / 4;
  const feet = narrow ? height - strip * 0.08 : height - strip * 0.3;
  return {
    board: 'page',
    width,
    height,
    narrow,
    cells,
    doors,
    heads: WEEKDAYS.map((weekday) => ({
      x: left + (weekday - 1) * cw + gap,
      y: top,
      w: cw - 2 * gap,
      h: head - gap,
    })),
    title: { x: left, y: wall.y + edge * 0.6, w: 7 * cw, h: title * 0.94 },
    foot: page.turn ? { x: left, y: top + head + rows * ch, w: 7 * cw, h: foot } : null,
    wall,
    wheel: null,
    roof: 0,
    ground,
    host: { x: out, y: feet, size },
    guest: { x: width - out, y: feet, size },
  };
}

export const middle = ({ x, y, w, h }: Box): { x: number; y: number } => ({
  x: x + w / 2,
  y: y + h / 2,
});
