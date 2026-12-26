import type { BeadId } from './weaver-beads';
import {
  type Answer,
  answersOf,
  beadAt,
  borderBead,
  clothRow,
  meetingPlace,
  RIBBON,
  starRibbon,
  type Task,
  type TaskKind,
  tilesAt,
} from './weaver-tasks';

/** One peg of the ribbon: a bead, a number bead, or nothing yet. */
export interface SlotView {
  /** The same peg keeps its key while its turn lasts, so its bead can move. */
  readonly key: string;
  /** Its place on the ribbon, from 1. */
  readonly place: number;
  readonly bead: BeadId | null;
  readonly number: number | null;
  /** `next` is the peg the child fills now. */
  readonly peg: 'full' | 'open' | 'next';
}

/** One step of a staircase of tiles. */
export interface StairView {
  readonly key: string;
  readonly step: number;
  /** Its tiles; null while the child still has to say how many. */
  readonly tiles: number | null;
  /** The step the child is building or thinking about. */
  readonly mine: boolean;
  /** How many of its topmost tiles are lit as new (the help after a second slip). */
  readonly fresh: number;
}

/**
 * What the loom draws: plain state from the game, never decisions. The 3D world and the flat
 * fallback both read it; `weaver-layout` says where everything goes.
 */
export interface WeaverFrame {
  readonly turn: number;
  readonly kind: TaskKind;
  readonly slots: readonly SlotView[];
  /** The ribbon rolls on unseen after this many pegs; null when it shows whole. */
  readonly gapAfter: number | null;
  readonly stairs: readonly StairView[];
  /** The pegs carry their place numbers. */
  readonly places: boolean;
  /** A mirror stands in the middle of the ribbon. */
  readonly mirror: boolean;
  /** The two beads a magic mirror swaps. */
  readonly swap: readonly [BeadId, BeadId] | null;
  /** Two ribbons, one above the other: the first half of the slots is the upper one. */
  readonly pair: boolean;
  /** The jumps are the riddle: bows join the numbers, and every step says how high it is. */
  readonly jumps: boolean;
  /** The bead to count: once its number is found, the ribbon counts it out. */
  readonly counted: BeadId | null;
  /** The help is on: the tiles each step adds, or the jumps from number to number, show. */
  readonly light: boolean;
  /** Beads inside the stamp frame, from the first; 0 without a frame. */
  readonly piece: number;
  /** `stamping` weaves the ribbon piece by piece on the world's own clock. */
  readonly stamp: 'none' | 'choose' | 'clash' | 'stamping';
  /** Pegs whose bead does not match what the child stamped. */
  readonly clash: readonly number[];
  /** Which of the ribbon colours (`CLOTHS`) the loom weaves with. */
  readonly color: number;
  /** The rows woven so far, first at the top. */
  readonly cloth: readonly string[];
  readonly solved: boolean;
  readonly golden: boolean;
  readonly finale: boolean;
  readonly finished: boolean;
  /** Share of the time left before the wind comes, or null without wind. */
  readonly timer: number | null;
  /** The wind has carried the bonus thread off this turn. */
  readonly gone: boolean;
  readonly mood: 'wait' | 'happy' | 'oops';
  /** What did not fit, and the peg it bounced off (-1: a staircase, or a bead already there). */
  readonly miss: { readonly what: Answer | null; readonly slot: number } | null;
  /** Counters that go up once per event, so the scene can play it once. */
  readonly misses: number;
  readonly songs: number;
}

/** A bead flies from the basket to its peg in this many seconds. */
export const THREAD_SECONDS = 0.34;
/** A bead that does not fit bounces off and drops. */
export const MISS_SECONDS = 0.85;
/** Each thump of the stamp. */
export const STAMP_SECONDS = 0.4;
/** A wrong piece lies on the ribbon this long, so the beads that differ can be seen. */
export const CLASH_SECONDS = 1.9;
/** How long each bead sounds when the ribbon is played. */
export const SONG_SECONDS = 0.27;
/** The finished ribbon flies up into the blanket. */
export const LIFT_SECONDS = 0.8;

/** How far the child is with a task. */
export interface Progress {
  /** Answers threaded so far. */
  readonly filled: number;
  /** The wrong bead has been taken off (mending). */
  readonly opened: boolean;
  /** Beads in the stamp frame, or tiles on the step being built. */
  readonly size: number;
  readonly solved: boolean;
  /** Light the tiles each step adds. */
  readonly light: boolean;
}

const full = (place: number, bead: BeadId | null, number: number | null = null): SlotView => ({
  key: `p${place}`,
  place,
  bead,
  number,
  peg: 'full',
});
const empty = (place: number, next: boolean): SlotView => ({
  key: `p${place}`,
  place,
  bead: null,
  number: null,
  peg: next ? 'next' : 'open',
});
const range = (count: number) => Array.from({ length: count }, (_, n) => n);

/** What of a frame follows from the task alone. */
export const looksOf = (task: Task) => ({
  kind: task.kind,
  places: task.kind === 'place' || task.kind === 'count' || task.kind === 'meet',
  mirror: task.kind === 'mirror',
  swap: (task.kind === 'mirror' && task.swap) || null,
  pair: task.kind === 'twin' || task.kind === 'meet',
  jumps:
    (task.kind === 'rule' && (task.op === 'turns' || task.op === 'grow')) ||
    ((task.kind === 'build' || task.kind === 'tall') && !!task.grow),
  counted: task.kind === 'count' ? task.bead : null,
});

/** The pegs that show, and how many of them come before the ribbon rolls on unseen. */
export function slotsOf(
  task: Task,
  { filled, opened, solved }: Progress,
): { readonly slots: readonly SlotView[]; readonly gapAfter: number | null } {
  const whole = (slots: readonly SlotView[]) => ({ slots, gapAfter: null });
  switch (task.kind) {
    case 'next':
      return whole(
        range(task.shown + task.blanks).map((n) =>
          n < task.shown + filled
            ? full(n + 1, beadAt(task.unit, n))
            : empty(n + 1, n === task.shown + filled),
        ),
      );
    case 'holes':
      return whole(
        range(task.length).map((n) => {
          const blank = task.blanks.indexOf(n);
          return blank < filled
            ? full(n + 1, beadAt(task.unit, n))
            : empty(n + 1, blank === filled);
        }),
      );
    case 'twin':
      return whole([
        ...task.above.map((bead, n) => full(n + 1, bead)),
        ...task.below.map((bead, n) => {
          const place = task.above.length + n + 1;
          const next = task.shown + filled;
          return n < next ? full(place, bead) : empty(place, n === next);
        }),
      ]);
    case 'bunch':
      return whole(
        task.beads.map((bead, n) => {
          const next = task.shown + filled;
          return n < next ? full(n + 1, bead) : empty(n + 1, n === next);
        }),
      );
    case 'meet': {
      // Both ribbons roll on unseen after the same place. They have keys of their own, so a bead
      // stays on its peg when the ribbons unroll.
      const long = solved ? meetingPlace(task) : task.shown;
      const row = (name: string, every: number, fill: BeadId) =>
        range(long).map((n) => ({
          ...full(n + 1, starRibbon(every, fill, n)),
          key: `${name}${n + 1}`,
        }));
      return {
        slots: [...row('a', task.top, task.fill[0]), ...row('b', task.bottom, task.fill[1])],
        gapAfter: solved ? null : long,
      };
    }
    case 'mend':
      return whole(
        range(task.length).map((n) => {
          if (n !== task.at || filled) return full(n + 1, beadAt(task.unit, n));
          return opened ? empty(n + 1, true) : full(n + 1, task.wrong);
        }),
      );
    case 'piece':
      return whole(
        range(RIBBON).map((n) =>
          n < task.shown || solved ? full(n + 1, beadAt(task.unit, n)) : empty(n + 1, false),
        ),
      );
    case 'mirror':
      return whole(
        range(2 * task.half.length).map((n) => {
          const blank = task.blanks.indexOf(n);
          return blank < filled ? full(n + 1, borderBead(task, n)) : empty(n + 1, blank === filled);
        }),
      );
    case 'rule':
      return whole(
        task.terms.map((term, n) =>
          n < task.shown + filled
            ? full(n + 1, null, term)
            : empty(n + 1, n === task.shown + filled),
        ),
      );
    case 'place':
    case 'count': {
      if (solved) return whole(range(task.target).map((n) => full(n + 1, beadAt(task.unit, n))));
      return {
        slots: [
          ...range(task.shown).map((n) => full(n + 1, beadAt(task.unit, n))),
          empty(task.target, true),
        ],
        gapAfter: task.shown,
      };
    }
    case 'build':
    case 'tall':
      return whole([]);
  }
}

/** The staircase of a growing turn; empty for every other kind. */
export function stairsOf(
  task: Task,
  { size, solved, light }: Progress,
): { readonly stairs: readonly StairView[]; readonly gapAfter: number | null } {
  if (task.kind !== 'build' && task.kind !== 'tall') return { stairs: [], gapAfter: null };
  const stair = (step: number, tiles: number | null, mine: boolean): StairView => ({
    key: `s${step}`,
    step,
    tiles,
    mine,
    fresh: light && step > 1 && !mine ? tilesAt(task, step) - tilesAt(task, step - 1) : 0,
  });
  const shown = range(task.shown).map((n) => stair(n + 1, tilesAt(task, n + 1), false));
  if (task.kind === 'build') {
    return { stairs: [...shown, stair(task.shown + 1, size, true)], gapAfter: null };
  }
  if (solved) {
    return {
      stairs: range(task.target).map((n) =>
        stair(n + 1, tilesAt(task, n + 1), n + 1 === task.target),
      ),
      gapAfter: null,
    };
  }
  const near = task.target === task.shown + 1;
  return { stairs: [...shown, stair(task.target, null, true)], gapAfter: near ? null : task.shown };
}

/** Whether every answer from the basket is in. */
export const allThreaded = (task: Task, filled: number): boolean =>
  filled >= answersOf(task).length;

/** The blanket's rows after the turns before `turn` (and `turn` itself once `solved`). */
export function clothOf(tasks: readonly Task[], turn: number, solved: boolean): readonly string[] {
  return tasks.slice(0, turn + (solved ? 1 : 0)).map(clothRow);
}
