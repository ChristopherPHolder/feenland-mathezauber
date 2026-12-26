import { french } from '../../core/french';
import type { Locale } from '../../core/messages';
import type { Piece } from './hotel-room';
import type { Thing } from './hotel-things';
import type { Say } from './hotel-wishes';
import { BLOT, capital, type Tongue } from './hotel-tongue';
import { german } from './hotel-words-de';
import { english } from './hotel-words-en';
import { spanish } from './hotel-words-es';
import { frenchTongue } from './hotel-words-fr';

const TONGUES: Readonly<Record<Locale, Tongue>> = {
  en: english,
  de: german,
  es: spanish,
  fr: frenchTongue,
};
export const nameOf = (locale: Locale, thing: Thing): string => TONGUES[locale].name(thing);
export const pieceOf = (locale: Locale, piece: Piece): string => TONGUES[locale].piece(piece);

/** What a blot is in plain text. */
const HIDDEN = '[…]';
/** A part of a sentence; `key` marks the words that matter. */
export interface Word {
  readonly text: string;
  readonly key: boolean;
  /** An ink blot instead of a word, with the full stop that follows it. */
  readonly blot?: boolean;
}
export function sentenceOf(locale: Locale, say: Say): readonly Word[] {
  const text = capital(TONGUES[locale].say(say));
  return (locale === 'fr' ? french(text) : text)
    .split('*')
    .flatMap(
      (part, n): Word[] =>
      part
        .split(new RegExp(`(${BLOT}[.,]?)`))
        .map((one) => (one.startsWith(BLOT) ? { text: one.replace(BLOT, HIDDEN), key: false, blot: true } : { text: one, key: n % 2 === 1 })), // prettier-ignore
    )
    .filter((part) => part.text);
}
/** The full stop or comma right after a blot. */
export const afterBlot = ({ text }: Word): string => text.replace(HIDDEN, '');
export const plainText = (words: readonly Word[]): string => words.map(({ text }) => text).join('');
