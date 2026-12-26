import type { MuseumTask } from './museum-stages';

/**
 * Where everything in the hall stands, in pixels. The 3D hall, the flat one, the signs and the
 * fingers all use these same places.
 */
export interface MuseumNeeds {
  readonly kind: MuseumTask['kind'];
  /** How many things or people stand in the hall. */
  readonly slots: number;
  /** How many there will be in the end: the hall keeps its shape while the row grows. */
  readonly most?: number;
  /** The time track lies over the scene. */
  readonly timed: boolean;
}
/** Somebody or something: the middle, where it stands, and how high and wide it is. */
export interface Place {
  readonly x: number;
  readonly y: number;
  readonly size: number;
}
export interface MuseumLayout {
  readonly width: number;
  readonly height: number;
  /** The row begins here: on wide screens the trolley and the guard stand beside it. */
  readonly left: number;
  /** Where the wall is free from. */
  readonly top: number;
  /** The things or the people, from the left (for `odd` row by row). */
  readonly slots: readonly Place[];
  /** The plinth under each of them: from its place down to here. */
  readonly plinth: number;
  /** odd: these hang on the wall. */
  readonly shelved: readonly boolean[];
  /** How wide a plinth is, as a share of the thing on it; 0: there are none. */
  readonly broad: number;
  /** dig: the glass case with the cut through the ground. */
  readonly pit: Field | null;
  /** dig, rope: a finger may be anywhere in here. */
  readonly fields: readonly Field[];
  /** The floor in front of the plinths, and at the front edge. */
  readonly floor: number;
  readonly front: number;
  /** gap: the places between the things, and how big they are. */
  readonly gaps: readonly Place[];
  /** What has just been rolled in, or the person of the hall; and the guard. */
  readonly guest: Place;
  readonly guard: Place;
}
export interface Field {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
const DEFAULT = { width: 366, height: 420 };
/** What the time track takes off the top. */
export const trackInset = (height: number): number => (height < 300 ? 40 : 56);
/** The plinth has to be high enough for two lines of a sign. */
const PLINTH = 41;
const GAP = 46;
/** The trolley with its wheels, as a share of what is on it. */
export const WHEELS = 0.28;

export function museumLayout(
  boxWidth: number,
  boxHeight: number,
  needs: MuseumNeeds,
): MuseumLayout {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const { slots } = needs;
  const top = needs.timed ? trackInset(height) : 10;
  const front = height - 8;
  const free = front - top;
  const plinth = Math.max(PLINTH, Math.min(58, free * 0.1));
  const box: Box = { width, height, top, front, free, plinth };
  if (needs.kind === 'dig') return digLayout(box, needs);
  const below = underRow(box, needs);
  // A wide and low hall: the trolley stands on the left, and the row has all the height.
  const sizeAt = (make: typeof underRow) => make(box, { ...needs, slots: needs.most ?? slots }).slots[0]!.size; // prettier-ignore
  const row =
    width > height * 1.4 && sizeAt(besideRow) > sizeAt(underRow) * 1.1
      ? besideRow(box, needs)
      : below;
  return needs.kind === 'rope' ? withRope(row) : { ...row, broad: broadFor(row) };
}
/** Under small things the plinths are broader than the things: when they are from has to fit on them. */
const WORDS = 72;
function broadFor({ slots }: MuseumLayout): number {
  const [first, second] = slots;
  if (!first || !second || first.size >= WORDS) return 1;
  return Math.max(1, Math.min(WORDS, Math.abs(second.x - first.x) * 0.95) / first.size);
}

type Box = Pick<MuseumLayout, 'width' | 'height' | 'top' | 'front' | 'plinth'> & {
  readonly free: number;
};
type Kind = MuseumNeeds['kind'];
/** So much room there is for each. The ends of a row need a gap of their own, those of the rope a flag. */
const roomFor = (kind: Kind, room: number, count: number): number =>
  kind === 'rope' ? (room - 8) / (count + 0.96) : (room - (kind === 'gap' ? GAP + 6 : 14)) / count;
/** Nobody stands in front here but the guard. */
const isAlone = (kind: Kind) => kind === 'sort' || kind === 'parade';
/** Stands on its own feet and not on the trolley. */
const stands = (kind: Kind) => kind === 'odd' || kind === 'between';
/** In the other halls the things come in on the trolley. */
export const rolls = (kind: Kind): boolean => !isAlone(kind) && !stands(kind);
/** There is something small to see in what stands in front: it is as big as it can be. */
const isBusy = (kind: Kind) => kind === 'chest' || kind === 'between';
const standing = { broad: 1, pit: null, fields: [] } as const;
/** The flags of the rope hang so far over the things, as a share of their size. */
const FLAGS = 0.42;
function gapsOf({ kind, slots }: MuseumNeeds, cx: number, pitch: number, floor: number) {
  if (kind !== 'gap') return [];
  return Array.from({ length: slots + 1 }, (_, n) => ({
    x: cx + (n - slots / 2) * pitch,
    // Under the plinths, so that no year hides behind an arrow.
    y: floor + Math.min(GAP, pitch * 0.8) / 2,
    size: Math.min(GAP, pitch * 0.8),
  }));
}

/** What rolls in stands in front of the row, under it in the picture. */
function underRow(box: Box, needs: MuseumNeeds): MuseumLayout {
  const { width, height, top, front, free, plinth } = box;
  const { kind, slots } = needs;
  const cols =
    (kind === 'odd' || kind === 'between') && width < height * 1.35 ? Math.ceil(slots / 2) : slots;
  const rows = Math.ceil(slots / cols);
  const widest = roomFor(kind, width, cols);
  const between = kind === 'gap' ? GAP + 8 : height < 300 ? 6 : 16;
  /** So much of the height goes to the one in front: the trolley, the person, the guard. */
  const guest = isAlone(kind) ? 0.75 : isBusy(kind) ? 1.75 : 1.12;
  const shelf = (rows > 1 ? (rows - 1) * 0.28 : 0) + (kind === 'rope' ? FLAGS : 0);
  const byHeight = (free - plinth - between) / (rows + shelf + guest * (1 + WHEELS));
  const size = Math.max(24, Math.min(widest * 0.94, byHeight, 190));
  const pitch = Math.min(widest, size * (kind === 'rope' ? 1.25 : 1.55));

  // With little width there is height to spare: then what is in front may be bigger.
  const spare = free - plinth - between - size * (rows + shelf);
  const big = Math.min(spare / (1 + WHEELS), size * (isBusy(kind) ? 2.6 : 1.9), width * (isBusy(kind) ? 0.52 : 0.42), 210); // prettier-ignore
  const used = plinth + between + size * (rows + shelf) + big * (1 + WHEELS);
  const down = top + Math.max(0, free - used) * 0.6;
  // The flags hang over the top of the things.
  const base = down + size * (rows + shelf);
  const at = (n: number): Place => {
    const row = Math.floor(n / cols);
    const inRow = row === rows - 1 ? slots - cols * (rows - 1) : cols;
    return {
      x: width / 2 + ((n % cols) - (inRow - 1) / 2) * pitch,
      y: base - (rows - 1 - row) * size * 1.28,
      size,
    };
  };
  const all = Array.from({ length: slots }, (_, n) => at(n));
  const floor = base + plinth;
  const middle = isAlone(kind) ? width / 2 : width / 2 + big * 0.36;
  return {
    width,
    height,
    left: 0,
    top,
    slots: all,
    plinth,
    shelved: all.map((_, n) => n < cols * (rows - 1)),
    floor,
    front,
    ...standing,
    gaps: gapsOf(needs, width / 2, pitch, floor),
    guest: { x: middle, y: front - big * (stands(kind) ? 0.12 : WHEELS), size: big },
    guard: {
      x: isAlone(kind) ? width / 2 : middle - big * (isBusy(kind) ? 0.98 : 1.12),
      y: front,
      size: big * (isAlone(kind) ? 1.1 : isBusy(kind) ? 0.7 : 0.92),
    },
  };
}
/** What rolls in stands on the left of the row, and the guard behind it. */
function besideRow(box: Box, needs: MuseumNeeds): MuseumLayout {
  const { width, height, top, front, free, plinth } = box;
  const { kind, slots } = needs;
  const alone = isAlone(kind);
  const big = Math.min(free * 0.6, width * (alone ? 0.15 : isBusy(kind) ? 0.29 : 0.16), 220);
  /** A big chest or board leaves no room for the guard. */
  const left = big * (alone || isBusy(kind) ? 1.15 : 1.95);
  const floor = front - Math.max(kind === 'gap' ? GAP + 20 : 26, free * 0.17);
  const widest = roomFor(kind, width - left, slots);
  const over = kind === 'rope' ? 1 + FLAGS : 1;
  const size = Math.max(24, Math.min(widest * 0.94, (floor - plinth - top - 6) / over, 230));
  const pitch = Math.min(widest, size * (kind === 'rope' ? 1.25 : 1.4));
  const cx = (left + width) / 2;
  // Not all of the height is needed: then the row stands a little higher.
  const base = floor - plinth;
  return {
    width,
    height,
    left,
    top,
    slots: Array.from({ length: slots }, (_, n) => ({ x: cx + (n - (slots - 1) / 2) * pitch, y: base, size })), // prettier-ignore
    plinth,
    shelved: Array.from({ length: slots }, () => false),
    floor,
    front,
    ...standing,
    gaps: gapsOf(needs, cx, pitch, floor),
    guest: { x: left - big * (isBusy(kind) ? 0.56 : 0.6), y: front - big * (stands(kind) ? 0.12 : WHEELS), size: big }, // prettier-ignore
    guard: {
      x: alone ? big * 0.6 : big * 0.42,
      y: alone ? front : front - big * 0.1,
      size: isBusy(kind) ? 0 : big * (alone ? 1 : 0.8),
    },
  };
}

/** One long plinth, and over it the rope: every piece of it is a place. */
function withRope(row: MuseumLayout): MuseumLayout {
  const [first, second] = row.slots;
  const pitch = second!.x - first!.x;
  return {
    ...row,
    broad: pitch / first!.size,
    fields: row.slots.map(({ x, y, size }) => ({
      x: x - pitch / 2,
      y: y - size * (1 + FLAGS),
      w: pitch,
      h: size * (1 + FLAGS) + row.plinth,
    })),
  };
}
/** The posts of the rope: at both ends of every piece. Their flags are at `y`. */
export function postsOf({ fields }: Pick<MuseumLayout, 'fields'>): readonly Place[] {
  const [first] = fields;
  if (!first) return [];
  const size = first.w;
  return [...fields, { ...fields.at(-1)!, x: fields.at(-1)!.x + size }].map(({ x, y }) => ({ x, y, size })); // prettier-ignore
}

/**
 * A cut through the ground in a glass case, one layer over the other. What has been dug up stands in
 * front of it, or on its left where the hall is wide and low.
 */
function digLayout(box: Box, { slots }: MuseumNeeds): MuseumLayout {
  const { width, height, top, front, free } = box;
  const beside = width > height * 1.25;
  const big = beside ? Math.min(free * 0.55, width * 0.18, 220) : Math.min(width * 0.36, free * 0.27, 210); // prettier-ignore
  const left = beside ? big * 1.95 : 0;
  // Over the ground there is a strip of grass, and under the case the word for the deep end.
  const over = 26;
  const low = beside ? front - 30 : front - big * (1 + WHEELS) - 34;
  const high = Math.min((low - top - over) / slots, 118);
  const w = Math.min(width - left - 20, Math.max(high * 6.4, 330));
  const x = (left + width - w) / 2;
  const y = low - high * slots - Math.max(0, low - top - over - high * slots) * 0.3;
  const floor = y + high * slots;
  const size = high * 0.8;
  const fields = Array.from({ length: slots }, (_, n) => ({ x, y: y + n * high, w, h: high }));
  return {
    width,
    height,
    left,
    top,
    slots: fields.map((one) => ({ x: x + high * 0.62, y: one.y + high * 0.92, size })),
    plinth: 0,
    broad: 0,
    pit: { x, y, w, h: high * slots },
    fields,
    shelved: fields.map(() => false),
    floor,
    front,
    gaps: [],
    guest: { x: beside ? left - big * 0.6 : width / 2 + big * 0.36, y: front - big * WHEELS, size: big }, // prettier-ignore
    guard: beside
      ? { x: big * 0.42, y: front - big * 0.1, size: big * 0.8 }
      : { x: width / 2 - big * 0.76, y: front, size: big * 0.92 },
  };
}

/** Where the things stand that somebody has got, or that lie in this layer or on this piece. */
export function giftPlace(at: MuseumLayout, n: number, k: number, count: number): Place {
  const { x, y, size } = at.slots[n]!;
  // In the ground they lie beside what was there already.
  if (at.pit) return { x: x + size * (1.12 + k * 0.95), y, size: size * 0.94 };
  const small = size * (at.fields.length ? (count > 1 ? 0.6 : 0.88) : 0.42);
  return { x: x + (k - (count - 1) / 2) * small * 0.92, y: y + 2, size: small };
}

/** What a finger carries, and where it is. */
export interface Carry {
  readonly key: string;
  readonly x: number;
  readonly y: number;
}
/** Under the finger it hangs by its middle. A chest gets small, or it would hide all the children. */
export function carried<T extends Place>(place: T, { x, y }: Carry, chest: boolean): T {
  const size = place.size * (chest ? 0.55 : 1);
  return { ...place, x, y: y + size * 0.5, size };
}

// ---- What a finger means ---------------------------------------------------------------------------------

export type Target = { readonly on: 'gap' | 'slot'; readonly n: number } | { readonly on: 'guest' };
const nearest = (all: readonly Place[], x: number) =>
  all.reduce((best, one, n) => (Math.abs(one.x - x) < Math.abs(all[best]!.x - x) ? n : best), 0);

const inside = (one: Field, x: number, y: number, more: number) =>
  x > one.x - more && x < one.x + one.w + more && y > one.y - more && y < one.y + one.h + more;
export function targetAt(at: MuseumLayout, x: number, y: number): Target | null {
  const { slots, gaps, guest, plinth, floor, shelved } = at;
  if (Math.abs(x - guest.x) < guest.size * 0.6 && y > guest.y - guest.size && (at.left ? x < at.left : y > floor + (gaps.length ? GAP : 0))) return { on: 'guest' }; // prettier-ignore
  const field = at.fields.findIndex((one) => inside(one, x, y, 6));
  if (at.fields.length) return field < 0 ? null : { on: 'slot', n: field };
  const n = slots.findIndex(
    (one, k) =>
      Math.abs(x - one.x) < one.size * (gaps.length ? 0.34 : 0.56) &&
      y > one.y - one.size * 1.06 &&
      y < one.y + (shelved[k] ? one.size * 0.2 : plinth + (gaps.length ? -6 : 8)),
  );
  if (n >= 0) return { on: 'slot', n };
  if (!gaps.length || y < slots[0]!.y - slots[0]!.size * 1.2 || y > floor + GAP * 1.4) return null;
  const gap = nearest(gaps, x);
  return Math.abs(gaps[gap]!.x - x) < Math.max(40, gaps[gap]!.size) ? { on: 'gap', n: gap } : null;
}
/** Where a thing that was carried here belongs: more generous than a tap. */
export function dropAt(at: MuseumLayout, x: number, y: number): Target | null {
  const { slots, gaps, floor, plinth } = at;
  const reach = slots[0]!.size;
  if (y > floor + reach * 0.75 || x < at.left - 12) return null;
  if (gaps.length) return { on: 'gap', n: nearest(gaps, x) };
  if (at.pit) {
    const { pit } = at;
    const deep = Math.floor(((y - pit.y) / pit.h) * slots.length);
    return inside(pit, x, y, 24) ? { on: 'slot', n: Math.min(slots.length - 1, Math.max(0, deep)) } : null; // prettier-ignore
  }
  const n = nearest(slots, x);
  return Math.abs(slots[n]!.x - x) < reach * 0.8 && y < floor + plinth ? { on: 'slot', n } : null;
}
