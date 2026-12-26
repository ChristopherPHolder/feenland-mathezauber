import type { MuseumTask } from './museum-stages';
import {
  firstKid,
  inOrder,
  jobOf,
  KID_YEARS,
  layerOf,
  older,
  PEOPLE,
  pieceOf,
  type ThingId,
} from './museum-things';

/**
 * The rules of The Time Museum, without a page: one hall, and one answer after the other in it.
 */
export interface MuseumPlay {
  readonly task: MuseumTask;
  /** gap, sort: the row as it stands now, the earliest place first. */
  readonly row: readonly ThingId[];
  /** Which one of the queue is on the trolley, where there is one. */
  readonly at: number;
  /** It has just been put here. */
  readonly put: number | null;
  /** What everybody has got already, or every layer and every piece of the rope. */
  readonly given: readonly (readonly ThingId[])[];
  /** odd, parade, between: what has been found, in this order. */
  readonly found: readonly ThingId[];
  /** sort: the first one of two that are going to swap. */
  readonly picked: number | null;
  /** sort: whether every two neighbours are in the right order; null until somebody looks. */
  readonly links: readonly boolean[] | null;
  /** Gaps, people or things that are ruled out. */
  readonly struck: readonly number[];
  readonly misses: number;
  readonly helped: boolean;
  /** This answer is right. */
  readonly solved: boolean;
}
const fresh = { put: null, picked: null, links: null, struck: [], misses: 0, helped: false, solved: false } as const; // prettier-ignore

/** So many people, things or places take what is on the trolley. */
function handsOf(task: MuseumTask): number {
  switch (task.kind) {
    case 'whose':
      return task.people.length;
    case 'first':
    case 'chest':
      return KID_YEARS.length;
    case 'job':
      return task.jobs.length;
    case 'dig':
      return task.layers.length;
    case 'rope':
      return task.rope.length - 1;
    default:
      return 0;
  }
}
export function startPlay(task: MuseumTask): MuseumPlay {
  return {
    ...fresh,
    task,
    row: task.kind === 'gap' || task.kind === 'sort' ? task.row : [],
    at: 0,
    given: Array.from({ length: handsOf(task) }, () => []),
    found: [],
  };
}
/** What is on the trolley; of a chest, what is newest in it. */
export const current = ({ task, at }: Pick<MuseumPlay, 'task' | 'at'>): ThingId | null =>
  'queue' in task ? (task.queue[at] ?? null) : null;
/** The next one in the same hall, or null: the hall is done. */
export function advance(play: MuseumPlay): MuseumPlay | null {
  const { task, at, found } = play;
  if (task.kind === 'odd')
    return found.length < task.odd.length ? { ...play, ...fresh, struck: play.struck } : null;
  // The last one is left over: there is nothing to choose any more.
  if (task.kind === 'parade')
    return found.length < task.things.length - 1 ? { ...play, ...fresh } : null;
  if (!('queue' in task)) return null;
  return at + 1 < task.queue.length ? { ...play, ...fresh, at: at + 1 } : null;
}

/** The right gap, person or things; for `sort` there is no single one. */
export function answersOf(play: MuseumPlay): readonly number[] {
  const { task, row } = play;
  const thing = current(play);
  switch (task.kind) {
    case 'gap':
      return thing ? [row.filter((one) => older(one, thing)).length] : [];
    case 'whose':
      return thing
        ? [task.people.findIndex((who) => (PEOPLE[who].has as readonly ThingId[]).includes(thing))]
        : [];
    case 'first':
    case 'chest':
      return thing ? [KID_YEARS.indexOf(firstKid(thing)!)] : [];
    case 'job':
      return thing ? [task.jobs.indexOf(jobOf(thing)!)] : [];
    case 'dig':
      return thing ? [task.layers.indexOf(layerOf(thing)!)] : [];
    case 'rope':
      return thing ? [pieceOf(task.rope, thing)] : [];
    case 'parade': {
      const left = task.things.filter((id) => !play.found.includes(id));
      const next = left.reduce((best, id) =>
        older(id, best) === (task.from === 'old') ? id : best,
      );
      return [task.things.indexOf(next)];
    }
    case 'between':
      return task.things.flatMap((id, n) =>
        older(task.after, id) && older(id, task.before) ? [n] : [],
      );
    case 'odd':
      return task.things.flatMap((id, n) =>
        task.odd.includes(id) && !play.found.includes(id) ? [n] : [],
      );
    case 'sort':
      return [];
  }
}
/** How many places there are to choose from. */
export const choices = ({ task, row }: MuseumPlay): number => {
  switch (task.kind) {
    case 'gap':
      return row.length + 1;
    case 'sort':
      return row.length;
    case 'odd':
    case 'parade':
    case 'between':
      return task.things.length;
    default:
      return handsOf(task);
  }
};

/** So many things or people stand in this hall in the end. */
export const mostSlots = (task: MuseumTask): number =>
  task.kind === 'gap' ? task.row.length + task.queue.length : choices(startPlay(task));

export interface Outcome {
  readonly play: MuseumPlay;
  readonly result: 'right' | 'wrong' | 'none';
}
const nothing = (play: MuseumPlay): Outcome => ({ play, result: 'none' });

/** A gap, a person or a thing is chosen. */
export function choose(play: MuseumPlay, n: number): Outcome {
  const { task, row, given, found, struck, solved } = play;
  if (solved || task.kind === 'sort' || n < 0 || n >= choices(play) || struck.includes(n))
    return nothing(play);
  // Here a thing of the hall itself is chosen.
  const chosen = 'things' in task ? task.things[n]! : null;
  if (chosen && found.includes(chosen)) return nothing(play);
  if (!answersOf(play).includes(n))
    return { play: { ...play, struck: [...struck, n], misses: play.misses + 1 }, result: 'wrong' };
  const thing = current(play);
  const right = { ...play, solved: true };
  if (chosen) return { play: { ...right, put: n, found: [...found, chosen] }, result: 'right' };
  if (task.kind === 'gap')
    return { play: { ...right, put: n, row: [...row.slice(0, n), thing!, ...row.slice(n)] }, result: 'right' }; // prettier-ignore
  return {
    play: { ...right, put: n, given: given.map((has, k) => (k === n ? [...has, thing!] : has)) },
    result: 'right',
  };
}

// ---- Putting a row right ---------------------------------------------------------------------------------

/** Two things swap their places. */
export function swap(play: MuseumPlay, a: number, b: number): MuseumPlay {
  const { task, row, solved } = play;
  if (task.kind !== 'sort' || solved) return play;
  const free = { ...play, picked: null };
  if (a === b || !row[a] || !row[b]) return free;
  return {
    ...free,
    links: null,
    row: row.map((id, n) => (n === a ? row[b]! : n === b ? row[a]! : id)),
  };
}
/** A thing is tapped: the first one of two, or the second. */
export const pick = (play: MuseumPlay, n: number): MuseumPlay =>
  play.task.kind !== 'sort' || play.solved
    ? play
    : play.picked === null
      ? { ...play, picked: n }
      : swap(play, play.picked, n);
const linksOf = (row: readonly ThingId[]): readonly boolean[] =>
  row.slice(1).map((id, n) => older(row[n]!, id));
/** The guard walks along the row and looks. */
export function check(play: MuseumPlay): Outcome {
  if (play.task.kind !== 'sort' || play.solved) return nothing(play);
  const links = linksOf(play.row);
  const looked = { ...play, picked: null, links };
  return inOrder(play.row)
    ? { play: { ...looked, solved: true }, result: 'right' }
    : { play: { ...looked, misses: play.misses + 1 }, result: 'wrong' };
}

/** Something to go on with; never the answer. Where there is a choice, a wrong one goes away. */
export function helpFor(play: MuseumPlay): MuseumPlay {
  const { task, struck } = play;
  const helped = { ...play, helped: true };
  if (task.kind === 'sort') return { ...helped, links: linksOf(play.row) };
  const right = answersOf(play);
  const open = Array.from({ length: choices(play) }, (_, n) => n).filter(
    (n) => !struck.includes(n) && !('things' in task && play.found.includes(task.things[n]!)),
  );
  const wrong = open.filter((n) => !right.includes(n));
  // One wrong one always stays, or there is nothing left to think about. The one that goes is
  // the furthest away, which helps least with the last step.
  const [gone] = [...wrong].sort((a, b) => Math.abs(b - right[0]!) - Math.abs(a - right[0]!));
  return wrong.length > 1 && gone !== undefined ? { ...helped, struck: [...struck, gone] } : helped;
}

// ---- Points, stars and the clock -------------------------------------------------------------------------

export const STEP_POINTS = 10;
export const CLEAN_POINTS = 5;
export const NIGHT_POINTS = 15;
/** Right at the first go and without help. */
export const isClean = ({ misses, helped }: MuseumPlay): boolean => !misses && !helped;
export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const share = clean.filter(Boolean).length / clean.length;
  return share >= 0.75 ? 3 : share >= 0.5 ? 2 : 1;
}

export type MuseumPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** How much of the usual time there is before the visitors are at the door. */
export const MUSEUM_PACES = [
  { id: 'off', label: 'paceOff', share: 0 },
  { id: 'relaxed', label: 'paceRelaxed', share: 1.6 },
  { id: 'normal', label: 'paceNormal', share: 1 },
  { id: 'fast', label: 'paceFast', share: 0.65 },
] as const satisfies readonly { id: MuseumPace; label: string; share: number }[];
export const parseMuseumPace = (value: unknown): MuseumPace =>
  MUSEUM_PACES.find(({ id }) => id === value)?.id ?? 'off';

/** The seconds an answer needs at the normal pace. */
function usual(play: MuseumPlay): number {
  switch (play.task.kind) {
    case 'gap':
      return 20 + 3 * play.row.length;
    case 'whose':
      return 15;
    case 'job':
    case 'dig':
      return 18;
    case 'rope':
      return 20;
    case 'first':
      return 25;
    case 'chest':
      return 30;
    case 'between':
      return 20 + 3 * play.task.things.length;
    case 'odd':
    case 'parade':
      return 10 + 4 * play.task.things.length;
    case 'sort':
      return 15 + 8 * play.row.length;
  }
}
export const stepSeconds = (pace: MuseumPace, play: MuseumPlay): number =>
  Math.round((MUSEUM_PACES.find(({ id }) => id === pace)!.share * usual(play)) / 5) * 5;
