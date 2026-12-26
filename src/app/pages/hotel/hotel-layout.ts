import { waitsAt } from './hotel-seep';
import { type FloorPiece, type Piece, type Room, type Spot, spotsOf } from './hotel-room';

/**
 * Where everything in the room is, in pixels. The 3D room, the flat one and the fingers all use these
 * same places. The furniture is measured in units; a unit is as big as the picture allows.
 */
export interface Place {
  /** The middle, and where it stands. */
  readonly x: number;
  readonly y: number;
  /** How high and wide a thing is there. */
  readonly size: number;
  /** At the edge of the room: more than one thing stand from here on in this direction. */
  readonly lean?: 1 | -1;
}
export interface Zone {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
export interface HotelLayout {
  readonly width: number;
  readonly height: number;
  /** The wall is free from here. */
  readonly top: number;
  /** Pixels per unit. */
  readonly unit: number;
  /** Where the furniture stands, and where the floor ends at the trolley. */
  readonly floor: number;
  readonly edge: number;
  /** The middle of every piece on the floor, from the left. */
  readonly pieces: readonly { readonly piece: FloorPiece; readonly x: number }[];
  /** The board on the wall: its middle and its upper side. */
  readonly shelf: { readonly x: number; readonly y: number };
  readonly window: Place;
  /** The middle of each place, and what belongs to it. */
  readonly spots: Readonly<Partial<Record<Spot, Place & { readonly zone: Zone }>>>;
  /** The trolley, a place for every thing of the letter. */
  readonly tray: readonly Place[];
  /** Where the guest floats while reading, and where it comes through the wall and waits. */
  readonly guest: Place;
  readonly waits: Place;
}

/** How wide a piece is, and how high above the floor things lie in it, in units. */
export const SHAPES: Readonly<
  Record<
    Piece,
    { readonly wide: number; readonly on?: number; readonly in?: number; readonly behind?: number }
  >
> = {
  bed: { wide: 1.7, on: 1.08 },
  table: { wide: 1.4, on: 1.22 },
  chair: { wide: 0.95, on: 1.02 },
  chest: { wide: 1.15, in: 0.42 },
  tub: { wide: 1.5, in: 0.5 },
  wardrobe: { wide: 1.2, on: 2.42, in: 0.3 },
  shelf: { wide: 1.6, on: 0 },
  sofa: { wide: 1.9, on: 0.64, behind: 1.08 },
};
const GAP = 0.6;
/** A thing in the room, as a share of a unit. */
const THING = 0.8;
/** What stands in a gap stands a little further in front. */
const FRONT = 0.24;
/** From the floor up to what lies on the shelf, and the shelf itself. */
const SHELF_UP = 2.5;
const HIGH = SHELF_UP + THING + 0.1;
const DEFAULT = { width: 366, height: 400 };
/** What the time track takes off the top. */
export const trackInset = (height: number): number => (height < 300 ? 40 : 56);

export interface HotelNeeds {
  readonly room: Room;
  /** How many things there are altogether. */
  readonly things: number;
  /** The time track lies over the scene. */
  readonly timed: boolean;
}

export function hotelLayout(boxWidth: number, boxHeight: number, needs: HotelNeeds): HotelLayout {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const { room, things } = needs;
  const top = needs.timed ? trackInset(height) : 8;
  const wide = room.floor.reduce((sum, piece) => sum + SHAPES[piece].wide, 0) + GAP * 4;
  const free = height - top;
  // Below the furniture: the strip with what stands in front, the trolley with its wheels.
  const tray = THING + 0.42;
  const unit = Math.min((width - 6) / wide, (free - 6) / (HIGH + FRONT + 0.12 + tray), 150);
  // On the trolley the things may be bigger where there is height to spare.
  const pitch = Math.min((width - 24) / Math.max(things, 4), unit * 1.25);
  const below = free - 6 - unit * (HIGH + FRONT + 0.12 + 0.42);
  const lying = Math.min(pitch * 0.94, unit * 1.1, 104, Math.max(below, unit * THING));
  const spare = Math.max(0, below - lying);
  const down = height - 6 - unit * 0.36 - spare * 0.12;
  const edge = down - lying - unit * 0.1 - spare * 0.08;
  const floor = edge - unit * FRONT - spare * 0.1;

  // The furniture from the left, with the gaps between.
  let at = (width - wide * unit) / 2 + GAP * unit;
  const pieces = room.floor.map((piece) => {
    const w = SHAPES[piece].wide * unit;
    const x = at + w / 2;
    at += w + GAP * unit;
    return { piece, x };
  });
  // The shelf hangs over something low.
  const low = [1, 0, 2].find((n) => room.floor[n] !== 'wardrobe')!;
  const half = (SHAPES.shelf.wide / 2) * unit;
  const clear = (x: number) => Math.min(width - half - 6, Math.max(half + 6, x));
  const tall = room.floor.indexOf('wardrobe');
  const aside = tall === low + 1 ? -0.35 : tall >= 0 && tall === low - 1 ? 0.35 : 0;
  const shelf = { x: clear(pieces[low]!.x + aside * unit), y: floor - SHELF_UP * unit };
  // The window is over the other low piece, with a little distance from the shelf.
  const second = [2, 0, 1].find((n) => n !== low && room.floor[n] !== 'wardrobe')!;
  const side = Math.sign(pieces[second]!.x - pieces[low]!.x);
  const apart = Math.abs(pieces[second]!.x - shelf.x) - half;
  const wideOpen = Math.min(unit * 1.9, Math.max(unit * 1.3, apart * 1.7));
  const windowX = Math.min(
    width - wideOpen * 0.55,
    Math.max(wideOpen * 0.55, Math.max(side * pieces[second]!.x, side * shelf.x + half + wideOpen * 0.58) * side), // prettier-ignore
  );
  const window: Place = { x: windowX, y: floor - 1.5 * unit, size: wideOpen };

  const size = THING * unit;
  const spots: Partial<Record<Spot, Place & { zone: Zone }>> = {};
  for (const spot of spotsOf(room)) {
    const [rel, name] = spot.split(' ') as [string, string];
    if (rel === 'gap') {
      const n = Number(name);
      const next = pieces[n];
      const x = next
        ? next.x - (SHAPES[next.piece].wide / 2 + GAP / 2) * unit
        : pieces[n - 1]!.x + (SHAPES[pieces[n - 1]!.piece].wide / 2 + GAP / 2) * unit;
      const y = floor + FRONT * unit;
      const lean = n === 0 ? 1 : n === pieces.length ? -1 : undefined;
      spots[spot] = { x, y, size, lean, zone: { x, y: y - size * 0.55, w: GAP * unit * 1.1, h: size * 1.5 } }; // prettier-ignore
      continue;
    }
    const piece = name as Piece;
    const { wide: w, on = 0, in: inside = 0, behind = 0 } = SHAPES[piece];
    if (piece === 'shelf') {
      spots[spot] = { ...shelf, size, zone: { x: shelf.x, y: shelf.y - size * 0.45, w: w * unit, h: size * 1.3 } }; // prettier-ignore
      continue;
    }
    const { x } = pieces.find((one) => one.piece === piece)!;
    // What stands in front of something stands where the gaps are.
    const up = { on, in: inside, behind, before: -FRONT }[rel] ?? 0;
    const y = floor - up * unit;
    const [from, to] = zoneOf(piece, rel);
    spots[spot] = { x, y, size, zone: { x, y: floor - ((from + to) / 2) * unit, w: w * unit, h: (to - from) * unit } }; // prettier-ignore
  }

  const count = Math.max(things, 1);
  const ghost = Math.min(unit * 2.5, free * 0.5, width * 0.42);
  return {
    width,
    height,
    top,
    unit,
    floor,
    edge,
    pieces,
    shelf,
    window,
    spots,
    tray: Array.from({ length: count }, (_, n) => ({ x: width / 2 + (n - (count - 1) / 2) * pitch, y: down, size: lying })), // prettier-ignore
    guest: { x: width / 2, y: Math.min(floor - unit * 0.7, top + ghost * 1.25), size: ghost },
    waits: waitsAt({ width, top, unit, floor }, windowX),
  };
}
/** From which height to which one a place reaches, in units above the floor. */
function zoneOf(piece: Piece, rel: string): readonly [number, number] {
  const { on = 0 } = SHAPES[piece];
  if (piece === 'sofa') return rel === 'before' ? [-0.3, 0.52] : rel === 'on' ? [0.56, 1.24] : [1.28, 2.2]; // prettier-ignore
  if (piece === 'wardrobe') return rel === 'on' ? [2.3, 3.3] : [0, 2.3];
  if (rel === 'in') return [0, 1.5];
  return rel === 'on' ? [on - 0.08, on + 0.95] : [-0.1, on - 0.12];
}

/** What lies here has something before it: a board, or the back of the sofa. */
export const isInside = (spot: Spot | null): boolean =>
  spot === 'in chest' || spot === 'in tub' || spot === 'behind sofa';

// ---- What a finger means ---------------------------------------------------------------------------------

/** How many things share a place, and which one this is: they stand beside each other. */
export function among(place: Place, k: number, of: number): Place {
  if (of < 2) return place;
  const size = place.size * (of > 2 ? 0.72 : 0.84);
  const from = place.lean ? k * place.lean : k - (of - 1) / 2;
  return { x: place.x + from * size * 0.86, y: place.y, size };
}
const distance = ({ x, y, w, h }: Zone, px: number, py: number) =>
  Math.hypot(Math.max(0, Math.abs(px - x) - w / 2), Math.max(0, Math.abs(py - y) - h / 2));

/** Below the furniture: here is the trolley. */
export const onTray = (at: HotelLayout, y: number): boolean => y > at.edge + at.unit * 0.06;
/** The thing on the trolley that lies here. */
export function trayAt(at: HotelLayout, x: number): number | null {
  const pitch = at.tray.length > 1 ? at.tray[1]!.x - at.tray[0]!.x : at.width;
  const n = at.tray.findIndex((one) => Math.abs(one.x - x) <= Math.max(pitch, 44) / 2);
  return n >= 0 ? n : null;
}
/** The place in the room that is meant: the one the finger is in, or a close one. */
export function spotAt(at: HotelLayout, x: number, y: number): Spot | null {
  let best: Spot | null = null;
  let least = Math.max(26, at.unit * 0.45);
  let near = Infinity;
  for (const [spot, { zone }] of Object.entries(at.spots) as [Spot, { zone: Zone }][]) {
    const far = distance(zone, x, y);
    // Inside more than one of them the closest middle counts.
    const middle = Math.hypot(zone.x - x, zone.y - y);
    if (far < least || (far === least && middle < near)) [best, least, near] = [spot, far, middle];
  }
  return best;
}
