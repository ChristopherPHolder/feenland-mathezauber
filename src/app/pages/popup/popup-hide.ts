import type { Locale } from '../../core/messages';
import { pick, type Random, shuffle } from '../../core/random';
import { type Word, wordsIn } from '../../shared/toys/toy-words';
import {
  type Cell,
  cellAt,
  cellsOf,
  type Cross,
  lettersOf,
  type Room,
  type Slot,
} from './popup-cross';

/** Nobody should find these among the letters that only fill the page, in no language. */
const NEVER =
  /ASS|ARSE|SEX|FUC|SHIT|TIT|CUM|COCK|DICK|CUNT|PISS|FAG|KILL|WANK|SLUT|ARSCH|FICK|FOTZ|TOT|MORD|NAZI|HURE|KOT|PUT[AOE]|CULO|CUL|CON|COÑ|POLLA|CACA|TETA|JOD|BITE|MERD|SEIN|NIQU|PIPI|PENIS|ANUS/;
const TRIES = 300;

/** Everything that can be read across and down. */
export function linesOf(letters: ReadonlyMap<Cell, string>, { columns, rows }: Room) {
  const line = (count: number, at: (n: number) => Cell) =>
    Array.from({ length: count }, (_, n) => letters.get(at(n)) ?? ' ').join('');
  return [
    ...Array.from({ length: rows }, (_, y) => line(columns, (x) => cellAt(x, y))),
    ...Array.from({ length: columns }, (_, x) => line(rows, (y) => cellAt(x, y))),
  ];
}
const often = (text: string, part: string) => text.split(part).length - 1;
/** Every word can be read once, no other one of those the book knows is there, and nothing rude. */
export function hidesWell(
  slots: readonly Slot[],
  letters: ReadonlyMap<Cell, string>,
  room: Room,
  known: readonly string[],
): boolean {
  const lines = linesOf(letters, room);
  const texts = slots.map(({ text }) => text);
  return (
    lines.every((line) => !NEVER.test(line) && !NEVER.test([...line].reverse().join(''))) &&
    known.every((text) => {
      const times = lines.reduce((sum, line) => sum + often(line, text), 0);
      return times === (texts.includes(text) ? 1 : 0);
    }) &&
    // The first letter alone never tells where a word is.
    texts.every((text) => [...letters.values()].filter((one) => one === text[0]).length > 1)
  );
}

export interface Hidden {
  readonly cross: Cross;
  /** All letters of the page, those of the words among them. */
  readonly letters: ReadonlyMap<Cell, string>;
}
/** Words hidden among other letters, across and down, never touching the same square. */
export function hide(
  pool: readonly Word[],
  count: number,
  room: Room,
  locale: Locale,
  random: Random,
): Hidden | null {
  const every = pool.flatMap(({ text }) => [...text]);
  const known = wordsIn(locale).map(({ text }) => text);
  const small = pool.filter(({ text }) => text.length <= room.columns);
  for (let n = 0; n < TRIES; n++) {
    const slots: Slot[] = [];
    for (const word of shuffle(random, small)) {
      if (slots.length === count) break;
      const { length } = word.text;
      // One word lies down at least, and one stands.
      const down = length <= room.rows && (slots.length === 1 || random() < 0.5);
      const taken = lettersOf(slots);
      const places = Array.from({ length: room.columns * room.rows }, (_, at): Slot => ({
        ...word,
        x: at % room.columns,
        y: Math.floor(at / room.columns),
        down,
      })).filter(
        (slot) =>
          (down ? slot.y + length <= room.rows : slot.x + length <= room.columns) &&
          !cellsOf(slot).some((cell) => taken.has(cell)),
      );
      if (places.length) slots.push(pick(random, places));
    }
    if (slots.length < count || new Set(slots.map(({ down }) => down)).size < 2) continue;
    const letters = new Map(lettersOf(slots));
    for (let at = 0; at < room.columns * room.rows; at++) {
      const cell = cellAt(at % room.columns, Math.floor(at / room.columns));
      if (!letters.has(cell)) letters.set(cell, pick(random, every));
    }
    if (hidesWell(slots, letters, room, known)) return { cross: { ...room, slots }, letters };
  }
  return null;
}
