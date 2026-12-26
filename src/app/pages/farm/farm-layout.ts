import type { FarmFrame } from './farm-frame';
import type { Pile } from './farm-rules';

/**
 * Where everything stands on the screen. One unit is a little less than the place of an animal, the
 * middle of the farm is at the origin, and the camera looks down on it from the front. The 3D world,
 * the flat scene and the labels over them all use this one projection.
 */
export const PITCH = (50 * Math.PI) / 180;
export const DISTANCE = 40;
const [SIN, COS] = [Math.sin(PITCH), Math.cos(PITCH)];

/** The place of an animal. */
export const CELL = { w: 1.32, d: 1.16 } as const;
/** The fox's farm is further away, and smaller. */
export const FAR = 0.78;
/** From the edge of the outer places to the fence. */
export const FENCE = 0.16;
const ROAD = 1.5;
const GAP = 0.18;
/** A tray holds ten, in two rows of five. */
export const TRAY = { w: 1.72, d: 0.78, step: 0.32 } as const;
/** What stands at the very back is so high. */
const HEAD = 1.25;
const TRUCK = 2.1;
/** One truck alone has its order beside it, and the farmer in front of it. */
const ALONE = 5.3;

export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Spot {
  readonly x: number;
  readonly z: number;
}
/** A fenced piece of ground, given by its middle. */
export interface Yard extends Spot {
  readonly cols: number;
  readonly rows: number;
  readonly size: number;
  readonly w: number;
  readonly d: number;
}
export interface Tray extends Spot {
  /** Which good, and which ten of it. */
  readonly good: number;
  readonly n: number;
}
export interface Layout {
  readonly width: number;
  readonly height: number;
  /** Pixels per unit in the middle of the farm, and where that middle shows. */
  readonly scale: number;
  readonly cx: number;
  readonly cy: number;
  readonly yards: readonly Yard[];
  readonly road: number;
  readonly trucks: readonly Spot[];
  readonly trays: readonly Tray[];
  /** The farmer of each farm stands here. */
  readonly farmers: readonly Spot[];
  /** The farthest to the front that anything reaches. */
  readonly front: number;
}
export type Shape = Pick<FarmFrame, 'trays'> & {
  /** The places of every farm: the child's, and in a match the fox's. */
  readonly places: readonly number[];
  readonly trucks: number;
};
export const shapeOf = ({ trays, trucks, farms }: FarmFrame): Shape => ({
  places: farms.map(({ places }) => places),
  trays,
  trucks: trucks.length,
});

const DEFAULT = { width: 366, height: 400 };
/** What the time track takes off the top of the scene; on a phone held sideways it is up in the bar. */
export const trackInset = (width: number, height: number): number =>
  height < 340 && width > 480 ? 0 : height < 300 ? 40 : 54;

/** The strip with the numbers of all goods lies over the bottom of the scene. */
export const footInset = (height: number): number => (height < 300 ? 32 : 42);

type View = Pick<Layout, 'scale' | 'cx' | 'cy'>;
/** A point of the world on the screen. */
export function project(at: View, x: number, y: number, z: number): Point & { near: number } {
  // What is nearer to the camera looks bigger, by this much.
  const near = DISTANCE / (DISTANCE - y * SIN - z * COS);
  return {
    x: at.cx + at.scale * x * near,
    y: at.cy - at.scale * (y * COS - z * SIN) * near,
    near,
  };
}

/** The trays, line after line, no line wider than the farm. */
function trayLines(trays: Pile, wide: number) {
  const lines: { items: { good: number; n: number; w: number }[]; w: number }[] = [];
  trays.forEach((count, good) => {
    for (let n = 0; n < count; n++) {
      const w = TRAY.w + (n ? 0.06 : 0.16);
      const last = lines.at(-1);
      if (last && last.w + w <= wide) {
        last.items.push({ good, n, w });
        last.w += w;
      } else lines.push({ items: [{ good, n, w }], w });
    }
  });
  return lines;
}

export function layoutFor(
  boxWidth: number,
  boxHeight: number,
  { places: each, trays, trucks }: Shape,
  { timed = false }: { readonly timed?: boolean } = {},
): Layout {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const inset = timed ? trackInset(width, height) : 0;
  const free = height - inset - footInset(height) - 4;
  const fox = each.length > 1;
  // Both yards have as many animals in a row, so nobody has to count which one is bigger.
  const places = Math.max(...each);
  const deepOf = (count: number, cols: number) => Math.ceil(count / cols) * CELL.d + FENCE * 2;
  let best: Layout | null = null;
  for (let cols = 2; cols <= places; cols++) {
    const rows = Math.ceil(places / cols);
    // No column without an animal.
    if (cols > 2 && Math.ceil(places / (cols - 1)) === rows) continue;
    const yardWide = cols * CELL.w + FENCE * 2;
    const roadWide = trucks > 1 ? trucks * TRUCK + 0.5 : ALONE;
    const wide = Math.max(yardWide, roadWide);
    const lines = trayLines(trays, wide + 0.3);
    const mine = deepOf(each[0]!, cols);
    const far = fox ? deepOf(each[1]!, cols) * FAR : 0;
    const theirs = fox ? far + GAP : 0;
    const deep = theirs + ROAD + GAP + mine + GAP + lines.length * (TRAY.d + 0.12);
    const back = -deep / 2;
    const road = back + theirs + ROAD / 2;
    const yard = road + ROAD / 2 + GAP + mine / 2;
    const first = yard + mine / 2 + GAP + TRAY.d / 2;
    const flat = { scale: 1, cx: 0, cy: 0 };
    const top = project(flat, 0, fox ? HEAD * FAR : HEAD, fox ? back + 0.4 : back + ROAD * 0.4).y;
    const bottom = project(flat, 0, 0, deep / 2).y;
    const half = project(
      flat,
      Math.max(wide, ...lines.map(({ w }) => w)) / 2 + 0.12,
      0,
      deep / 2,
    ).x;
    const scale = Math.min((width - 6) / 2 / half, free / (bottom - top), 145);
    if (best && best.scale >= scale) continue;
    const placed: Tray[] = [];
    lines.forEach(({ items, w }, n) => {
      let x = -w / 2;
      const z = first + n * (TRAY.d + 0.12);
      for (const one of items) {
        placed.push({ good: one.good, n: one.n, x: x + one.w - TRAY.w / 2, z });
        x += one.w;
      }
    });
    best = {
      width,
      height,
      scale,
      cx: width / 2,
      cy: inset + 2 + (free - scale * (bottom - top)) / 2 - scale * top,
      yards: [
        { x: 0, z: yard, cols, rows: Math.ceil(each[0]! / cols), size: 1, w: yardWide, d: mine },
        ...(fox
          ? [{ x: 0, z: back + far / 2, cols, rows: Math.ceil(each[1]! / cols), size: FAR, w: yardWide * FAR, d: far }] // prettier-ignore
          : []),
      ],
      road,
      trucks: Array.from({ length: trucks }, (_, n) => ({ x: trucks > 1 ? (n - (trucks - 1) / 2) * TRUCK : -0.75, z: road })), // prettier-ignore
      trays: placed,
      farmers: fox
        ? [
            { x: roadWide / 2 - 0.05, z: road + 0.5 },
            { x: 0.05 - roadWide / 2, z: road - 0.6 },
          ]
        : [{ x: trucks > 1 ? -roadWide / 2 - 0.05 : -2.2, z: road + 0.42 }],
      front: deep / 2,
    };
  }
  return best!;
}

/** Where the nth animal of a farm stands: the front row fills first, from the left. */
export function standsAt({ x, z, cols, rows, size }: Yard, n: number): Spot {
  const row = rows - 1 - Math.floor(n / cols);
  return {
    x: x + ((n % cols) - (cols - 1) / 2) * CELL.w * size,
    z: z + (row - (rows - 1) / 2) * CELL.d * size,
  };
}
/** The nth place of a tray. */
export const slotAt = ({ x, z }: Spot, n: number): Spot => ({
  x: x + ((n % 5) - 2) * TRAY.step,
  z: z + (Math.floor(n / 5) - 0.5) * TRAY.step,
});
/** Where the nth egg lies; beyond the last tray they lie in a heap on that one. */
export function goodAt(at: Pick<Layout, 'trays'>, good: number, n: number): Spot & { y: number } {
  const mine = at.trays.filter((tray) => tray.good === good);
  const tray = mine[Math.floor(n / 10)];
  if (tray) return { ...slotAt(tray, n % 10), y: 0 };
  const over = n - mine.length * 10;
  const last = mine.at(-1) ?? { x: 0, z: 0 };
  const spot = slotAt(last, over % 10);
  return { ...spot, y: 0.24 * (1 + Math.floor(over / 10)) };
}
