import type { Random } from '../../core/random';
import { randomInt } from '../../core/random';

/** The alphabet of the wheel and of the numbers: 1 is A. */
export const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
export const SIZE = ALPHABET.length;
/** 1 for A up to 26 for Z; 0 for a letter that is not on the ring, such as Ä. */
export const numberOf = (letter: string): number => ALPHABET.indexOf(letter) + 1;
export const letterAt = (n: number): string => ALPHABET[(((n - 1) % SIZE) + SIZE) % SIZE]!;
export const isPlain = (text: string): boolean => [...text].every((one) => numberOf(one) > 0);

/** So many signs can be drawn (`agent-signs.ts`). */
export const SIGNS = 18;

/** One place of a message as it is written on the strip. */
export type Mark =
  | { readonly kind: 'sign'; readonly sign: number }
  | { readonly kind: 'corner'; readonly letter: string }
  | { readonly kind: 'number'; readonly n: number }
  | { readonly kind: 'sum'; readonly a: number; readonly b: number }
  /** So many letters on or back from the letter before. */
  | { readonly kind: 'jump'; readonly by: number }
  /** A letter: of the code when it is read with the wheel, a real one when a message is written. */
  | { readonly kind: 'letter'; readonly letter: string };

/** What the wheel makes of a real letter when it is turned on by so many letters, and back. */
export const lock = (letter: string, turn: number): string => letterAt(numberOf(letter) + turn);
export const unlock = (letter: string, turn: number): string => letterAt(numberOf(letter) - turn);
export const unlockAll = (text: string, turn: number): string =>
  [...text].map((one) => unlock(one, turn)).join('');
/** The same place on the wheel is always the same number, from 0 to 25. */
export const wheelTurn = (turn: number): number => ((turn % SIZE) + SIZE) % SIZE;

/** A sum or a difference with this result, from numbers a child of seven knows. */
export function sumFor(n: number, random: Random): Mark {
  if (n > 1 && random() < 0.6) {
    // Past 20 a ten and some ones, so that nobody has to carry far.
    const b = n > 20 ? n - 20 : randomInt(random, 1, Math.min(9, n - 1));
    return { kind: 'sum', a: n - b, b };
  }
  const b = randomInt(random, 1, n > 20 ? 4 : 6);
  return { kind: 'sum', a: n + b, b: -b };
}
/** How a sum or a jump is written: with a real minus. */
export const signed = (n: number): string => (n < 0 ? `−${-n}` : `+${n}`);
export const sumText = (a: number, b: number): string => `${a} ${b < 0 ? '−' : '+'} ${Math.abs(b)}`;

/** The way from letter to letter along the alphabet. */
export const jumpsOf = (text: string): readonly number[] =>
  [...text].slice(1).map((letter, n) => numberOf(letter) - numberOf(text[n]!));

/**
 * The corner code: every letter has a place in one of four drawings, and is written as the lines
 * round that place. The second and the fourth drawing have a dot in every place.
 */
export const DRAWINGS = ['ABCDEFGHI', 'JKLMNOPQR', 'STUV', 'WXYZ'] as const;
export interface Corner {
  readonly drawing: number;
  readonly dot: boolean;
  /** The walls round the place, for the first two: top, right, bottom, left. */
  readonly walls: readonly [boolean, boolean, boolean, boolean];
  /** Which wedge of the big X, for the last two: 0 top, 1 left, 2 right, 3 bottom. */
  readonly wedge: number | null;
}
export function cornerOf(letter: string): Corner {
  const drawing = DRAWINGS.findIndex((letters) => letters.includes(letter));
  const n = DRAWINGS[drawing]!.indexOf(letter);
  const dot = drawing % 2 === 1;
  if (drawing > 1) return { drawing, dot, walls: [false, false, false, false], wedge: n };
  const [row, column] = [Math.floor(n / 3), n % 3];
  return { drawing, dot, walls: [row > 0, column < 2, row < 2, column > 0], wedge: null };
}
