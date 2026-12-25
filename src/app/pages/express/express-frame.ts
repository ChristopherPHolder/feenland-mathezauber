import { type Board, type Item, itemGroups } from './express-board';
import type { Side } from './express-layout';
import type { SeatRiddle } from './express-riddles';
import type { Square } from './express-squares';
import { type Animal, isAnimal, isLuggage, type Luggage, type You } from './express-things';

/** Somebody or something on this stop: in a carriage, or on the platform. */
export interface Placed<T> {
  readonly thing: T;
  /** The carriage from 0, or null on the platform. */
  readonly car: number | null;
  /** Its own spot on the platform, which nobody else takes. */
  readonly wait: number;
}

/** What the scene shows: the game decides, the scene only draws. */
export interface ExpressFrame {
  /** A number of its own for every riddle; a new one brings the train to the next station. */
  readonly riddle: number;
  /** Counts the stops of this journey from 0: another landscape for each. */
  readonly stop: number;
  readonly mode: 'seat' | 'square';
  readonly side: Side;
  /** Carriages. */
  readonly size: number;
  readonly riders: readonly Placed<Animal | You>[];
  readonly bags: readonly Placed<Luggage>[];
  /** Spots on the platform. */
  readonly spots: number;
  /** Whom the child has picked up, and who says their clue once more. */
  readonly picked: string | null;
  readonly speaking: string | null;
  /** The crates' and signs' numbers, for the flat scene; the page writes them over the wagon. */
  readonly numbers: Square | null;
  /** The train is under way: the riddle is solved. */
  readonly riding: boolean;
  /** Share of the time until departure, or null without a clock. */
  readonly clock: number | null;
  readonly late: boolean;
  /** The journey runs against the clock: the picture leaves room for the time track. */
  readonly timed: boolean;
  /** Full steam: three in a row. */
  readonly steam: boolean;
  /** The big riddle at the last stop. */
  readonly big: boolean;
  readonly finished: boolean;
  /** Counters that only grow: each step plays its effect once. */
  readonly cheers: number;
  readonly slips: number;
}

/** Everybody on this stop, where the board has them. */
export function placesOf(
  riddle: SeatRiddle,
  board: Board,
): Pick<ExpressFrame, 'riders' | 'bags' | 'spots' | 'size'> {
  const items = itemGroups(riddle).flat();
  const at = (item: Item) => board.seats[item] ?? null;
  return {
    size: riddle.setting.size,
    spots: items.length,
    // With heights and weights everybody sits already, and only the tags move.
    riders: riddle.cars.length
      ? riddle.cars.map((thing, car) => ({ thing, car, wait: car }))
      : items.flatMap((thing, wait) =>
          isAnimal(thing) || thing === 'you' ? [{ thing, car: at(thing), wait }] : [],
        ),
    bags: items.flatMap((thing, wait) =>
      isLuggage(thing) ? [{ thing, car: at(thing), wait }] : [],
    ),
  };
}
