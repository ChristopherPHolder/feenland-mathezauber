import type { Random } from '../../core/random';
import { pick, shuffle } from '../../core/random';
import type { Word } from '../../shared/toys/toy-words';

/** A word at its place: its first square, and whether it goes down or across. */
export interface Slot extends Word {
  readonly x: number;
  readonly y: number;
  readonly down: boolean;
  /** What is in each square, when that is more than one letter: the parts of the word. */
  readonly units?: readonly string[];
}
/** What belongs into its squares, one after the other. */
export const unitsOf = ({ text, units }: Pick<Slot, 'text' | 'units'>): readonly string[] =>
  units ?? [...text];
export interface Cross {
  readonly columns: number;
  readonly rows: number;
  readonly slots: readonly Slot[];
}
export interface Room {
  readonly columns: number;
  readonly rows: number;
}
/** The name of a square. */
export type Cell = `${number},${number}`;
export const cellAt = (x: number, y: number): Cell => `${x},${y}`;
export const cellOf = ({ x, y, down }: Slot, n: number): Cell =>
  down ? cellAt(x, y + n) : cellAt(x + n, y);
export const cellsOf = (slot: Slot): readonly Cell[] =>
  unitsOf(slot).map((_, n) => cellOf(slot, n));

/** All squares with their letters. */
export function lettersOf(slots: readonly Slot[]): ReadonlyMap<Cell, string> {
  const letters = new Map<Cell, string>();
  for (const slot of slots) {
    const units = unitsOf(slot);
    cellsOf(slot).forEach((cell, n) => letters.set(cell, units[n]!));
  }
  return letters;
}
/** Squares that belong to two words. */
export function crossings(slots: readonly Slot[]): ReadonlySet<Cell> {
  const [once, twice] = [new Set<Cell>(), new Set<Cell>()];
  for (const cell of slots.flatMap(cellsOf)) (once.has(cell) ? twice : once).add(cell);
  return twice;
}

/**
 * Whether a word may lie here: where it meets other words the letters are the same, and it touches
 * them nowhere else, so nothing on the page reads like a word that is none.
 */
export function fits(slots: readonly Slot[], slot: Slot): boolean {
  const letters = lettersOf(slots);
  const { x, y, down, text } = slot;
  const free = (dx: number, dy: number) => !letters.has(cellAt(x + dx, y + dy));
  if (!free(down ? 0 : -1, down ? -1 : 0)) return false;
  if (!free(down ? 0 : text.length, down ? text.length : 0)) return false;
  // Two words from one square would share its number.
  if (slots.some((one) => one.x === x && one.y === y)) return false;
  let met = 0;
  for (let n = 0; n < text.length; n++) {
    const there = letters.get(cellOf(slot, n));
    if (there) {
      // Never along a word that is here already.
      const along = slots.some(
        (one) => one.down === down && cellsOf(one).includes(cellOf(slot, n)),
      );
      if (there !== text[n] || along) return false;
      met++;
      continue;
    }
    const [dx, dy] = down ? [0, n] : [n, 0];
    if (!free(dx + (down ? 1 : 0), dy + (down ? 0 : 1))) return false;
    if (!free(dx - (down ? 1 : 0), dy - (down ? 0 : 1))) return false;
  }
  return !slots.length || met > 0;
}

const boundsOf = (slots: readonly Slot[]) => {
  const ends = slots.map(({ x, y, down, text }) => ({
    x: down ? x : x + text.length - 1,
    y: down ? y + text.length - 1 : y,
  }));
  const [left, top] = [Math.min(...slots.map(({ x }) => x)), Math.min(...slots.map(({ y }) => y))];
  return {
    left,
    top,
    columns: Math.max(...ends.map(({ x }) => x)) - left + 1,
    rows: Math.max(...ends.map(({ y }) => y)) - top + 1,
  };
};
const inRoom = (slots: readonly Slot[], room: Room) => {
  const { columns, rows } = boundsOf(slots);
  return columns <= room.columns && rows <= room.rows;
};
/** Words one after the other, each across or down through a letter of the others. Null: no place. */
function weave(words: readonly Word[], room: Room, random: Random): readonly Slot[] | null {
  let slots: readonly Slot[] = [];
  for (const word of words) {
    const places = slots.length
      ? slots.flatMap((one) =>
          Array.from(one.text).flatMap((letter, at) =>
            Array.from(word.text).flatMap((mine, n): Slot[] => {
              if (mine !== letter) return [];
              const [x, y] = [one.down ? one.x : one.x + at, one.down ? one.y + at : one.y];
              const down = !one.down;
              return [{ ...word, down, x: down ? x : x - n, y: down ? y - n : y }];
            }),
          ),
        )
      : [false, true].map((down): Slot => ({ ...word, x: 0, y: 0, down }));
    const good = places.filter((slot) => inRoom([...slots, slot], room) && fits(slots, slot));
    if (!good.length) return null;
    slots = [...slots, pick(random, good)];
  }
  return slots;
}
/** Puts the words in order, from the top left corner, as the numbers of a crossword run. */
function tidy(slots: readonly Slot[]): Cross {
  const { left, top, columns, rows } = boundsOf(slots);
  return {
    columns,
    rows,
    slots: slots
      .map((slot) => ({ ...slot, x: slot.x - left, y: slot.y - top }))
      .sort((one, other) => one.y - other.y || one.x - other.x),
  };
}

const TRIES = 400;
/** After so many that would do, the best of them is good enough. */
const ENOUGH = 12;
/** So many words from the pool that cross, as close together as it gets in a few tries. */
export function crossing(
  pool: readonly Word[],
  count: number,
  room: Room,
  random: Random,
  good: (cross: Cross) => boolean = () => true,
): Cross | null {
  let best: Cross | null = null;
  for (let n = 0, found = 0; n < TRIES && found < ENOUGH; n++) {
    const slots = weave(shuffle(random, pool).slice(0, count), room, random);
    if (!slots || slots.length < count) continue;
    const cross = tidy(slots);
    if (!good(cross)) continue;
    found++;
    if (!best || size(cross) < size(best)) best = cross;
  }
  return best;
}
/** Bigger squares are better: that is what the longer side of the page leaves. */
const size = ({ columns, rows }: Cross) => Math.max(columns / 1.5, rows) * 10 + columns + rows;

/** Words one below the other, with a free line between them. */
export function list(words: readonly (Word & Pick<Slot, 'units'>)[]): Cross {
  const columns = Math.max(...words.map((word) => unitsOf(word).length));
  return {
    columns,
    rows: words.length * 2 - 1,
    slots: words.map((word, n) => ({ ...word, x: 0, y: n * 2, down: false })),
  };
}

/** In how many ways these words can lie in these places (it stops counting at two). */
export function waysToFill(slots: readonly Slot[]): number {
  const texts = slots.map(({ text }) => text);
  const letters = new Map<Cell, string>();
  const go = (n: number, left: readonly string[]): number => {
    const slot = slots[n];
    if (!slot) return 1;
    const cells = cellsOf(slot);
    let ways = 0;
    for (const text of new Set(left)) {
      if (text.length !== cells.length) continue;
      if (cells.some((cell, k) => (letters.get(cell) ?? text[k]) !== text[k])) continue;
      const mine = cells.filter((cell) => !letters.has(cell));
      cells.forEach((cell, k) => letters.set(cell, text[k]!));
      const rest = [...left];
      rest.splice(rest.indexOf(text), 1);
      ways += go(n + 1, rest);
      for (const cell of mine) letters.delete(cell);
      if (ways > 1) return ways;
    }
    return ways;
  };
  return go(0, texts);
}
