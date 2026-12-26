import type { FairFrame, TallyView, WaysView, WheelView } from './fair-frame';
import { worstLuck } from './fair-twists';
import {
  allCombos,
  barsOf,
  countFields,
  tallyOf,
  type Combo,
  type Draw,
  type Kit,
  type Task,
} from './fair-tasks';
import { EMPTY_BAG, type Bag, type Kind } from './fair-things';

/** What the child has made so far this turn; the film and the game both play with this. */
export interface Work {
  /** The bag being filled. */
  readonly bag: Bag;
  /** The wheel being painted. */
  readonly fields: readonly Kind[];
  /** Things put on the shelf, in the order they were found. */
  readonly found: readonly Combo[];
  readonly hand: readonly (number | null)[] | null;
  readonly twin: number | null;
  /** The help after a second slip: balls lie colour by colour, the shelf choice by choice. */
  readonly sorted: boolean;
  readonly solved: boolean;
  readonly draws: readonly Draw[];
  /** How many of the draws have been seen. */
  readonly shown: number;
}
export const NO_WORK: Work = {
  bag: EMPTY_BAG,
  fields: [],
  found: [],
  hand: null,
  twin: null,
  sorted: false,
  solved: false,
  draws: [],
  shown: 0,
};

export const emptyHand = ({ places }: Kit): readonly null[] =>
  Array.from({ length: places }, () => null);

/** What a turn starts with: the balls that lie in the bag, the wheel as it was, empty hands. */
export function workFor(task: Task): Work {
  return {
    ...NO_WORK,
    bag: task.kind === 'fill' ? task.start : EMPTY_BAG,
    fields: task.kind === 'wheel' ? task.start : [],
    hand: task.kind === 'ways' ? emptyHand(task) : null,
  };
}

/** The bag or wheel the draws come from, as counts. */
export const builtOf = (task: Task, work: Pick<Work, 'bag' | 'fields'>): Bag =>
  task.kind === 'wheel' ? countFields(work.fields) : work.bag;

/** An open shelf has this many places whatever is asked, so it never gives the number away. */
const OPEN_PLACES = 9;

/** Everything on the shelf: what was there, then what the child found. */
export const shelfOf = (task: Extract<Task, { kind: 'ways' }>, work: Work): readonly Combo[] => {
  const all = [...task.given, ...work.found];
  // Choice by choice, so a gap in the order shows.
  return work.sorted
    ? all.sort((a, b) => a.reduce((diff, choice, n) => diff || choice - b[n], 0))
    : all;
};

export function waysOf(task: Task, work: Work): WaysView | null {
  if (task.kind === 'count')
    return {
      kit: task,
      shelf: work.solved ? allCombos(task) : [],
      marked: false,
      hand: null,
      menu: !work.solved,
      twin: null,
    };
  if (task.kind !== 'ways') return null;
  const shelf = shelfOf(task, work);
  const places = task.open && !work.solved ? OPEN_PLACES : allCombos(task).length;
  return {
    kit: task,
    shelf: [...shelf, ...Array.from({ length: Math.max(0, places - shelf.length) }, () => null)],
    marked: !task.open,
    hand: work.hand,
    menu: false,
    twin: work.twin,
  };
}

export function tallyFor(task: Task, work: Work): TallyView | null {
  if (!work.solved || !work.draws.length) return null;
  const bars = barsOf(task, builtOf(task, work));
  const seen = work.draws.slice(0, work.shown);
  const heights = tallyOf(bars.length, seen);
  const last = seen[seen.length - 1];
  return {
    bars: bars.map(({ kind, number, mark }, n) => ({ kind, number, mark, count: heights[n] })),
    total: seen.length,
    kinds: last?.kinds ?? [],
    field: last?.field ?? -1,
    dice: last?.dice ?? [],
    grew: last?.bars ?? [],
  };
}

/** The dice lie like this until they are rolled; it says nothing about the question. */
const REST_DICE = [1, 4] as const;

/** What stands on the counter: turns of different kinds use the same things. */
export function stallKind(task: Task): FairFrame['kind'] {
  switch (task.kind) {
    case 'pair':
    case 'sure':
      return 'word';
    case 'which':
      return 'bags';
    case 'spin':
      return 'wheel';
    case 'faces':
      return 'dice';
    case 'fill':
      return task.order.is === 'like' ? 'bags' : 'fill';
    default:
      return task.kind;
  }
}

function bagsOf(task: Task, work: Work): readonly Bag[] {
  switch (task.kind) {
    case 'word':
    case 'more':
    case 'pair':
      return [task.bag];
    case 'sure': {
      // What has been taken out stays out.
      const left = { ...task.bag };
      if (work.solved) for (const kind of worstLuck(task).slice(0, work.shown)) left[kind]--;
      return [left];
    }
    case 'bags':
    case 'which':
      return task.bags;
    case 'fill':
      return task.order.is === 'like' ? [task.order.model, work.bag] : [work.bag];
    default:
      return [];
  }
}

function wheelOf(task: Task, work: Work): WheelView | null {
  if (task.kind === 'wheel') return { fields: work.fields, fixed: task.fixed };
  if (task.kind !== 'spin') return null;
  const { fields, widths } = task;
  return { fields, widths, fixed: fields.map(() => false) };
}

/** The part of the frame a turn decides. */
export function stallView(
  task: Task,
  work: Work,
): Pick<FairFrame, 'kind' | 'bags' | 'sorted' | 'wheel' | 'dice' | 'ways' | 'tally' | 'solved'> {
  const tally = tallyFor(task, work);
  return {
    kind: stallKind(task),
    bags: bagsOf(task, work),
    sorted: work.sorted,
    wheel: wheelOf(task, work),
    dice:
      task.kind !== 'dice' && task.kind !== 'faces'
        ? null
        : tally?.dice.length
          ? tally.dice
          : REST_DICE.slice(0, task.kind === 'dice' ? task.dice : 1),
    ways: waysOf(task, work),
    tally,
    solved: work.solved,
  };
}

/** Everything that is the same while no round is played: the film, the try-out stall. */
export const QUIET = {
  turn: 0,
  guests: [],
  places: 9,
  lit: [],
  finale: false,
  timed: false,
  timer: null,
  gone: false,
  mood: 'wait',
  misses: 0,
} as const satisfies Partial<FairFrame>;
