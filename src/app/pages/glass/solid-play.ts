import type { GlassSound } from './glass-sounds';
import {
  faceFor,
  fitsPrint,
  partCount,
  type PartKind,
  type SolidId,
  type ThingId,
} from './solid-shapes';
import {
  brokenClue,
  type Crate,
  crateOf,
  printFits,
  riddleAnswer,
  type SolidTask,
  type SolidTaskOf,
} from './solid-tasks';
import type { Note, SolidWords } from './solid-words';

/** Everything the child changes on one solids task. */
export interface SolidWork {
  /** The thing being sorted, or which kind of part is asked for. */
  readonly step: number;
  /** The parts of the asked kind that glow, in the order they were tapped. */
  readonly lit: readonly number[];
  /** Where each thing sorted so far went. */
  readonly placed: readonly Crate[];
  /** Wrong solids taken from the shelf in this task. */
  readonly tried: readonly SolidId[];
  /** Solids found to fit the print. */
  readonly found: readonly SolidId[];
  /** The solid held up beside the print, or the one that came out from under the cloth. */
  readonly up: SolidId | null;
  /** Quarter turns, and whether it is seen from below. */
  readonly quarter: number;
  readonly below: boolean;
  /** Wrong answers at this step: from the first one on, no choice is ringed any more. */
  readonly misses: number;
  /** The kind of part that went wrong first: that is what comes back later. */
  readonly missed: PartKind | null;
  /** The other part a finger landed on: it blinks, so the tap is seen. */
  readonly probe: { readonly kind: PartKind; readonly index: number; readonly n: number } | null;
}

export const startSolid = (): SolidWork => ({
  step: 0,
  lit: [],
  placed: [],
  tried: [],
  found: [],
  up: null,
  quarter: 0,
  below: false,
  misses: 0,
  missed: null,
  probe: null,
});

/** What a tap did: the new state, and what the game says and plays about it. */
export interface SolidMove {
  readonly work: SolidWork;
  readonly result: 'none' | 'good' | 'done' | 'slip';
  /** How heavy a slip is. One is forgiven while lighting parts; a wrong answer counts for two. */
  readonly slips?: number;
  readonly note?: Note;
  readonly help?: Note;
  /** The turn buttons hop: look at it from another side. */
  readonly spin?: boolean;
  readonly sound?: readonly [kind: GlassSound, level?: number];
}

/** A finger beside the right kind of part, and an answer that is wrong or came too early. */
export const TOUCH = 1;
export const SLIP = 2;

const slip = (work: SolidWork, slips: number, help: Note, spin = false): SolidMove => ({
  work: { ...work, misses: work.misses + 1 },
  result: 'slip',
  slips,
  help,
  spin,
});

export const askedPart = (task: SolidTaskOf<'light'>, work: SolidWork): PartKind =>
  task.parts[Math.min(work.step, task.parts.length - 1)]!;

/** The thing on the bench while sorting; null once all are in their crates. */
export const thingNow = (task: SolidTaskOf<'sort'>, work: SolidWork): ThingId | null =>
  task.things[work.step] ?? null;

// ---- Sorting ------------------------------------------------------------------------------------

export function sortInto(
  task: SolidTaskOf<'sort'>,
  work: SolidWork,
  crate: Crate,
  words: SolidWords,
): SolidMove {
  const thing = thingNow(task, work);
  if (!thing) return { work, result: 'none' };
  if (crateOf(task.rule, thing) !== crate)
    return slip(work, SLIP, { key: `hintSort_${task.rule}` });
  const next = task.things[work.step + 1];
  return {
    work: { ...work, step: work.step + 1, placed: [...work.placed, crate], misses: 0 },
    result: next ? 'good' : 'done',
    note: next
      ? { key: 'noteSorted', values: { name: words.thing(thing), next: words.thing(next) } }
      : { key: 'sortDone' },
    sound: ['cube'],
  };
}

// ---- Corners, edges and faces -------------------------------------------------------------------

const COUNTER = { corner: 'litCorner', edge: 'litEdge', face: 'litFace' } as const;

/** Lights a part up. Another kind of part blinks and says what is asked for. */
export function lightPart(
  task: SolidTaskOf<'light'>,
  work: SolidWork,
  kind: PartKind,
  index: number,
): SolidMove {
  const asked = askedPart(task, work);
  if (kind !== asked) {
    const probe = { kind, index, n: (work.probe?.n ?? 0) + 1 };
    // Where the child is asked for a number, lighting is only a help to count: no slip.
    if (task.choices)
      return {
        work: { ...work, probe },
        result: 'none',
        help: { key: `hintPart_${asked}` },
        sound: ['tap'],
      };
    return {
      work: { ...work, probe, missed: work.missed ?? asked },
      result: 'slip',
      slips: TOUCH,
      help: { key: `hintPart_${asked}` },
    };
  }
  if (work.lit.includes(index))
    return { work, result: 'none', note: { key: 'noteAlready' }, sound: ['tap'] };
  const lit = [...work.lit, index];
  return {
    work: { ...work, lit, probe: null },
    result: 'good',
    note: { key: COUNTER[asked], values: { n: lit.length } },
    sound: ['light', lit.length],
  };
}

/** This kind is settled: on to the next, or the solid is done and glows all over. */
function settle(task: SolidTaskOf<'light'>, work: SolidWork, words: SolidWords): SolidMove {
  const part = askedPart(task, work);
  const n = partCount(task.solid, part)!;
  const next = task.parts[work.step + 1];
  if (next)
    return {
      work: { ...work, step: work.step + 1, lit: [], misses: 0, probe: null },
      result: 'good',
      note: { key: next === 'edge' ? 'noteMore_edge' : 'noteMore_face', values: { n } },
      sound: ['clink'],
    };
  const count = (kind: PartKind) => partCount(task.solid, kind)!;
  const the = words.The(task.solid);
  return {
    work: { ...work, lit: Array.from({ length: n }, (_, i) => i), probe: null },
    result: 'done',
    note:
      task.parts.length > 1
        ? {
            key: 'fact_all',
            values: { the, corner: count('corner'), edge: count('edge'), face: count('face') },
          }
        : { key: `fact_${part}`, values: { the, n } },
  };
}

/** "They all glow!": too early is a slip, and says to look at the hidden side. */
export function allLit(task: SolidTaskOf<'light'>, work: SolidWork, words: SolidWords): SolidMove {
  const part = askedPart(task, work);
  if (work.lit.length === partCount(task.solid, part)) return settle(task, work, words);
  return slip({ ...work, missed: part }, SLIP, { key: `hintDark_${part}` }, true);
}

export function sayNumber(
  task: SolidTaskOf<'light'>,
  work: SolidWork,
  n: number,
  words: SolidWords,
): SolidMove {
  const part = askedPart(task, work);
  if (n === partCount(task.solid, part)) return settle(task, work, words);
  return slip({ ...work, missed: part }, SLIP, { key: `hintMany_${part}` }, true);
}

// ---- Prints and riddles -------------------------------------------------------------------------

export function holdUp(
  task: SolidTaskOf<'print'>,
  work: SolidWork,
  id: SolidId,
  words: SolidWords,
): SolidMove {
  const up = { ...work, up: id };
  // Looking at one again costs nothing.
  if (work.found.includes(id) || work.tried.includes(id))
    return { work: up, result: 'none', sound: ['pick'] };
  if (!fitsPrint(id, task.print)) {
    // The face it now shows is named too, for a child who hears the workshop.
    const face = faceFor(id, task.print);
    const help: Note = face
      ? {
          key: 'hintPrint',
          values: { the: words.The(id), shape: words.thing(face.print.shape) },
        }
      : { key: 'hintPrintRound' };
    return slip({ ...up, tried: [...work.tried, id] }, SLIP, help);
  }
  const found = { ...up, found: [...work.found, id] };
  if (!task.all)
    return {
      work: found,
      result: 'done',
      note: { key: 'printDone', values: { the: words.The(id) } },
    };
  return {
    work: found,
    result: 'good',
    note: { key: 'notePrintFits', values: { the: words.The(id) } },
    sound: ['light', found.found.length * 2],
  };
}

export function allFound(task: SolidTaskOf<'print'>, work: SolidWork): SolidMove {
  if (work.found.length === printFits(task).length)
    return { work, result: 'done', note: { key: 'printDoneAll' } };
  return slip(work, SLIP, { key: 'hintPrintMore' });
}

export function guess(
  task: SolidTaskOf<'riddle'>,
  work: SolidWork,
  id: SolidId,
  words: SolidWords,
): SolidMove {
  if (id === riddleAnswer(task))
    return {
      work: { ...work, up: id },
      result: 'done',
      note: { key: 'riddleDone', values: { the: words.the(id) } },
    };
  const clue = words.clue(brokenClue(task, id)!);
  const again = work.tried.includes(id);
  const help: Note = { key: 'hintRiddle', values: { clue } };
  if (again) return { work, result: 'none', help, sound: ['tap'] };
  return slip({ ...work, tried: [...work.tried, id] }, SLIP, help);
}

// ---- What to tap next ---------------------------------------------------------------------------

export type SolidGuide = 'crates' | 'parts' | 'spin' | 'commit' | 'numbers' | 'shelf' | null;

/**
 * What hops to say "use one of these". Choices only until one was tried. The parts themselves
 * and "They all glow!" only in the first tasks of a kind, which show their rings anyway: later
 * it would give away what the child is looking for.
 */
export function solidGuide(
  task: SolidTask,
  work: SolidWork,
  /** Parts of the asked kind in view that are still dark. */
  darkInView: number,
): SolidGuide {
  switch (task.kind) {
    case 'sort':
      return work.misses ? null : 'crates';
    case 'light':
      if (task.choices) return work.misses ? 'spin' : 'numbers';
      if (!task.marks || work.misses) return 'spin';
      if (darkInView) return 'parts';
      return work.lit.length < partCount(task.solid, askedPart(task, work))! ? 'spin' : 'commit';
    default:
      return work.tried.length || work.found.length || work.misses ? null : 'shelf';
  }
}
