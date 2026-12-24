import type { Seating } from './express-clues';
import type { SeatRiddle } from './express-riddles';
import type { Animal, Thing } from './express-things';

/**
 * What the child moves about: passengers and their luggage, or, when everybody sits already, the
 * tags with a height or a weight. A tag is known by its rank among the values, smallest first.
 */
export type Tag = `tag${number}`;
export type Item = Thing | Tag;
export const isTag = (item: Item): item is Tag => item.startsWith('tag');
export const tagRank = (tag: Tag): number => Number(tag.slice(3));

/** Who has which carriage, and which carriages the child has ruled out for whom. */
export interface Board {
  /** Carriages count from 0, right behind the engine. */
  readonly seats: Readonly<Partial<Record<Item, number>>>;
  /** "Not here", as `item:carriage`. */
  readonly notes: ReadonlySet<string>;
}
export const emptyBoard: Board = { seats: {}, notes: new Set() };

export const noteKey = (item: Item, car: number): string => `${item}:${car}`;

/** What can be moved in this riddle; of each group one fits into a carriage. */
export function itemGroups({ setting, waiting }: SeatRiddle): readonly (readonly Item[])[] {
  if (setting.values) {
    // The tags lie on the platform in the order the animals would have waited in.
    const animals = setting.groups[0]!;
    return [waiting.map((thing) => `tag${animals.indexOf(thing)}` as const)];
  }
  return setting.groups.map((group) => waiting.filter((thing) => group.includes(thing)));
}

/** Who sits in a carriage, out of this group. */
export const inCar = (board: Board, group: readonly Item[], car: number): Item | null =>
  group.find((item) => board.seats[item] === car) ?? null;

/**
 * Seats somebody. Whoever sat there takes the seat that is left behind, or goes back to the
 * platform; the child's own "not here" goes away where it no longer fits.
 */
export function seat(board: Board, group: readonly Item[], item: Item, car: number): Board {
  const from = board.seats[item];
  if (from === car) return board;
  const other = inCar(board, group, car);
  const seats: Partial<Record<Item, number>> = { ...board.seats, [item]: car };
  if (other !== null) {
    if (from === undefined) delete seats[other];
    else seats[other] = from;
  }
  return { ...board, seats };
}

export function takeOut(board: Board, item: Item): Board {
  if (board.seats[item] === undefined) return board;
  const seats = { ...board.seats };
  delete seats[item];
  return { ...board, seats };
}

/** Everybody out. A second time, with nobody left inside, the notes go too. */
export function clearBoard(board: Board): Board {
  return Object.keys(board.seats).length ? { ...board, seats: {} } : emptyBoard;
}

export function toggleNote(board: Board, item: Item, car: number): Board {
  const notes = new Set(board.notes);
  const key = noteKey(item, car);
  if (!notes.delete(key)) notes.add(key);
  return { ...board, notes };
}

/** Everything that can be moved has a carriage. */
export const isSeated = (board: Board, groups: readonly (readonly Item[])[]): boolean =>
  groups.flat().every((item) => board.seats[item] !== undefined);

/**
 * The board as the clues see it. With heights and weights a place is a rank: whoever sits in the
 * carriage with the smallest number has place 0.
 */
export function seatingOf({ setting, cars }: SeatRiddle, { seats }: Board): Seating {
  if (!setting.values) return seats as Seating;
  const seating: Partial<Record<Animal, number>> = {};
  for (const [item, car] of Object.entries(seats) as [Item, number][])
    if (isTag(item)) seating[cars[car]!] = tagRank(item);
  return seating;
}

/** The board that belongs to a seating: how the train of the last-clue level stands ready. */
export function boardOf({ setting, cars }: SeatRiddle, seating: Seating): Board {
  const entries = Object.entries(seating) as [Thing, number][];
  return {
    notes: new Set(),
    seats: Object.fromEntries(
      setting.values
        ? entries.map(([who, rank]) => [`tag${rank}`, cars.indexOf(who as Animal)])
        : entries,
    ),
  };
}
