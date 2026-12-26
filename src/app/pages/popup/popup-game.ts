import {
  type Cell,
  cellOf,
  cellsOf,
  crossings,
  lettersOf,
  type Slot,
  unitsOf,
} from './popup-cross';
import type { PopupPage } from './popup-stages';

export interface PopupPlay {
  readonly page: PopupPage;
  /** What is written in the squares right now. */
  readonly letters: ReadonlyMap<Cell, string>;
  /** For every word: is it right? */
  readonly solved: readonly boolean[];
  /** The word that is being written. place: the place that waits for a word. */
  readonly active: number | null;
  /** The square for the next letter. swap, find: the one that was tapped first. */
  readonly cursor: Cell | null;
  /** place: the word that is being placed, as a number of `slots`. */
  readonly picked: number | null;
  /** Squares that were seen to be wrong. */
  readonly wrong: ReadonlySet<Cell>;
  /** For every word: how often it was wrong, and whether there was help. */
  readonly misses: readonly number[];
  readonly helped: readonly boolean[];
}

export function startPlay(page: PopupPage): PopupPlay {
  const letters = new Map<Cell, string>(page.printed);
  if (page.kind === 'mend') {
    for (const [cell, letter] of lettersOf(page.slots)) letters.set(cell, letter);
    for (const [cell, letter] of page.misprints) letters.set(cell, letter);
  }
  const play: PopupPlay = {
    page,
    letters,
    solved: page.slots.map(() => false),
    active: null,
    cursor: null,
    picked: null,
    wrong: new Set(),
    misses: page.slots.map(() => 0),
    helped: page.slots.map(() => false),
  };
  return page.kind === 'write' ? goTo(play, firstOpen(play)) : play;
}

export const isDone = ({ solved }: PopupPlay): boolean => solved.every(Boolean);
/** Squares of words that are right: nothing changes there any more. */
export function fixedCells({ page, solved }: PopupPlay): ReadonlySet<Cell> {
  return new Set(page.slots.flatMap((slot, n) => (solved[n] ? cellsOf(slot) : [])));
}
/** Squares nobody can write in: those of words that are right, and what was printed there before. */
const closedCells = (play: PopupPlay): ReadonlySet<Cell> =>
  new Set([...fixedCells(play), ...play.page.printed.keys()]);
/** The words through a square that are not right yet. */
const openAt = ({ page, solved }: PopupPlay, cell: Cell): readonly number[] =>
  page.slots.flatMap((slot, n) => (!solved[n] && cellsOf(slot).includes(cell) ? [n] : []));
/** The first word that can be written: one with a picture comes before an ink blot. */
export function firstOpen({ page, solved }: PopupPlay): number | null {
  const open = page.slots.flatMap((_, n) => (solved[n] ? [] : [n]));
  return open.find((n) => page.clues[n] !== 'blot') ?? open[0] ?? null;
}

const written = ({ letters }: PopupPlay, slot: Slot) =>
  cellsOf(slot)
    .map((cell) => letters.get(cell) ?? ' ')
    .join('');
const firstEmpty = ({ letters }: PopupPlay, slot: Slot): Cell | null =>
  cellsOf(slot).find((cell) => !letters.has(cell)) ?? null;

/** To another word, at its first free square. */
export function goTo(play: PopupPlay, n: number | null): PopupPlay {
  if (n === null || play.solved[n]) return { ...play, active: null, cursor: null };
  const slot = play.page.slots[n]!;
  const cursor = play.page.kind === 'write' ? firstEmpty(play, slot) : null;
  return { ...play, active: n, cursor };
}
/** To the next or the last word that is open. */
export function step(play: PopupPlay, by: 1 | -1): PopupPlay {
  const { slots } = play.page;
  const from = play.active ?? (by > 0 ? -1 : 0);
  for (let n = 1; n <= slots.length; n++) {
    const to = (((from + by * n) % slots.length) + slots.length) % slots.length;
    if (!play.solved[to]) return goTo(play, to);
  }
  return play;
}

/** How many of a letter are left in the desk. */
export function left(play: PopupPlay, letter: string): number {
  const { page, letters } = play;
  const pile = page.piles.find((one) => one.letter === letter)?.count ?? 0;
  const printed = page.kind === 'mend' ? lettersOf(page.slots) : null;
  let used = 0;
  for (const [cell, one] of letters) {
    if (one !== letter || page.printed.has(cell)) continue;
    // Mending: only a mended square has a letter of the desk.
    if (!printed || (page.misprints.has(cell) && page.misprints.get(cell) !== one)) used++;
  }
  return pile - used;
}

/** A tap on a square: go there, or take the letter out again. */
export function tapCell(play: PopupPlay, cell: Cell): PopupPlay {
  const open = openAt(play, cell);
  if (!open.length) return play;
  const { active, letters, page } = play;
  const here = active !== null && open.includes(active);
  if (page.kind === 'mend')
    return { ...play, active: here ? active : open[0]!, cursor: cell, wrong: new Set() };
  // Where two words cross, a second tap changes to the other one.
  if (play.cursor === cell && open.length > 1)
    return { ...play, active: open.find((n) => n !== active)! };
  const n = here ? active : open[0]!;
  if (!letters.has(cell)) return { ...play, active: n, cursor: cell, wrong: new Set() };
  if (!here || page.printed.has(cell)) return goTo(play, n);
  return take({ ...play, active: n }, cell);
}
function take(play: PopupPlay, cell: Cell): PopupPlay {
  if (fixedCells(play).has(cell)) return { ...play, cursor: cell };
  const letters = new Map(play.letters);
  letters.delete(cell);
  return { ...play, letters, cursor: cell, wrong: new Set() };
}
/** Takes the last letter of the word out again. */
export function erase(play: PopupPlay): PopupPlay {
  const { active, cursor, page, letters } = play;
  if (page.kind !== 'write' || active === null) return play;
  const fixed = closedCells(play);
  const cells = cellsOf(page.slots[active]!);
  const at = cursor === null ? cells.length : cells.indexOf(cursor);
  const last = [...cells.keys()]
    .reverse()
    .find((n) => (n < at || at < 0) && letters.has(cells[n]!) && !fixed.has(cells[n]!));
  return last === undefined ? play : take(play, cells[last]!);
}

export interface Outcome {
  readonly play: PopupPlay;
  /** Words that are right now. */
  readonly right: readonly number[];
  /** A word that is full and not right. */
  readonly missed: number | null;
  /** mend: the square was the wrong one all along, only the letter is not right yet. */
  readonly near?: boolean;
}
/** So often a word may be wrong before it is shown which letters are. */
const KEEPS = 1;

/** Writes a letter into the square that is next. Null: there is none left, or no square. */
export function put(play: PopupPlay, letter: string): Outcome | null {
  const { page, cursor, active } = play;
  if (cursor === null || active === null || left(play, letter) < 1) return null;
  if (page.kind === 'mend') return mend(play, letter, cursor, active);
  if (page.kind !== 'write' || closedCells(play).has(cursor)) return null;
  const letters = new Map(play.letters).set(cursor, letter);
  const next: PopupPlay = { ...play, letters, wrong: new Set() };
  // The letter may finish the word that crosses here, too.
  const full = openAt(next, cursor).filter((n) => !firstEmpty(next, page.slots[n]!));
  const right = full.filter((n) => written(next, page.slots[n]!) === page.slots[n]!.text);
  const missed = full.find((n) => !right.includes(n)) ?? null;
  if (right.length) {
    const solved = next.solved.map((is, n) => is || right.includes(n));
    const after = { ...next, solved };
    const here = after.solved[active] ? null : active;
    return { play: goTo(after, here ?? firstOpen(after)), right, missed: null };
  }
  if (missed === null) return { play: ahead(next, active, cursor), right, missed };
  const slot = page.slots[missed]!;
  const misses = next.misses.map((one, n) => (n === missed ? one + 1 : one));
  const cells = cellsOf(slot);
  const units = unitsOf(slot);
  const off = cells.filter((cell, n) => letters.get(cell) !== units[n]);
  if (misses[missed]! <= KEEPS)
    // It is only said that something is wrong: the child looks for it.
    return { play: { ...next, misses, active: missed, cursor: null }, right, missed };
  for (const cell of off) letters.delete(cell);
  return {
    play: { ...next, misses, letters, active: missed, cursor: off[0]!, wrong: new Set(off) },
    right,
    missed,
  };
}
/** To the next free square of the word, first behind this one and then from the front. */
function ahead(play: PopupPlay, active: number, cursor: Cell): PopupPlay {
  const cells = cellsOf(play.page.slots[active]!);
  const at = cells.indexOf(cursor);
  const next = [...cells.slice(at + 1), ...cells].find((cell) => !play.letters.has(cell));
  return { ...play, cursor: next ?? null };
}
function mend(play: PopupPlay, letter: string, cell: Cell, active: number): Outcome {
  const { page } = play;
  const slot = page.slots[active]!;
  const n = cellsOf(slot).indexOf(cell);
  const near = page.misprints.has(cell);
  if (near && slot.text[n] === letter) {
    const letters = new Map(play.letters).set(cell, letter);
    const solved = play.solved.map((is, k) => is || k === active);
    const after = { ...play, letters, solved, wrong: new Set<Cell>(), active: null, cursor: null };
    return { play: after, right: [active], missed: null };
  }
  const misses = play.misses.map((one, k) => (k === active ? one + 1 : one));
  return {
    play: { ...play, misses, cursor: near ? cell : null, wrong: new Set([cell]) },
    right: [],
    missed: active,
    near,
  };
}

// ---- All letters are there already ----------------------------------------------------------------

/** One more miss for a word. */
const missOf = ({ misses }: PopupPlay, n: number) =>
  misses.map((one, k) => (k === n ? one + 1 : one));
/** A tap on a square where nothing is written: letters change places, or a word is found. */
export function touch(play: PopupPlay, cell: Cell): Outcome {
  const { page, cursor } = play;
  const none = (more: Partial<PopupPlay>): Outcome => ({
    play: { ...play, wrong: new Set(), ...more },
    right: [],
    missed: null,
  });
  if (fixedCells(play).has(cell)) return { play, right: [], missed: null };
  if (cursor === cell) return none({ cursor: null });
  return page.kind === 'swap' ? swap(play, cell, none) : find(play, cell, none);
}
type None = (more: Partial<PopupPlay>) => Outcome;
function swap(play: PopupPlay, cell: Cell, none: None): Outcome {
  const { page, cursor, active, letters } = play;
  const n = openAt(play, cell)[0];
  if (n === undefined) return none({});
  const same = cursor !== null && letters.get(cursor) === letters.get(cell);
  if (cursor === null || n !== active || same) return none({ active: n, cursor: cell });
  const next = new Map(letters).set(cell, letters.get(cursor)!).set(cursor, letters.get(cell)!);
  const slot = page.slots[n]!;
  const inPlace = (all: ReadonlyMap<Cell, string>) =>
    cellsOf(slot).filter((one, k) => all.get(one) === slot.text[k]).length;
  const after: PopupPlay = { ...play, letters: next, cursor: null, wrong: new Set() };
  if (inPlace(next) === slot.text.length) {
    const solved = play.solved.map((is, k) => is || k === n);
    return { play: { ...after, solved, active: null }, right: [n], missed: null };
  }
  if (inPlace(next) > inPlace(letters)) return { play: after, right: [], missed: null };
  return {
    play: { ...after, misses: missOf(play, n), wrong: new Set([cell, cursor]) },
    right: [],
    missed: n,
  };
}
/** The first letter and the last one: the word between them. */
function find(play: PopupPlay, cell: Cell, none: None): Outcome {
  const { page, cursor, active, solved } = play;
  const line = cursor === null ? [] : between(cursor, cell);
  // Too near, or in no line with it: the child begins somewhere else.
  if (line.length < 3) return none({ cursor: cell });
  const n = page.slots.findIndex((slot, k) => {
    const cells = cellsOf(slot);
    return !solved[k] && cells.length === line.length && cells.every((one, at) => one === line[at]);
  });
  if (n >= 0)
    return {
      play: {
        ...play,
        solved: solved.map((is, k) => is || k === n),
        cursor: null,
        active: active === n ? null : active,
        wrong: new Set(),
      },
      right: [n],
      missed: null,
    };
  const near = openAt(play, cursor!)[0] ?? openAt(play, cell)[0];
  const missed = near ?? active ?? firstOpen(play)!;
  return {
    play: { ...play, misses: missOf(play, missed), cursor: null, wrong: new Set(line) },
    right: [],
    missed,
  };
}
/** The squares from one to the other, as they are read. None, when they are not in one line. */
function between(one: Cell, other: Cell): readonly Cell[] {
  const [ax, ay] = one.split(',').map(Number) as [number, number];
  const [bx, by] = other.split(',').map(Number) as [number, number];
  if (ax !== bx && ay !== by) return [];
  const [x, y] = [Math.min(ax, bx), Math.min(ay, by)];
  const many = Math.max(Math.abs(ax - bx), Math.abs(ay - by)) + 1;
  return Array.from({ length: many }, (_, n): Cell =>
    ax === bx ? `${x},${y + n}` : `${x + n},${y}`,
  );
}

// ---- The words are there, their places are not ------------------------------------------------------

/** Why a word does not go here. */
export type Misfit = 'long' | 'short' | 'clash' | 'other' | 'picture';
/** A word is taken from the desk. When a place waits for one, it goes there at once. */
export const pickStrip = (play: PopupPlay, strip: number): PopupPlay =>
  play.solved[strip] ? play : { ...play, picked: play.picked === strip ? null : strip };
/** The place that is meant by a tap on this square: where two cross, the one that has the right size. */
export function placeAt(play: PopupPlay, cell: Cell): number | null {
  const open = openAt(play, cell);
  const size = play.picked === null ? null : play.page.slots[play.picked]!.text.length;
  return open.find((n) => play.page.slots[n]!.text.length === size) ?? open[0] ?? null;
}
export function place(
  play: PopupPlay,
  strip: number,
  to: number,
): Outcome & { readonly misfit: Misfit | null } {
  const { slots } = play.page;
  if (strip === to) {
    const letters = new Map(play.letters);
    cellsOf(slots[to]!).forEach((cell, n) => letters.set(cell, slots[to]!.text[n]!));
    const solved = play.solved.map((is, n) => is || n === to);
    const after = { ...play, letters, solved, picked: null, active: null, wrong: new Set<Cell>() };
    return { play: after, right: [to], missed: null, misfit: null };
  }
  const { text } = slots[strip]!;
  const cells = cellsOf(slots[to]!);
  const clash = cells.filter(
    (cell, n) => play.letters.has(cell) && play.letters.get(cell) !== text[n],
  );
  const misfit =
    text.length > cells.length
      ? 'long'
      : text.length < cells.length
        ? 'short'
        : clash.length
          ? 'clash'
          : play.page.clues[to] === 'picture'
            ? 'picture'
            : 'other';
  const misses = play.misses.map((one, n) => (n === strip ? one + 1 : one));
  return {
    play: { ...play, misses, active: null, picked: strip, wrong: new Set(clash) },
    right: [],
    missed: strip,
    misfit,
  };
}

// ---- Help ---------------------------------------------------------------------------------------------

export interface Help {
  /** Letters in the desk that are still missing in the word: their order is not told. */
  readonly letters: ReadonlySet<string>;
  /** mend: one of these squares is the wrong one. place: these places have the right size. */
  readonly cells: ReadonlySet<Cell>;
  /** place: this word goes with it. */
  readonly strip: number | null;
}
const NOTHING: Help = { letters: new Set(), cells: new Set(), strip: null };

/** Something to go on with; never the answer. The word does not count as written alone any more. */
export function helpFor(play: PopupPlay): { readonly play: PopupPlay; readonly help: Help } {
  const { page, solved, letters } = play;
  const n = play.active ?? firstOpen(play);
  if (n === null) return { play, help: NOTHING };
  if (page.kind === 'place' && page.clues.includes('picture')) {
    // One of two pictures: which of them, only reading tells.
    const open = page.slots.flatMap((_, k) => (solved[k] ? [] : [k]));
    const strip = play.picked ?? page.strips.find((k) => !solved[k])!;
    const other = open[(open.indexOf(strip) + 1) % open.length]!;
    const two = open.length > 1 ? [strip, other] : [];
    return {
      play: { ...play, picked: strip, helped: mark(play, strip) },
      help: { ...NOTHING, cells: new Set(two.flatMap((k) => cellsOf(page.slots[k]!))), strip },
    };
  }
  if (page.kind === 'place') {
    // The word with the fewest places that could be its own.
    const open = page.slots.flatMap((_, k) => (solved[k] ? [] : [k]));
    const could = (strip: number) =>
      open.filter((to) => {
        const { text } = page.slots[strip]!;
        const cells = cellsOf(page.slots[to]!);
        return (
          cells.length === text.length &&
          cells.every((cell, k) => (letters.get(cell) ?? text[k]) === text[k])
        );
      });
    const strip = open.reduce((one, other) =>
      could(other).length < could(one).length ? other : one,
    );
    // When there is only one, counting has to find it.
    const places = could(strip);
    const cells = new Set(
      places.length > 1 ? places.flatMap((to) => cellsOf(page.slots[to]!)) : [],
    );
    return {
      play: { ...play, picked: strip, helped: mark(play, strip) },
      help: { letters: new Set(), cells, strip },
    };
  }
  const slot = page.slots[n]!;
  const cells = cellsOf(slot);
  const after = { ...play, active: n, helped: mark(play, n) };
  if (page.kind === 'find') {
    // Every square with the first letter of the word: one of them is it.
    const cells = [...letters].flatMap(([cell, letter]) => (letter === slot.text[0] ? [cell] : []));
    return { play: { ...after, cursor: null }, help: { ...NOTHING, cells: new Set(cells) } };
  }
  if (page.kind === 'swap') {
    const off = cells.find((cell, k) => letters.get(cell) !== slot.text[k])!;
    return { play: { ...after, cursor: null }, help: { ...NOTHING, cells: new Set([off]) } };
  }
  if (page.kind === 'mend') {
    const twice = crossings(page.slots);
    const at = cells.findIndex((cell) => page.misprints.has(cell));
    // The wrong one and its neighbour: which of the two?
    const next = [at - 1, at + 1, at + 2, at - 2].find(
      (k) => k >= 0 && k < cells.length && !twice.has(cells[k]!),
    );
    const some = [at, next ?? (at ? at - 1 : 1)].map((k) => cellOf(slot, k));
    return { play: after, help: { letters: new Set(), cells: new Set(some), strip: null } };
  }
  const missing = unitsOf(slot).filter((unit, k) => letters.get(cells[k]!) !== unit);
  return {
    play: play.cursor ? after : goTo(after, n),
    help: { letters: new Set(missing), cells: new Set(), strip: null },
  };
}
const mark = ({ helped }: PopupPlay, n: number) => helped.map((is, k) => is || k === n);

// ---- Points and stars ----------------------------------------------------------------------------------

/** Written at the first go and without help. */
export const cleanWords = ({ misses, helped }: PopupPlay): readonly boolean[] =>
  misses.map((many, n) => many === 0 && !helped[n]);
export const WORD_POINTS = 10;
export const CLEAN_POINTS = 5;
export const BOOKMARK_POINTS = 15;

export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const share = clean.filter(Boolean).length / clean.length;
  return share >= 0.8 ? 3 : share >= 0.5 ? 2 : 1;
}

export type PopupPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** How much of the usual time there is before the worm is at the bookmark. */
export const POPUP_PACES = [
  { id: 'off', label: 'paceOff', share: 0 },
  { id: 'relaxed', label: 'paceRelaxed', share: 1.6 },
  { id: 'normal', label: 'paceNormal', share: 1 },
  { id: 'fast', label: 'paceFast', share: 0.65 },
] as const satisfies readonly { id: PopupPace; label: string; share: number }[];
export const parsePopupPace = (value: unknown): PopupPace =>
  POPUP_PACES.find(({ id }) => id === value)?.id ?? 'off';
/** For a whole page. */
export const pageSeconds = (pace: PopupPace, perWord: number, words: number): number =>
  Math.round(
    (POPUP_PACES.find(({ id }) => id === pace)!.share * perWord * (0.4 + words * 0.8)) / 5,
  ) * 5;
