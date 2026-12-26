import { aboardIn, OPEN_DECK, type FerryFrame, type Harbour } from './ferry-frame';
import {
  answerTo,
  latecomers,
  roomFor,
  sailed,
  type Ask,
  type Ferry,
  type Task,
} from './ferry-tasks';

/** What the child has done in this turn so far. */
export interface Work {
  /** Seats of the ferries sent one by one, where the child sends them. */
  readonly sent: readonly number[];
  /** The questions answered already, with the number given. */
  readonly answered: Readonly<Partial<Record<Ask, number>>>;
  readonly solved: boolean;
}
export const NO_WORK: Work = { sent: [], answered: {}, solved: false };

export function harbourOf(task: Task): Harbour {
  const room = roomFor(task);
  switch (task.kind) {
    case 'board':
      return { ashore: task.n, berths: [task.seats], room, decks: [task.seats], busy: true };
    case 'fleet':
      return {
        ashore: task.n,
        berths: task.boats,
        room,
        decks: task.boats,
        busy: true,
        ...(task.docks ? { docks: true } : {}),
      };
    case 'trips':
    case 'fill':
    case 'home': {
      const cargo = task.kind === 'trips' ? task.cargo : undefined;
      return {
        ashore: task.n,
        berths: [task.seats],
        room,
        decks: [task.seats],
        busy: false,
        ...(cargo ? { cargo } : {}),
      };
    }
    case 'pick':
    case 'moon':
      return {
        ashore: task.n,
        berths: task.boats,
        room,
        decks: [answerTo(task, 'ferry')],
        busy: false,
        ...(task.kind === 'moon' ? { nights: task.trips } : {}),
      };
    case 'share':
      return { ashore: task.n, berths: [], room, decks: [OPEN_DECK], busy: false };
    case 'crowd':
      return { ashore: task.rest, berths: [], room, decks: [task.seats], busy: false };
  }
}

const empty = (ferries: readonly Ferry[]): Ferry[] =>
  ferries.map(({ seats }) => ({ seats, aboard: 0 }));

/** The ferries on the water, and whether empty ones lie at the quay. */
function waters(
  task: Task,
  { sent, answered, solved }: Work,
): Pick<FerryFrame, 'convoy' | 'moored'> {
  switch (task.kind) {
    case 'board':
    case 'fleet':
      return { convoy: sent.map((seats) => ({ seats, aboard: seats })), moored: !solved };
    case 'trips':
      // Once the child knows how many can sail full, they line up and wait for the word.
      if (solved) return { convoy: sailed(task), moored: false };
      return answered.full === undefined
        ? { convoy: [], moored: true }
        : { convoy: empty(sailed(task)), moored: false };
    case 'fill':
    case 'home':
    case 'moon':
    case 'pick':
      return { convoy: solved ? sailed(task) : [], moored: !solved };
    case 'share': {
      if (solved) return { convoy: sailed(task), moored: false };
      // Until the child has worked the seats out, the decks are open.
      const seats = answered.each ?? 0;
      const ferries = sailed(task).map(() => ({ seats, aboard: 0 }));
      return { convoy: ferries, moored: false };
    }
    case 'crowd':
      return { convoy: sailed(task), moored: false };
  }
}

/** Whether the lamps are lit: at night nobody stays on the ice. */
const isNight = (task: Task): boolean =>
  task.kind === 'home' ||
  task.kind === 'moon' ||
  (task.kind === 'share' && !!task.night) ||
  (task.kind === 'crowd' && !!task.empty);

export type View = Pick<
  FerryFrame,
  'n' | 'late' | 'convoy' | 'moored' | 'dealt' | 'harbour' | 'night'
>;
export function harbourView(task: Task, work: Work): View {
  const late = work.solved ? latecomers(task) : 0;
  return {
    n: task.n + late,
    late,
    ...waters(task, work),
    dealt: task.kind === 'share',
    harbour: harbourOf(task),
    night: isNight(task),
  };
}

/** What stands on the sign: who still waits, or how many there are in all. */
export function signText(
  task: Task,
  frame: Pick<FerryFrame, 'n' | 'convoy'>,
  solved: boolean,
): string {
  const ashore = frame.n - aboardIn(frame);
  if (task.kind === 'crowd') return solved ? `${frame.n}` : '?';
  return `${solved || task.kind === 'board' || task.kind === 'fleet' ? ashore : frame.n}`;
}
