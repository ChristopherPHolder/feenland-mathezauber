import type { Piece } from './hotel-room';
import type { Thing } from './hotel-things';
import type { Say } from './hotel-wishes';

/** One language of the letters. */
export interface Tongue {
  /** A thing with its article, such as "the red ball". */
  name(thing: Thing): string;
  /** A piece of furniture without an article. */
  piece(piece: Piece): string;
  /** The sentence of a line. Words that matter stand between two stars; it may begin small. */
  say(say: Say): string;
}
/** Stands for a word nobody can read: there is an ink blot on it. */
export const BLOT = '§';
/** The first letter becomes a capital one, also behind a star or an upside-down question mark. */
export const capital = (text: string): string =>
  text.replace(/^([*¿¡]*)(\p{Ll})/u, (_, before: string, first: string) => before + first.toUpperCase()); // prettier-ignore
