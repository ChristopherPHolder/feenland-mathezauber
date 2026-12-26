import type { WashFrame } from './wash-frame';
import { MOST, type Sock } from './wash-lines';

/**
 * Where everything hangs on the screen. A sock is one unit wide and all lines hang in the plane
 * z = 0, their middle at the origin; the camera looks at them from the front and a little from
 * above. The 3D world, the flat scene and the buttons over them all use this one projection, so a
 * finger on a sock is a finger on that sock at every size of the screen.
 */
export const PITCH = (7 * Math.PI) / 180;
/** From the camera to the lines. */
export const DISTANCE = 40;
const SIN = Math.sin(PITCH);
const COS = Math.cos(PITCH);

/** From the post with the sign of a line to its first place, and from the last one to the post. */
export const SIDE_LEFT = 0.72;
export const SIDE_RIGHT = 0.3;
const WIDE = SIDE_LEFT + MOST + SIDE_RIGHT;
/** Between two columns of lines. */
const BETWEEN = 0.34;
/** Over the top line: Wilma sits there, and the clouds come by. */
export const ABOVE = 1.02;
/** Under a line, down to the toe of a sock. */
export const SOCK_HIGH = 1.16;
const TIGHT = 1.42;
const LOOSE = 2.05;
/** From the toes of the lowest line to the grass. */
const BELOW = 0.2;
const BIGGEST = 104;
/** How deep a line hangs through in the middle. */
export const SAG = 0.13;

export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Layout {
  readonly width: number;
  readonly height: number;
  /** Pixels per unit in the middle of the lines, and where that middle shows. */
  readonly scale: number;
  readonly cx: number;
  readonly cy: number;
  readonly count: number;
  readonly cols: number;
  readonly rows: number;
  /** From one line to the one below it. */
  readonly gap: number;
  /** The top line and the grass. */
  readonly top: number;
  readonly ground: number;
}

/** A point of the world on the screen. */
export function project(at: Layout, x: number, y: number, z = 0): Point & { near: number } {
  const near = DISTANCE / (DISTANCE - y * SIN - z * COS);
  return {
    x: at.cx + at.scale * x * near,
    y: at.cy - at.scale * (y * COS - z * SIN) * near,
    near,
  };
}
/** The place in the plane of the lines that shows at this pixel. */
export function placeAt({ scale, cx, cy }: Layout, px: number, py: number): Point {
  const q = (cy - py) / scale;
  const y = (q * DISTANCE) / (COS * DISTANCE + q * SIN);
  return { x: ((px - cx) / scale) * (1 - (y * SIN) / DISTANCE), y };
}

const DEFAULT = { width: 366, height: 420 };
/** What the time track takes off the top of a scene this high. */
export const trackInset = (height: number): number => (height < 300 ? 40 : 52);

export function layoutFor(
  boxWidth: number,
  boxHeight: number,
  count: number,
  { timed = false }: { timed?: boolean } = {},
): Layout {
  const width = boxWidth || DEFAULT.width;
  const full = boxHeight || DEFAULT.height;
  const inset = timed ? trackInset(full) : 0;
  const height = full - inset;
  const pad = Math.min(6, height * 0.015);
  const [w, h] = [width - 2 * pad, height - 2 * pad];
  const across = (cols: number) => cols * WIDE + (cols - 1) * BETWEEN;
  const down = (rows: number, gap: number) => ABOVE + rows * gap + BELOW - (gap - SOCK_HIGH);
  const fit = (cols: number) => {
    const rows = Math.ceil(count / cols);
    return { cols, rows, scale: Math.min(w / across(cols), h / down(rows, TIGHT), BIGGEST) };
  };
  // Two columns when the socks get clearly bigger that way.
  const [one, two] = [fit(1), fit(2)];
  const { cols, rows, scale } = two.scale > one.scale * 1.08 && count > 1 ? two : one;
  const spare = rows > 1 ? (h / scale - down(rows, TIGHT)) / (rows - 1) : 0;
  const gap = Math.min(LOOSE, TIGHT + Math.max(0, spare));
  const top = ((rows - 1) * gap) / 2;
  const ground = -top - SOCK_HIGH - BELOW;
  const all = top + ABOVE - ground;
  const over = h - all * scale;
  return {
    width,
    height: full,
    scale,
    cx: width / 2,
    // What is left over goes mostly above, into the sky.
    cy: inset + pad + over * 0.62 + (top + ABOVE) * scale,
    count,
    cols,
    rows,
    gap,
    top,
    ground,
  };
}

/** The post at the left end of a line, the one at the right end, and the height of both ends. */
export function lineAt({ cols, rows, gap, top }: Layout, line: number) {
  const col = Math.floor(line / rows);
  const all = cols * WIDE + (cols - 1) * BETWEEN;
  const left = -all / 2 + col * (WIDE + BETWEEN);
  return { left, right: left + WIDE, y: top - (line % rows) * gap };
}
/** Where the nth of so many socks is pegged. */
export function pegAt(at: Layout, line: number, n: number, of: number): Point {
  const { left, y } = lineAt(at, line);
  const middle = left + SIDE_LEFT + MOST / 2;
  const x = middle + (n - (of - 1) / 2);
  return { x, y: y - sagAt(at, line, x) };
}
/** How far below its ends a line hangs at this place. */
export function sagAt(at: Layout, line: number, x: number): number {
  const { left, right } = lineAt(at, line);
  const share = Math.min(1, Math.max(0, (x - left) / (right - left)));
  return SAG * 4 * share * (1 - share);
}
/** The line under a finger; anywhere in its strip counts. Null far away from all of them. */
export function lineUnder(at: Layout, { x, y }: Point): number | null {
  for (let line = 0; line < at.count; line++) {
    const { left, right, y: top } = lineAt(at, line);
    const above = top + Math.min(0.3, at.gap - SOCK_HIGH);
    if (x >= left - 0.2 && x <= right + 0.2 && y <= above && y > above - at.gap) return line;
  }
  return null;
}
/** Which sock of a line is under a finger, as its place on the line. */
export function sockUnder(at: Layout, line: number, of: number, { x }: Point): number | null {
  let best: number | null = null;
  let least = 0.62;
  for (let n = 0; n < of; n++) {
    const away = Math.abs(x - pegAt(at, line, n, of).x);
    if (away < least) [best, least] = [n, away];
  }
  return best;
}

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
function box(at: Layout, left: number, top: number, right: number, bottom: number): Box {
  const from = project(at, left, top);
  const to = project(at, right, bottom);
  return { x: from.x, y: from.y, width: to.x - from.x, height: to.y - from.y };
}
export function lineBox(at: Layout, line: number): Box {
  const { left, right, y } = lineAt(at, line);
  return box(at, left, y + 0.2, right, y - SOCK_HIGH - SAG);
}
export function sockBox(at: Layout, line: number, n: number, of: number): Box {
  const { x, y } = pegAt(at, line, n, of);
  return box(at, x - 0.48, y + 0.06, x + 0.48, y - SOCK_HIGH);
}
/** Wilma's place: on top of the post on the right. */
export const spiderAt = (at: Layout): Point => ({
  x: lineAt(at, at.count - 1).right - 0.45,
  y: at.top + 0.5,
});

// ---- Everything that hangs ------------------------------------------------------------------------------

/** One sock in the picture: where its peg is, and what goes on with it. */
export interface Place extends Point {
  readonly sock: Sock;
  readonly line: number;
  readonly held: boolean;
  readonly lit: boolean;
}
/** How far a sock comes up that was tapped and waits. */
export const LIFT = 0.2;
export function placesOf(
  at: Layout,
  { lines, held, lit, pegs }: Pick<WashFrame, 'lines' | 'held' | 'lit' | 'pegs'>,
): readonly Place[] {
  return lines.flatMap((socks, line) =>
    socks.map((sock, n) => {
      const mine = held?.id === sock.id;
      const peg = pegAt(at, line, n, pegs?.[line] ?? socks.length);
      const { x, y } = mine ? (held.at ?? { x: peg.x, y: peg.y + LIFT }) : peg;
      return { sock, line, x, y, held: mine, lit: lit.includes(sock.id) };
    }),
  );
}
/** The counted pegs that still wait for a sock. */
export function barePegs(
  at: Layout,
  { lines, pegs }: Pick<WashFrame, 'lines' | 'pegs'>,
): readonly (Point & { line: number })[] {
  return lines.flatMap((socks, line) =>
    Array.from({ length: Math.max(0, (pegs?.[line] ?? 0) - socks.length) }, (_, n) => ({
      ...pegAt(at, line, socks.length + n, pegs![line]!),
      line,
    })),
  );
}
/** The board of one line, under its sign and beside its socks. */
export const BOARD = { width: 0.68, height: 0.42 } as const;
export const boardAt = (at: Layout, line: number): Point => {
  const { left, y } = lineAt(at, line);
  return { x: left + 0.42, y: y - 0.62 };
};
/** From the left edge of the picture to over the lines, as the time runs out. */
export function cloudAt(at: Layout, near: number): Point {
  const edge = -at.width / 2 / at.scale - 1.4;
  return { x: edge + near * -edge * 1.05, y: at.top + 0.72 };
}
/** The board that says how a row goes on. */
export const signAt = (at: Layout): Point => ({ x: lineAt(at, 0).left + 0.78, y: at.top + 0.6 });
/** Where Wilma shows her new socks, and how big she is there. */
export const partyAt = (at: Layout): Point & { size: number } => ({
  x: 0,
  y: (at.top + at.ground) / 2 + 0.3,
  size: Math.min(4.6, (at.width / at.scale) * 0.56, (at.height / at.scale) * 0.72),
});
