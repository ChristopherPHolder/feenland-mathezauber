import type { Task } from './agent-game';

/**
 * Where everything is on the screen, in pixels of the scene: the machine with its strip, the paper
 * with the key, the chameleon on top. The 3D world, the flat scene and the buttons over them all use it.
 */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
export interface Layout {
  readonly width: number;
  readonly height: number;
  /** Pixels per unit: one unit is as wide as a letter of the machine. */
  readonly scale: number;
  /** Where the middle of the machine's foot shows. */
  readonly cx: number;
  readonly cy: number;
  readonly machine: Rect;
  /** The places of the message in the machine, and how wide one of them is. */
  readonly strip: Rect;
  readonly cell: number;
  readonly key: Rect;
  /** The key hangs beside the machine, not under it. */
  readonly beside: boolean;
  /** The chameleon stands here, and is so tall. */
  readonly perch: { readonly x: number; readonly y: number; readonly size: number };
  /** The thing hangs here in the air when it has jumped out. */
  readonly pop: { readonly x: number; readonly y: number; readonly size: number };
  /** The highest that the scene uses. */
  readonly top: number;
}
/** What the key looks like. That of the signs is written on the buttons, so it needs no paper. */
export type Paper = 'none' | 'corners' | 'alphabet' | 'wheel' | 'known';
export interface Shape {
  readonly places: number;
  readonly paper: Paper;
  /** So many known words. */
  readonly count: number;
}
export function paperOf({ kind: { way, code } }: Pick<Task, 'kind'>): Paper {
  if (way === 'crack') return 'known';
  if (code === 'signs') return 'none';
  return code === 'corners' || code === 'wheel' ? code : 'alphabet';
}
export const shapeOf = (task: Task): Shape => ({
  places: task.word.text.length,
  paper: paperOf(task),
  count: task.known.length,
});

const DEFAULT = { width: 366, height: 440 };
/** What the time track takes off the top of the scene; on a phone held sideways it is up in the bar. */
export const trackInset = (width: number, height: number): number =>
  height < 340 && width > 480 ? 0 : height < 300 ? 40 : 54;

/** The strip and the machine round it, in cells: a sign, a flap for the letter, and the frame. */
const FRAME = 0.32;
export const MARK = 0.92;
export const FLAP = 1;
export const TALL = MARK + FLAP + FRAME * 2 + 0.06;
/** From one place to the next. */
export const STEP = 1.08;
const wide = (places: number) => places * STEP + FRAME * 2;
const BIGGEST = 136;

/** From the smallest paper that can be read to one that is large enough. */
function paperRoom({ paper, count }: Shape, w: number): readonly [least: number, most: number] {
  switch (paper) {
    case 'none':
      return [0, 0];
    case 'corners':
      return [Math.min(w / 4 + 8, 108), Math.min(w / 4 + 16, 210)];
    case 'alphabet':
      return [86, Math.min(200, w / 3 + 20)];
    case 'wheel':
      return [100, Math.min(w, 460)];
    case 'known':
      return [count * 46 + 12, count * 130 + 12];
  }
}

/** The key under the machine or beside it: whichever leaves both of them larger. */
export function layoutFor(
  boxWidth: number,
  boxHeight: number,
  shape: Shape,
  { timed = false }: { readonly timed?: boolean } = {},
): Layout {
  const under = laidOut(boxWidth, boxHeight, shape, timed, false);
  if (shape.paper === 'none' || under.width < 480) return under;
  const beside = laidOut(boxWidth, boxHeight, shape, timed, true);
  const good = ({ cell, key }: Layout) =>
    Math.min(cell, 90) *
    (shape.paper === 'wheel' ? Math.min(key.w, key.h, 420) : Math.min(key.w, key.h * 2.4));
  return good(beside) > good(under) ? beside : under;
}
function laidOut(
  boxWidth: number,
  boxHeight: number,
  shape: Shape,
  timed: boolean,
  beside: boolean,
): Layout {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const inset = timed ? trackInset(width, height) : 0;
  const free = height - inset;
  const edge = 8;
  const units = wide(shape.places);
  if (beside) {
    const left = Math.round(width * 0.55);
    const foot = Math.max(10, free * 0.06);
    const cell = Math.min((left - edge) / units, (free - foot - 78) / TALL, BIGGEST);
    const [w, h] = [units * cell, TALL * cell];
    const machine = { x: edge + (left - edge - w) / 2, y: height - foot - h, w, h };
    const room = width - left - edge * 2;
    const most = Math.min(
      free - 12,
      Math.max(paperRoom(shape, room)[1], room * (shape.paper === 'corners' ? 1 : 0.7)),
    );
    const key = { x: left + edge, y: inset + 6 + (free - 12 - most) / 2, w: room, h: most };
    return placed(width, height, inset, cell, shape.places, machine, key, true);
  }
  const room = Math.min(width - edge * 2, 760);
  const [roomy, most] = paperRoom(shape, room);
  // On a very low screen the message needs its share, too.
  const least = roomy && Math.max(58, roomy * (free < 250 ? 0.76 : 1));
  const above = free < 230 ? 30 : Math.max(46, free * (most ? 0.22 : 0.34));
  const cell = Math.min((width - edge * 2) / units, (free - above - least - 14) / TALL, BIGGEST);
  const [w, h] = [units * cell, TALL * cell];
  const rest = free - h - 14;
  // Without a paper there is the front of the table.
  const paper = most ? Math.max(least, Math.min(most, rest * 0.6, rest - above)) : rest * 0.2;
  const y = inset + rest - paper + 2;
  const machine = { x: (width - w) / 2, y, w, h };
  const key = { x: (width - room) / 2, y: y + h + 7, w: room, h: paper };
  return placed(width, height, inset, cell, shape.places, machine, key, false);
}
function placed(
  width: number,
  height: number,
  top: number,
  cell: number,
  places: number,
  machine: Rect,
  key: Rect,
  beside: boolean,
): Layout {
  const over = machine.y - top;
  // It is about five units long for four units of height.
  const size = Math.min(over * 0.92, machine.w * 0.36, 230);
  const pop = Math.min(over * 0.8, machine.w * 0.3, 190);
  return {
    width,
    height,
    scale: cell,
    cx: machine.x + machine.w / 2,
    cy: machine.y + machine.h,
    machine,
    strip: { x: machine.x + (FRAME + (STEP - 1) / 2) * cell, y: machine.y + FRAME * cell, w: places * STEP * cell, h: (TALL - FRAME * 2) * cell }, // prettier-ignore
    cell,
    key,
    beside,
    perch: { x: machine.x + machine.w * 0.72, y: machine.y - 1, size },
    pop: { x: machine.x + machine.w * 0.26, y: machine.y - over * 0.46, size: pop },
    top,
  };
}

/** Far away, and straight from the front: what is nearer looks hardly bigger. */
export const DISTANCE = 60;
/** A point of the world on the screen. */
export function project(at: Pick<Layout, 'scale' | 'cx' | 'cy'>, x: number, y: number, z = 0) {
  const near = DISTANCE / (DISTANCE - z);
  return { x: at.cx + at.scale * x * near, y: at.cy - at.scale * y * near };
}
