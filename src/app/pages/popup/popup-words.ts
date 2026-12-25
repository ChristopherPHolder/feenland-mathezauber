import type { Locale } from '../../core/messages';
import { type ToyId, TOYS } from '../../shared/toys/toy-list';
import { TOY_NAMES } from '../../shared/toys/toy-names';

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

/** Letters that sound or look alike, so one of them is a good question. */
const ALIKE: Readonly<Record<Locale, Readonly<Record<string, string>>>> = {
  en: {
    A: 'EU',
    B: 'DP',
    C: 'KS',
    D: 'BT',
    E: 'IA',
    F: 'VT',
    G: 'JC',
    H: 'N',
    I: 'EY',
    J: 'G',
    K: 'C',
    L: 'IR',
    M: 'N',
    N: 'M',
    O: 'UA',
    P: 'BD',
    R: 'L',
    S: 'CZ',
    T: 'DF',
    U: 'OA',
    V: 'FW',
    W: 'VM',
    X: 'KS',
    Y: 'IE',
    Z: 'S',
  },
  de: {
    A: 'EÄ',
    B: 'PD',
    C: 'KG',
    D: 'TB',
    E: 'ÄI',
    F: 'VW',
    G: 'KC',
    H: 'N',
    I: 'EJ',
    J: 'IG',
    K: 'GC',
    L: 'IR',
    M: 'N',
    N: 'M',
    O: 'UÖ',
    P: 'BD',
    R: 'L',
    S: 'ZC',
    T: 'DF',
    U: 'OÜ',
    V: 'FW',
    W: 'VF',
    X: 'KS',
    Y: 'ÜI',
    Z: 'SC',
    Ä: 'EA',
    Ö: 'OÜ',
    Ü: 'UÖ',
  },
  es: {
    A: 'EO',
    B: 'VD',
    C: 'ZS',
    D: 'BT',
    E: 'IA',
    F: 'PT',
    G: 'JC',
    H: 'N',
    I: 'EY',
    J: 'GH',
    L: 'YR',
    M: 'N',
    N: 'MÑ',
    Ñ: 'NM',
    O: 'UA',
    P: 'BD',
    Q: 'CG',
    R: 'L',
    S: 'ZC',
    T: 'DF',
    U: 'OA',
    V: 'BU',
    X: 'JS',
    Y: 'LI',
    Z: 'SC',
  },
  fr: {
    A: 'EO',
    B: 'PD',
    C: 'SK',
    D: 'TB',
    E: 'AI',
    F: 'VP',
    G: 'JC',
    H: 'N',
    I: 'EY',
    J: 'GI',
    L: 'IR',
    M: 'N',
    N: 'M',
    O: 'UA',
    P: 'BD',
    Q: 'CK',
    R: 'L',
    S: 'CZ',
    T: 'DF',
    U: 'OI',
    V: 'FU',
    X: 'SZ',
    Y: 'IE',
    Z: 'S',
  },
};
/** Letters that could be taken for this one, the nearest first. */
export const alike = (letter: string, locale: Locale): readonly string[] => [
  ...(ALIKE[locale][letter] ?? 'EA'),
];
