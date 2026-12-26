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
  /** The floor in front of the plinths, and at the front edge. */
  readonly floor: number;
  readonly front: number;
  /** gap: the places between the things, and how big they are. */
  readonly gaps: readonly Place[];
  /** What has just been rolled in, or the person of the hall; and the guard. */
  readonly guest: Place;
  readonly guard: Place;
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
  const below = underRow(box, needs);
  // A wide and low hall: the trolley stands on the left, and the row has all the height.
  const sizeAt = (make: typeof underRow) => make(box, { ...needs, slots: needs.most ?? slots }).slots[0]!.size; // prettier-ignore
  return width > height * 1.4 && sizeAt(besideRow) > sizeAt(underRow) * 1.1
    ? besideRow(box, needs)
    : below;
}

type Box = Pick<MuseumLayout, 'width' | 'height' | 'top' | 'front' | 'plinth'> & {
  readonly free: number;
};
/** The ends of the row need a gap of their own. */
const sideOf = (kind: MuseumNeeds['kind']) => (kind === 'gap' ? GAP + 6 : 14);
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
  const cols = kind === 'odd' && width < height * 1.35 ? Math.ceil(slots / 2) : slots;
  const rows = Math.ceil(slots / cols);
  const widest = (width - sideOf(kind)) / cols;
  const between = kind === 'gap' ? GAP + 8 : height < 300 ? 6 : 16;
  /** So much of the height goes to the one in front: the trolley, the person, the guard. */
  const guest = kind === 'sort' ? 0.75 : 1.12;
  const shelf = rows > 1 ? (rows - 1) * 0.28 : 0;
  const byHeight = (free - plinth - between) / (rows + shelf + guest * (1 + WHEELS));
  const size = Math.max(24, Math.min(widest * 0.94, byHeight, 190));
  const pitch = Math.min(widest, size * 1.55);

  // With little width there is height to spare: then what is in front may be bigger.
  const spare = free - plinth - between - size * (rows + shelf);
  const big = Math.min(spare / (1 + WHEELS), size * 1.9, width * 0.42, 210);
  const used = plinth + between + size * (rows + shelf) + big * (1 + WHEELS);
  const down = top + Math.max(0, free - used) * 0.6;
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
  const middle = kind === 'sort' ? width / 2 : width / 2 + big * 0.36;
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
    gaps: gapsOf(needs, width / 2, pitch, floor),
    guest: { x: middle, y: front - big * (kind === 'odd' ? 0.12 : WHEELS), size: big },
    guard: {
      x: kind === 'sort' ? width / 2 : middle - big * 1.12,
      y: front,
      size: big * (kind === 'sort' ? 1.1 : 0.92),
    },
  };
}
/** What rolls in stands on the left of the row, and the guard behind it. */
function besideRow(box: Box, needs: MuseumNeeds): MuseumLayout {
  const { width, height, top, front, free, plinth } = box;
  const { kind, slots } = needs;
  const big = Math.min(free * 0.6, width * (kind === 'sort' ? 0.15 : 0.16), 220);
  const left = big * (kind === 'sort' ? 1.15 : 1.95);
  const floor = front - Math.max(kind === 'gap' ? GAP + 20 : 26, free * 0.17);
  const widest = (width - left - sideOf(kind)) / slots;
  const size = Math.max(24, Math.min(widest * 0.94, floor - plinth - top - 6, 230));
  const pitch = Math.min(widest, size * 1.4);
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
    gaps: gapsOf(needs, cx, pitch, floor),
    guest: { x: left - big * 0.6, y: front - big * (kind === 'odd' ? 0.12 : WHEELS), size: big },
    guard: {
      x: kind === 'sort' ? big * 0.6 : big * 0.42,
      y: kind === 'sort' ? front : front - big * 0.1,
      size: big * (kind === 'sort' ? 1 : 0.8),
    },
  };
}

// ---- What a finger means ---------------------------------------------------------------------------------

export type Target = { readonly on: 'gap' | 'slot'; readonly n: number } | { readonly on: 'guest' };
const nearest = (all: readonly Place[], x: number) =>
  all.reduce((best, one, n) => (Math.abs(one.x - x) < Math.abs(all[best]!.x - x) ? n : best), 0);

export function targetAt(at: MuseumLayout, x: number, y: number): Target | null {
  const { slots, gaps, guest, plinth, floor, shelved } = at;
  if (Math.abs(x - guest.x) < guest.size * 0.6 && y > guest.y - guest.size && (at.left ? x < at.left : y > floor + (gaps.length ? GAP : 0))) return { on: 'guest' }; // prettier-ignore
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
  const n = nearest(slots, x);
  return Math.abs(slots[n]!.x - x) < reach * 0.8 && y < floor + plinth ? { on: 'slot', n } : null;
}
