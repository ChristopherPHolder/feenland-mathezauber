import type { Harbour } from './ferry-frame';

/**
 * Where everything lies, in pixels of the scene's box: the quay with the crowd, the ferries at its
 * edge, the lanes on the water and the far shore. The flat scene and the labels use the pixels as
 * they are; the 3D world asks `ground` which point of the ice or the water shows there.
 *
 * An upright box has the quay at the bottom and the water above it, a wide one has the quay on the
 * left.
 */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
export interface Point {
  readonly x: number;
  readonly y: number;
}
/** A ferry on the screen: the middle of its deck, and how far apart its seats are. */
export interface Mooring extends Point {
  readonly q: number;
}
export interface Layout {
  readonly width: number;
  readonly height: number;
  readonly wide: boolean;
  /** Down to here it is the far shore. */
  readonly shore: number;
  readonly quay: Box;
  /** Where the crowd stands. */
  readonly crowd: Box;
  /** Between two penguins on the quay, and how many tens stand side by side. */
  readonly p: number;
  readonly tensAcross: number;
  readonly berths: readonly Mooring[];
  readonly lanes: readonly Mooring[];
  /** The middle of the sign with the number. */
  readonly sign: Point;
}

/** Rows stand closer behind each other than penguins beside each other: the scene looks down. */
export const ROW = 0.92;
/** Between two tens. */
const GAP = 0.75;
/** What a ferry needs round its seats, in seats: stern and bow, and the hull below. */
const HULL = { across: 1.7, up: 1.35 } as const;
/** The biggest penguins and seats, in pixels: a small crowd fills its quay too. */
const BIGGEST = 62;
const DEFAULT = { width: 366, height: 400 };

export const colsOf = (seats: number): number => (seats <= 3 ? seats : Math.ceil(seats / 2));
export const rowsOf = (seats: number): number => (seats <= 3 ? 1 : 2);
/** The size of a whole ferry, in seats. */
export const ferrySize = (seats: number): { width: number; height: number } => ({
  width: colsOf(seats) + HULL.across,
  height: rowsOf(seats) * ROW + HULL.up,
});
/** The room that fits every one of these ferries: three seats in a row are wider than two and two. */
export const roomiest = (decks: readonly number[]): { width: number; height: number } => ({
  width: Math.max(...decks.map((seats) => ferrySize(seats).width)),
  height: Math.max(...decks.map((seats) => ferrySize(seats).height)),
});
/** A seat, counted from the middle of the deck, in seats. The back row fills first. */
export function seatAt(seats: number, seat: number): Point {
  const cols = colsOf(seats);
  const rows = rowsOf(seats);
  const row = Math.floor(seat / cols);
  const inRow = Math.min(cols, seats - row * cols);
  return { x: (seat % cols) - (inRow - 1) / 2, y: (row - (rows - 1) / 2) * ROW };
}

/** The best grid of `count` ferries in a box: as big as they get. */
function lanesIn(box: Box, count: number, decks: readonly number[], most: number): Mooring[] {
  const size = roomiest(decks);
  let best = { q: 0, cols: 1, rows: count };
  for (let cols = 1; cols <= count; cols++) {
    const rows = Math.ceil(count / cols);
    const q = Math.min(box.width / cols / size.width, box.height / rows / size.height, most);
    if (q > best.q * 1.001) best = { q, cols, rows };
  }
  const { q, cols, rows } = best;
  const across = Math.min(box.width / cols, size.width * q * 1.25);
  const down = Math.min(box.height / rows, size.height * q * 1.3);
  return Array.from({ length: count }, (_, n) => {
    const row = Math.floor(n / cols);
    return {
      x: box.x + box.width / 2 + ((n % cols) - (cols - 1) / 2) * across,
      // The first ferries lie at the back; the hull hangs below the deck.
      y: box.y + box.height / 2 + (row - (rows - 1) / 2) * down - q * 0.12,
      q,
    };
  });
}

export function layoutFor(boxWidth: number, boxHeight: number, harbour: Harbour): Layout {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const { ashore, berths: moored, room, decks, busy } = harbour;
  const wide = width > height * 1.3;
  const shore = Math.round(height * (wide ? 0.17 : 0.12));
  const pad = Math.max(6, Math.min(width, height) * 0.02);
  const quay: Box = wide
    ? { x: 0, y: shore, width: width * 0.43, height: height - shore }
    : { x: 0, y: height * 0.57, width, height: height * 0.43 };
  const sign = Math.min(46, height * 0.11);

  // ---- The crowd ----
  const crowd: Box = wide
    ? {
        x: pad,
        y: quay.y + sign * 0.9,
        width: quay.width - 2.5 * pad,
        height: quay.height - sign * 0.9 - pad,
      }
    : {
        x: pad,
        // With one ferry at the quay the sign has room beside it, else it stands on the quay.
        y: quay.y + (moored.length === 1 ? sign * 0.35 : sign * 0.8),
        width: width - 2 * pad,
        height: quay.height - (moored.length === 1 ? sign * 0.35 : sign * 0.8) - pad,
      };
  const tens = Math.max(1, Math.ceil(ashore / 10));
  let p = 0;
  let tensAcross = 1;
  for (let across = 1; across <= tens; across++) {
    const down = Math.ceil(tens / across);
    const wideBy = 5 * across + GAP * (across - 1) + 0.2;
    // Above the back row the heads need room.
    const highBy = (2 * down + (GAP / 2) * (down - 1)) * ROW + 0.55;
    const fit = Math.min(crowd.width / wideBy, crowd.height / highBy, BIGGEST);
    if (fit > p * 1.02) {
      p = fit;
      tensAcross = across;
    }
  }

  // A small crowd on a high quay stands a little further down, not right under the edge.
  const rows = Math.ceil(tens / tensAcross);
  const spare = crowd.height - ((2 * rows + (GAP / 2) * (rows - 1)) * ROW + 0.55) * p;
  const down = wide ? spare * 0.3 : Math.min(spare * 0.3, p * 0.4);

  // ---- The ferries ----
  const water: Box = wide
    ? {
        x: quay.width + pad,
        y: shore + pad,
        width: width - quay.width - 2 * pad,
        height: height - shore - 2 * pad,
      }
    : { x: pad, y: shore + pad * 0.5, width: width - 2 * pad, height: quay.y - shore - pad };
  let berths: Mooring[] = [];
  let open = water;
  if (moored.length) {
    const size = roomiest(moored);
    const most = Math.max(26, Math.min(BIGGEST, p * 1.15));
    if (wide) {
      // One above the other along the quay.
      const each = water.height / (busy ? moored.length : Math.max(2, moored.length));
      const column = water.width * (busy ? 0.42 : 0.62);
      const q = Math.min(column / size.width, (each * 0.92) / size.height, most);
      berths = moored.map((own, n) => ({
        x: water.x + (ferrySize(own).width * q) / 2,
        y: water.y + water.height * ((n + 0.5) / moored.length),
        q,
      }));
      if (busy) {
        const used = size.width * q + pad;
        open = { ...water, x: water.x + used, width: water.width - used };
      }
    } else {
      const band = water.height * (busy ? 0.42 : 0.6);
      const each = (moored.length === 1 ? 0.62 : 1 / moored.length) * water.width;
      const q = Math.min((each * 0.96) / size.width, band / size.height, most);
      berths = moored.map((_, n) => ({
        x: water.x + water.width * ((n + 0.5) / moored.length),
        y: quay.y - (size.height * q) / 2 - q * 0.1,
        q,
      }));
      if (busy) open = { ...water, height: water.height - size.height * q - pad };
    }
  }
  const lanes = lanesIn(open, room, decks, Math.max(24, p));
  return {
    width,
    height,
    wide,
    shore,
    quay,
    crowd: { ...crowd, y: crowd.y + down, height: crowd.height - down },
    p,
    tensAcross,
    berths,
    lanes,
    sign: {
      x: pad + sign * 0.85,
      y: wide ? quay.y - sign * 0.1 : quay.y + (moored.length === 1 ? -sign * 0.2 : sign * 0.2),
    },
  };
}

/** Where the feet of the penguin in this place on the quay stand: in fives, two fives make a ten. */
export function placeAt({ crowd, p, tensAcross }: Layout, place: number): Point {
  const ten = Math.floor(place / 10);
  const col = (ten % tensAcross) * (5 + GAP) + (place % 5);
  const row = Math.floor(ten / tensAcross) * (2 + GAP / 2) + Math.floor((place % 10) / 5);
  const across = 5 * tensAcross + GAP * (tensAcross - 1);
  return {
    // A crowd that is narrower than the quay stands in the middle of it, near the water.
    x: crowd.x + crowd.width / 2 + (col + 0.5 - across / 2) * p,
    y: crowd.y + (0.55 + (row + 0.5) * ROW) * p,
  };
}

// ---- The same points in the 3D world --------------------------------------------------------------

/** The camera looks down by this angle from far away, so that near and far are nearly alike. */
export const PITCH = (47 * Math.PI) / 180;
export const DISTANCE = 60;
const SIN = Math.sin(PITCH);
const COS = Math.cos(PITCH);
/** On the ground, a row lies further behind the next than it looks from above. */
export const ROW_DEEP = ROW / SIN;
/** A seat in the 3D ferry, in seats from the middle of its deck. */
export function seatDeep(seats: number, seat: number): { x: number; z: number } {
  const { x, y } = seatAt(seats, seat);
  return { x, z: y / SIN };
}
/** Pixels to one unit of the world, in the middle of the box. */
export const scaleOf = ({ width, height }: Pick<Layout, 'width' | 'height'>): number =>
  Math.min(width, height * 1.3) / 10;

/** The point at height 0 that shows at this pixel, and how many units one pixel is there. */
export function ground(
  at: Pick<Layout, 'width' | 'height'>,
  { x, y }: Point,
): { x: number; z: number; unit: number } {
  const scale = scaleOf(at);
  const down = (y - at.height / 2) / scale;
  const z = (down * DISTANCE) / (SIN * DISTANCE + down * COS);
  const near = DISTANCE / (DISTANCE - z * COS);
  return { x: (x - at.width / 2) / (scale * near), z, unit: 1 / (scale * near) };
}
/** The other way round: where a point of the world shows. */
export function project(
  at: Pick<Layout, 'width' | 'height'>,
  x: number,
  y: number,
  z: number,
): Point {
  const scale = scaleOf(at);
  const near = DISTANCE / (DISTANCE - y * SIN - z * COS);
  return {
    x: at.width / 2 + scale * x * near,
    y: at.height / 2 - scale * (y * COS - z * SIN) * near,
  };
}
