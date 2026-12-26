/**
 * Where everything is on the screen. The 3D world, the flat scene and the buttons over them use these
 * same places, so a finger on a square is a finger on that square.
 *
 * The book lies open with its fold across: the front page flat on the desk, with the squares, and the
 * back page leaning like a picture on an easel, with the landscape. Its middle is the middle of the
 * fold; x goes right, y up and z to the reader. The book is always ten units wide.
 */
export interface Spot {
  readonly x: number;
  readonly y: number;
}
export interface Point extends Spot {
  readonly z: number;
}
export interface PopupNeeds {
  readonly columns: number;
  readonly rows: number;
  readonly pictures: number;
  /** The words stand one below the other: the free lines between them are low. */
  readonly list: boolean;
  readonly broad: boolean;
  /** The whole front page is full of letters, and all of them can be tapped. */
  readonly grid: boolean;
  /** The time track lies over the scene, and the worm crawls on the upper edge of the book. */
  readonly timed: boolean;
  readonly worm: boolean;
}
export interface PopupLayout {
  readonly width: number;
  readonly height: number;
  /** Pixels per unit at the fold, and where its middle is. */
  readonly scale: number;
  readonly cx: number;
  readonly cy: number;
  /** How far the front page reaches to the reader, and how high the back page is. */
  readonly front: number;
  readonly back: number;
  /** The size of a square, and where the first one begins. */
  readonly cell: number;
  /** How broad a square is: more than high, when it takes a part of a word. */
  readonly broad: number;
  /** From one line to the next, in squares. */
  readonly step: number;
  readonly left: number;
  readonly top: number;
  /** The pictures on the back page: their foot, across and up the page, and their size. */
  readonly places: readonly (Spot & { readonly size: number })[];
}
export const BOOK = 10;
/** How steeply the camera looks down, how far away it is, and how far the back page leans back. */
export const PITCH = 1;
export const DISTANCE = 40;
export const LEAN = 0.6;
/** How much of a page is to be seen from there. */
const FLAT = Math.sin(PITCH);
const EASEL = Math.cos(PITCH - LEAN);
const DEFAULT = { width: 366, height: 400 };
const LARGEST = 1.75;
/** A square for a part of a word. */
const BROAD = 1.55;
const LARGEST_BROAD = 1.7;
/** The lowest book, in units on the screen, and the highest. */
const LOW = 7;
const HIGH = 11.2;
/** What the cover needs round the pages, and the worm above the book. */
const RIM = 0.35;
const WORM = 0.75;
/** Two lines of a list, with the free one between them, are a little more than one square apart. */
const CLOSE = 0.62;
/** What the time track takes off the top. */
export const trackInset = (height: number): number => (height < 300 ? 40 : 58);

/** So many in the back row and in the front row. */
const inRows = (count: number): readonly [number, number] =>
  count <= 3 ? [0, count] : [Math.floor(count / 2), Math.ceil(count / 2)];

export function popupLayout(boxWidth: number, boxHeight: number, needs: PopupNeeds): PopupLayout {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const inset = needs.timed ? trackInset(height) : 0;
  const tall = height - inset - 14;
  // The front edge is nearer, and so a little wider.
  const head = needs.worm ? WORM : RIM;
  const scale = Math.min((width - 8) / (BOOK * 1.12), tall / (LOW + head + RIM));
  const high = Math.min(HIGH, tall / scale - head - RIM);
  const { columns, rows } = needs;
  const step = needs.list ? CLOSE : 1;
  const lines = (rows - 1) * step + 1;
  // A low book full of letters: the squares get some of the room of the pictures.
  const wants = ((((BOOK - 0.7) / columns) * lines + 0.7) * FLAT * 1.08) / high;
  const share = needs.grid ? Math.min(0.68, Math.max(0.55, wants)) : 0.55;
  const back = (high * (1 - share)) / EASEL;
  const front = (high * share) / (FLAT * 1.08);
  const broad = needs.broad ? BROAD : 1;
  const cell = Math.min(
    (BOOK - 0.7) / (columns * broad),
    (front - 0.7) / lines,
    needs.broad ? LARGEST_BROAD : LARGEST,
  );
  const [behind, before] = inRows(needs.pictures);
  const size = Math.min(back * (behind ? 0.52 : 0.72), (BOOK - 0.6) / Math.max(before, 2.4));
  const row = (count: number, y: number, shift: number) =>
    Array.from({ length: count }, (_, n) => ({
      x: (n - (count - 1) / 2) * ((BOOK - 0.5) / Math.max(count, 2.6)) + shift,
      y,
      size,
    }));
  return {
    width,
    height,
    scale,
    cx: width / 2,
    cy: inset + 7 + (tall - (high - head + RIM) * scale) / 2 + back * EASEL * scale,
    front,
    back,
    cell,
    broad,
    step,
    left: (-columns * cell * broad) / 2,
    top: Math.max(0.35, (front - lines * cell) / 2),
    places: behind
      ? // Behind stand the first ones, a little to the side of those before them.
        [
          ...row(behind, back * 0.45, before > behind ? 0 : -0.5),
          ...row(before, 0.12, before > behind ? 0 : 0.5),
        ]
      : row(before, back * 0.1, 0),
  };
}

export function project({ cx, cy, scale }: PopupLayout, { x, y, z }: Point): Spot {
  const near = DISTANCE / (DISTANCE - y * Math.sin(PITCH) - z * Math.cos(PITCH));
  const up = y * Math.cos(PITCH) - z * Math.sin(PITCH);
  return { x: cx + x * scale * near, y: cy - up * scale * near };
}
/** A place on the back page: across, up the page, and out of it. */
export const onBack = (x: number, up: number, out = 0): Point => ({
  x,
  y: up * Math.cos(LEAN) + out * Math.sin(LEAN),
  z: -up * Math.sin(LEAN) + out * Math.cos(LEAN),
});
/** How far the three layers and the pictures come out of the page, flat and standing. */
export const LAYER_OUT = [
  [0.03, 0.22],
  [0.07, 0.62],
  [0.11, 1.15],
] as const;
export const PICTURE_OUT = [0.16, 1.3] as const;
/** What comes out of the page moves down on the screen by this share: the foot goes up instead. */
export const SINKS = Math.tan(PITCH - LEAN);
/** Where the worm is on the upper edge of the book, on its way to the bookmark (0 to 1). */
export const crawlTo = (share: number): number => -BOOK / 2 + 1.5 + (BOOK - 2.6) * share;
/** On its way it nibbles at the edge: a bite wherever its head has been. */
export const BITES = 9;
export const biteAt = (n: number): number => crawlTo((n + 0.5) / BITES);
/** No two bites are alike; some run into each other. */
export const biteSize = (n: number): number => 0.8 + ((n * 0.382 + 0.45) % 1) * 0.55;
export const bitten = (share: number): number =>
  Math.max(0, Math.min(BITES, Math.floor(share * BITES + 0.5)));
/** So far the cover looks out above the page. */
export const RIM_TOP = 0.26;
export const MARK_AT = BOOK / 2 - 0.62;
/** The middle of a square on the front page. */
export const cellSpot = (
  { left, top, cell, broad, step }: PopupLayout,
  x: number,
  y: number,
): Point => ({
  x: left + (x + 0.5) * cell * broad,
  y: 0,
  z: top + (y * step + 0.5) * cell,
});

export interface Button extends Spot {
  readonly w: number;
  readonly h: number;
}
/** A button over a square: its middle and its size in pixels. */
export function cellButton(at: PopupLayout, x: number, y: number): Button {
  const { cell, broad } = at;
  const middle = cellSpot(at, x, y);
  const [far, near] = [-0.5, 0.5].map((n) => project(at, { ...middle, z: middle.z + n * cell }));
  const left = project(at, { ...middle, x: middle.x - (cell * broad) / 2 });
  const { x: px } = project(at, middle);
  return { x: px, y: (far!.y + near!.y) / 2, w: (px - left.x) * 2, h: near!.y - far!.y };
}
/** A button over a picture. */
export function pictureButton(at: PopupLayout, n: number): Button {
  const { x, y, size } = at.places[n]!;
  const middle = project(at, onBack(x, y + size / 2));
  return { ...middle, w: size * at.scale * 0.92, h: size * at.scale * 0.88 };
}
