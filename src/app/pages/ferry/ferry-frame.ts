import type { Ferry } from './ferry-tasks';
import type { PassengerId } from './ferry-passengers';

/**
 * Everything a scene needs to draw one moment of the harbour. The 3D world and the flat scene draw
 * the same frame and decide nothing.
 */
export interface FerryFrame {
  /** A new number brings a new crowd to the quay. */
  readonly turn: number;
  /** All penguins of this turn, on the quay and on the ferries. */
  readonly n: number;
  /** So many of them came only just now, to fill the last ferry. */
  readonly late: number;
  /** The ferries out on the water, in the order they left. */
  readonly convoy: readonly Ferry[];
  /** The penguins are dealt out, one to each ferry in turn, and do not fill one after the other. */
  readonly dealt: boolean;
  readonly harbour: Harbour;
  /** The empty ferries lie at the quay. */
  readonly moored: boolean;
  /** The ferry at the quay that was tapped last. */
  readonly called: number | null;
  /** Only a few seconds: it goes back to `wait` by itself. */
  readonly mood: 'wait' | 'oops' | 'happy';
  /** Counts up with every slip. */
  readonly misses: number;
  /** The night ferry: lamps are lit. */
  readonly night: boolean;
  /** Somebody special is among the crowd, always the first to go aboard. */
  readonly passenger: PassengerId | null;
  /** How much time the tide leaves, 1 to 0; null without it. */
  readonly tide: number | null;
}

/** What stays the same through a whole turn: the layout is made for this and never jumps. */
export interface Harbour {
  /** The most penguins that stand on the quay at once. */
  readonly ashore: number;
  /** Seats of the ferries at the quay, from none to three. */
  readonly berths: readonly number[];
  /** How many ferries can be on the water at once, and which sizes they have. */
  readonly room: number;
  readonly decks: readonly number[];
  /** Ferries lie at the quay while others are out: the water is shared. */
  readonly busy: boolean;
  /** Fish crates stand on so many seats of every ferry, always the last ones. */
  readonly cargo?: number;
  /** Every lane is a landing place that has to get a ferry. */
  readonly docks?: boolean;
  /** The night ferry sails only so many times. */
  readonly nights?: number;
}

/** A ferry whose seats nobody has counted yet: an open deck, as long as one for ten. */
export const OPEN_DECK = 10;
/** Every size of ferry has its own paint, so a child knows it again. */
const HULLS: Readonly<Record<number, { readonly hull: string; readonly trim: string }>> = {
  0: { hull: '#7a6bd8', trim: '#ffffff' },
  2: { hull: '#f2a93b', trim: '#ffffff' },
  3: { hull: '#3fae8a', trim: '#ffffff' },
  4: { hull: '#4f8fe6', trim: '#ffffff' },
  5: { hull: '#e2574c', trim: '#ffffff' },
  6: { hull: '#c25fb0', trim: '#ffffff' },
  7: { hull: '#2f9fb5', trim: '#ffe08a' },
  8: { hull: '#6aa83a', trim: '#ffffff' },
  9: { hull: '#d0592a', trim: '#ffe08a' },
  10: { hull: '#35509c', trim: '#ffe08a' },
};
export const hullOf = (seats: number): { readonly hull: string; readonly trim: string } =>
  HULLS[seats] ?? HULLS[0]!;
export const seatsOf = ({ seats }: Ferry): number => seats || OPEN_DECK;
export const aboardIn = (frame: Pick<FerryFrame, 'convoy'>): number =>
  frame.convoy.reduce((sum, { aboard }) => sum + aboard, 0);

/** Where a penguin is: on the quay in the place with this number, or on a ferry in this seat. */
export type Spot =
  | { readonly place: number }
  | { readonly ferry: number; readonly seat: number; readonly of: number };

/** The first penguins go aboard, ferry by ferry; the others move up and stay in fives and tens. */
export function whereIs({ convoy, dealt }: Pick<FerryFrame, 'convoy' | 'dealt'>, i: number): Spot {
  const all = aboardIn({ convoy });
  if (i >= all) return { place: i - all };
  if (dealt) {
    const ferry = i % convoy.length;
    return { ferry, seat: Math.floor(i / convoy.length), of: convoy[ferry]!.aboard };
  }
  let seat = i;
  let ferry = 0;
  while (seat >= convoy[ferry]!.aboard) seat -= convoy[ferry++]!.aboard;
  return { ferry, seat, of: convoy[ferry]!.aboard };
}

/** After a slip the round waits this long, in seconds. */
export const MISS_SECONDS = 0.9;
/** One hop, from the ice onto a deck. */
export const HOP = 0.5;
/** Between two penguins that board the same ferry. */
export const NEXT_HOP = 0.045;
/** Between two ferries that fill up one after the other: many ferries hurry more. */
export const ferryStep = (ferries: number): number =>
  Math.min(0.8, Math.max(0.32, 3.2 / Math.max(1, ferries)));
/** When the first penguin of the crowd hops, after the ferries were told to go. */
export const FIRST_HOP = 0.35;

/** How long a ferry takes from the quay to its lane, or into its lane from outside. */
export const SAIL = 0.9;
/** When the ferry in lane `n` has got there: until then its number would lie on empty water. */
export const arrives = (seats: number, n: number, boardsFirst: boolean): number =>
  boardsFirst ? FIRST_HOP + seats * NEXT_HOP + HOP + SAIL : SAIL + n * 0.06;

/** When penguin `i` starts to hop, counted from the change that sends it aboard. */
export function hopAt(frame: Pick<FerryFrame, 'convoy' | 'dealt'>, i: number, from = 0): number {
  const spot = whereIs(frame, i);
  if ('place' in spot) return 0;
  const { ferry, seat } = spot;
  const ferries = frame.convoy.length - from;
  if (frame.dealt) return FIRST_HOP + seat * 0.32 + ferry * 0.05;
  return FIRST_HOP + Math.max(0, ferry - from) * ferryStep(ferries) + seat * NEXT_HOP;
}
/** How long it takes until everybody of this frame sits. */
export function boardSeconds(frame: Pick<FerryFrame, 'convoy' | 'dealt'>, from = 0): number {
  const all = aboardIn(frame);
  let last = 0;
  for (let i = 0; i < all; i++) last = Math.max(last, hopAt(frame, i, from));
  return last + HOP;
}
