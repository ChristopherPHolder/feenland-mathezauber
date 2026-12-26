import type { Locale } from '../../core/messages';
import { type ToyId, TOYS } from './toy-list';
import { TOY_NAMES } from './toy-names';

/** A thing and its word in capital letters, one for every square. */
export interface Word {
  readonly toy: ToyId;
  readonly text: string;
}

/** What a picture could be is not clear enough, or its word is one that few children know. */
const UNCLEAR: Readonly<Record<Locale, readonly ToyId[]>> = {
  en: ['canary', 'ladybird', 'torch'],
  de: ['canary', 'torch'],
  es: ['canary', 'wool', 'scooter', 'jeans'],
  fr: ['canary', 'wool', 'scooter', 'jeans'],
};
const SHORTEST = 3;
const LONGEST = 9;

/**
 * A word as it stands in a crossword: in capitals, and in French and Spanish without its accents.
 * German keeps Ä, Ö and Ü, and Spanish keeps Ñ: those are letters of their own.
 */
export function spell(name: string, locale: Locale): string {
  const capitals = name.toLocaleUpperCase(locale);
  if (locale === 'de') return capitals;
  return [...capitals].map((one) => (one === 'Ñ' ? one : one.normalize('NFD').charAt(0))).join('');
}
/** All words that can be written, the shortest first. An ß has no capital that children know. */
export function wordsIn(locale: Locale): readonly Word[] {
  return TOYS.filter(
    (toy) => !UNCLEAR[locale].includes(toy) && /^\p{L}+$/u.test(TOY_NAMES[locale][toy]),
  )
    .filter((toy) => !TOY_NAMES[locale][toy].includes('ß'))
    .map((toy) => ({ toy, text: spell(TOY_NAMES[locale][toy], locale) }))
    .filter(({ text }) => text.length >= SHORTEST && text.length <= LONGEST)
    .sort((one, other) => one.text.length - other.text.length);
}
