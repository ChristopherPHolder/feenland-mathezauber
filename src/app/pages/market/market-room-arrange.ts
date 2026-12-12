import { GOOD_IDS, GoodId } from './market-levels';
import { ROOM_SPOT_IDS, RoomSpotId } from './market-room-layout';

/**
 * The hero's room as plain data: which of their treats stand on which spot. Every bought copy of a
 * treat is its own item ("apple-2" is her second apple), so she can put two apples on the sill.
 * All functions are pure; the store keeps the result and saves it.
 */

/** One bought copy of a treat: `${good}-${n}`, counting from 1. */
export type ItemKey = `${GoodId}-${number}`;

/** At most this many copies of one treat come into the room, so the toy box stays small. */
export const MAX_COPIES = 3;

export interface RoomSave {
  /** How many of each treat the hero bought, as far as the room counts them. */
  readonly counts: Readonly<Partial<Record<GoodId, number>>>;
  /** What stands on each spot. */
  readonly placed: Readonly<Record<RoomSpotId, ItemKey>>;
  /** Items the child has put into the room at least once; the others still sparkle as new. */
  readonly seen: readonly ItemKey[];
}

export const EMPTY_ROOM: RoomSave = { counts: {}, placed: {}, seen: [] };

const ITEM = /^([a-z]+)-([1-9]\d*)$/;

export function itemKey(good: GoodId, copy: number): ItemKey {
  return `${good}-${copy}`;
}

export function isItemKey(value: unknown): value is ItemKey {
  if (typeof value !== 'string') return false;
  const match = ITEM.exec(value);
  return !!match && (GOOD_IDS as readonly string[]).includes(match[1]) && +match[2] <= MAX_COPIES;
}

export function itemGood(key: ItemKey): GoodId {
  return key.slice(0, key.lastIndexOf('-')) as GoodId;
}

/** How many copies of `good` the hero owns: one for every treat on their shelf, more if counted. */
export function copiesOf(good: GoodId, shelf: readonly GoodId[], counts: RoomSave['counts']) {
  if (!shelf.includes(good)) return 0;
  return Math.min(MAX_COPIES, Math.max(1, counts[good] ?? 1));
}

/** Every item the hero owns, in the order they first bought each treat. */
export function ownedItems(shelf: readonly GoodId[], counts: RoomSave['counts']): ItemKey[] {
  return shelf.flatMap((good) =>
    Array.from({ length: copiesOf(good, shelf, counts) }, (_, index) => itemKey(good, index + 1)),
  );
}

/**
 * Counts newly bought treats in. Call it before the market adds them to the shelf, so a treat
 * already on the shelf from before the room counted copies still counts as one.
 * Returns the new counts and how many items came into the toy box.
 */
export function countBought(
  counts: RoomSave['counts'],
  shelf: readonly GoodId[],
  bought: readonly GoodId[],
): { counts: RoomSave['counts']; added: number } {
  const next: Partial<Record<GoodId, number>> = { ...counts };
  let added = 0;
  for (const good of bought) {
    const before = next[good] ?? (shelf.includes(good) ? 1 : 0);
    const after = Math.min(MAX_COPIES, before + 1);
    added += after - before;
    next[good] = after;
  }
  return { counts: next, added };
}

/** The spot an item stands on, if any. */
export function spotOf(placed: RoomSave['placed'], item: ItemKey): RoomSpotId | undefined {
  return Object.keys(placed).find((spot) => placed[spot] === item);
}

/**
 * Puts `item` on `spot`, from the toy box or from another spot. A treat already standing there
 * swaps places with it: it goes where `item` came from, or back into the toy box.
 */
export function placeItem(
  placed: RoomSave['placed'],
  item: ItemKey,
  spot: RoomSpotId,
): RoomSave['placed'] {
  if (!ROOM_SPOT_IDS.includes(spot)) return placed;
  const from = spotOf(placed, item);
  if (from === spot) return placed;
  const next: Record<RoomSpotId, ItemKey> = { ...placed };
  const occupant = next[spot];
  if (from) delete next[from];
  if (occupant && from) next[from] = occupant;
  next[spot] = item;
  return next;
}

/** Takes `item` off its spot and back into the toy box. */
export function putBack(placed: RoomSave['placed'], item: ItemKey): RoomSave['placed'] {
  const from = spotOf(placed, item);
  if (!from) return placed;
  const next: Record<RoomSpotId, ItemKey> = { ...placed };
  delete next[from];
  return next;
}

/** One row of the toy box: a treat and its copies not yet in the room. */
export interface ToyRow {
  readonly good: GoodId;
  readonly items: readonly ItemKey[];
}

/** The items still in the toy box, grouped by treat in the order the hero bought them. */
export function toyBox(owned: readonly ItemKey[], placed: RoomSave['placed']): ToyRow[] {
  const inRoom = new Set(Object.values(placed));
  const rows: ToyRow[] = [];
  for (const item of owned) {
    if (inRoom.has(item)) continue;
    const good = itemGood(item);
    const row = rows.find((entry) => entry.good === good);
    if (row) (row.items as ItemKey[]).push(item);
    else rows.push({ good, items: [item] });
  }
  return rows;
}

/** Drops spots holding items the hero does not own (an edited or older save). */
export function keepOwned(
  placed: RoomSave['placed'],
  owned: readonly ItemKey[],
): RoomSave['placed'] {
  const entries = Object.entries(placed).filter(([, item]) => owned.includes(item));
  return entries.length === Object.keys(placed).length ? placed : Object.fromEntries(entries);
}

/** Reads a saved room, dropping anything that does not fit today's spots and treats. */
export function parseRoomSave(value: unknown): RoomSave {
  if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1)
    return EMPTY_ROOM;
  const raw = value as { counts?: unknown; placed?: unknown; seen?: unknown };
  const record = (input: unknown) =>
    input && typeof input === 'object' && !Array.isArray(input)
      ? Object.entries(input as Record<string, unknown>)
      : [];
  const counts = Object.fromEntries(
    record(raw.counts).filter(
      ([good, count]) =>
        (GOOD_IDS as readonly string[]).includes(good) &&
        typeof count === 'number' &&
        Number.isInteger(count) &&
        count >= 1 &&
        count <= MAX_COPIES,
    ),
  ) as RoomSave['counts'];
  const placed: Record<RoomSpotId, ItemKey> = {};
  for (const [spot, item] of record(raw.placed)) {
    if (!ROOM_SPOT_IDS.includes(spot) || !isItemKey(item)) continue;
    if (!Object.values(placed).includes(item)) placed[spot] = item;
  }
  const seen = Array.isArray(raw.seen) ? [...new Set(raw.seen.filter(isItemKey))] : [];
  return { counts, placed, seen };
}
