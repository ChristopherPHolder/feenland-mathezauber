import { french } from '../../core/french';
import type { Locale } from '../../core/messages';
import type { Piece } from './hotel-room';
import type { Thing } from './hotel-things';
import type { Say } from './hotel-wishes';
import { german } from './hotel-words-de';
import { english } from './hotel-words-en';
import { spanish } from './hotel-words-es';
import { frenchTongue } from './hotel-words-fr';

/** One language of the letters. */
export interface Tongue {
  /** A thing with its article, such as "the red ball". */
  name(thing: Thing): string;
  /** A piece of furniture without an article. */
  piece(piece: Piece): string;
  /** The sentence of a line. Words that matter stand between two stars; it may begin small. */
  say(say: Say): string;
}
const TONGUES: Readonly<Record<Locale, Tongue>> = {
  en: english,
  de: german,
  es: spanish,
  fr: frenchTongue,
};
export const nameOf = (locale: Locale, thing: Thing): string => TONGUES[locale].name(thing);
export const pieceOf = (locale: Locale, piece: Piece): string => TONGUES[locale].piece(piece);

/** A part of a sentence; `key` marks the words that matter. */
export interface Word {
  readonly text: string;
  readonly key: boolean;
}
export function sentenceOf(locale: Locale, say: Say): readonly Word[] {
  const raw = TONGUES[locale].say(say);
  // The first letter is a capital one, also behind a star or an upside-down question mark.
  const text = raw.replace(/^([*¿¡]*)(\p{Ll})/u, (_, before: string, first: string) => before + first.toUpperCase()); // prettier-ignore
  return (locale === 'fr' ? french(text) : text)
    .split('*')
    .map((part, n) => ({ text: part, key: n % 2 === 1 }))
    .filter((part) => part.text);
}
export const plainText = (words: readonly Word[]): string => words.map(({ text }) => text).join('');
