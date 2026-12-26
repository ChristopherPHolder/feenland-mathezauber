import type { Locale, MessageKey } from '../../core/messages';
import type { Random } from '../../core/random';
import { stagesFrom } from '../../core/level-cards';
import { pick, shuffle } from '../../core/random';
import type { ToyId } from '../../shared/toys/toy-list';
import {
  type Cell,
  cellsOf,
  type Cross,
  crossing,
  crossings,
  lettersOf,
  list,
  type Room,
  type Slot,
  unitsOf,
  waysToFill,
} from './popup-cross';
import { hide } from './popup-hide';
import { popupLevels } from './popup-levels';
import { PARTED, partsOf } from './popup-parts';
import { hasRiddle } from './popup-riddles';
import { VERSES } from './popup-verses';
import { type Word, wordsIn } from '../../shared/toys/toy-words';
import { alike } from './popup-words';

/**
 * write: the words are missing, letter for letter. mend: they are there, and one letter in each is
 * wrong. place: the words are there, but not at their places. swap: every letter is there, but not
 * where it belongs. find: the words are hidden among other letters.
 */
export type PageKind = 'write' | 'mend' | 'place' | 'swap' | 'find';
/**
 * What tells which word it is: its picture, a sentence to read, a rhyme without its end, or nothing
 * (an ink blot).
 */
export type Clue = 'picture' | 'riddle' | 'verse' | 'blot';
export interface PageSpec {
  readonly kind: PageKind;
  readonly words: number;
  /** From the short words to the long ones: which part of them (0 to 1). */
  readonly from?: number;
  readonly to: number;
  /** Letters that are in no word. */
  readonly extra?: number;
  readonly blots?: number;
  /** No picture, but something to read. */
  readonly reads?: 'riddle' | 'verse';
  /** write: everything but the vowels is printed already. */
  readonly vowels?: boolean;
  /** write: every square takes a part of the word instead of a letter. */
  readonly parts?: boolean;
  /** place: the pictures are to be seen, and all words are equally long: they have to be read. */
  readonly labels?: boolean;
  /** swap: how often two letters have changed places. */
  readonly swaps?: number;
}
export type FilmKind =
  | 'write'
  | 'cross'
  | 'mend'
  | 'blot'
  | 'place'
  | 'read'
  | 'label'
  | 'vowels'
  | 'swap'
  | 'parts'
  | 'find'
  | 'rhyme';
export interface PopupStage {
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
  readonly film: FilmKind;
  /** For one word, at the normal pace. */
  readonly seconds: number;
  readonly pages: readonly PageSpec[];
}
const times = (count: number, page: PageSpec): readonly PageSpec[] =>
  Array.from({ length: count }, () => page);

/** The rules of every level, by the number in its id. */
const STAGES: readonly Omit<PopupStage, 'stage' | 'group' | 'example'>[] = [
  { film: 'write', seconds: 25, pages: times(5, { kind: 'write', words: 1, to: 0.2 }) },
  {
    film: 'write',
    seconds: 28,
    pages: times(5, { kind: 'write', words: 1, from: 0.12, to: 0.5, extra: 3 }),
  },
  { film: 'cross', seconds: 25, pages: times(4, { kind: 'write', words: 2, to: 0.4 }) },
  { film: 'cross', seconds: 25, pages: times(3, { kind: 'write', words: 3, to: 0.55 }) },
  {
    film: 'write',
    seconds: 26,
    pages: times(4, { kind: 'write', words: 2, from: 0.1, to: 0.65, extra: 5 }),
  },
  {
    film: 'mend',
    seconds: 20,
    pages: times(3, { kind: 'mend', words: 3, from: 0.1, to: 0.65, extra: 3 }),
  },
  { film: 'blot', seconds: 26, pages: times(3, { kind: 'write', words: 3, to: 0.55, blots: 1 }) },
  { film: 'place', seconds: 14, pages: times(3, { kind: 'place', words: 4, to: 0.7 }) },
  {
    film: 'write',
    seconds: 45,
    pages: times(4, { kind: 'write', words: 1, from: 0.72, to: 1, extra: 2 }),
  },
  {
    film: 'cross',
    seconds: 26,
    pages: times(3, { kind: 'write', words: 4, to: 0.7, extra: 3 }),
  },
  {
    film: 'read',
    seconds: 32,
    pages: times(4, { kind: 'write', words: 2, to: 0.9, extra: 2, reads: 'riddle' }),
  },
  { film: 'place', seconds: 14, pages: times(3, { kind: 'place', words: 5, to: 0.8 }) },
  {
    film: 'mend',
    seconds: 20,
    pages: times(3, { kind: 'mend', words: 4, to: 0.75, extra: 4 }),
  },
  {
    film: 'read',
    seconds: 26,
    pages: [
      { kind: 'write', words: 3, to: 0.7, extra: 2, reads: 'riddle' },
      { kind: 'mend', words: 4, to: 0.75, extra: 4 },
      { kind: 'write', words: 2, to: 1, extra: 1, parts: true },
      { kind: 'place', words: 5, to: 0.8 },
      { kind: 'write', words: 4, to: 0.7, blots: 1 },
    ],
  },
  // 15: read the words, and put each to its picture.
  {
    film: 'label',
    seconds: 13,
    pages: [
      ...times(2, { kind: 'place', words: 3, to: 0.5, labels: true }),
      ...times(2, { kind: 'place', words: 4, to: 0.7, labels: true }),
    ],
  },
  // 16: only the vowels are gone.
  {
    film: 'vowels',
    seconds: 16,
    pages: [
      ...times(2, { kind: 'write', words: 2, to: 0.45, vowels: true }),
      ...times(2, { kind: 'write', words: 3, from: 0.1, to: 0.75, vowels: true }),
    ],
  },
  // 17: shaken words.
  {
    film: 'swap',
    seconds: 20,
    pages: [
      ...times(2, { kind: 'swap', words: 2, to: 0.3, swaps: 1 }),
      { kind: 'swap', words: 3, from: 0.1, to: 0.5, swaps: 1 },
      ...times(2, { kind: 'swap', words: 2, from: 0.15, to: 0.6, swaps: 2 }),
    ],
  },
  // 18: words in parts.
  {
    film: 'parts',
    seconds: 24,
    pages: [
      ...times(2, { kind: 'write', words: 1, to: 1, extra: 3, parts: true }),
      ...times(3, { kind: 'write', words: 2, to: 1, extra: 2, parts: true }),
    ],
  },
  // 19: hidden words.
  { film: 'find', seconds: 22, pages: times(4, { kind: 'find', words: 3, to: 0.6 }) },
  // 20: rhymes without their end.
  {
    film: 'rhyme',
    seconds: 32,
    pages: times(4, { kind: 'write', words: 2, to: 1, extra: 2, reads: 'verse' }),
  },
];
export const popupStages = stagesFrom<PopupStage>(
  popupLevels,
  STAGES.map((one, n) => ({ ...one, stage: n + 1 })),
);
export const popupStage = (id: string | null | undefined): PopupStage | undefined =>
  popupStages.find(({ stage }) => id === `popup-${stage}`);

/** A letter in the desk, and how many there are of it. */
export interface Pile {
  readonly letter: string;
  readonly count: number;
}
export interface PopupPage extends Cross {
  readonly kind: PageKind;
  /** For every word, in the order of `slots`. */
  readonly clues: readonly Clue[];
  /** mend: the squares with a wrong letter, and that letter. */
  readonly misprints: ReadonlyMap<Cell, string>;
  /**
   * What is in the squares when the page is opened, and is no mistake: the letters between the
   * vowels, the shaken letters, or all that hide a word.
   */
  readonly printed: ReadonlyMap<Cell, string>;
  /** The letters in the desk, in the order of the alphabet. */
  readonly piles: readonly Pile[];
  /** place: the words in the desk, as numbers of `slots`. */
  readonly strips: readonly number[];
}

/** Where words hide: few enough squares for a finger on a phone. */
export const HIDEOUT: Room = { columns: 7, rows: 4 };
/** The desk has room for so many parts of words. */
const MOST_PARTS = 6;
const isVowel = (letter: string) => /[AEIOUÄÖÜ]/.test(letter);

/** The biggest crossword: more columns than rows, like the page it is on. */
const ROOM: Room = { columns: 9, rows: 6 };

const count = (letters: readonly string[], locale: Locale): readonly Pile[] =>
  [...new Set(letters)]
    .sort((one, other) => one.localeCompare(other, locale))
    .map((letter) => ({ letter, count: letters.filter((one) => one === letter).length }));

/** Letters that are not needed, but could be: like the ones that are. */
function strangers(
  letters: readonly string[],
  many: number,
  locale: Locale,
  random: Random,
): readonly string[] {
  const more: string[] = [];
  for (const letter of shuffle(random, letters)) {
    if (more.length >= many) break;
    const one = alike(letter, locale).find((it) => !letters.includes(it) && !more.includes(it));
    if (one) more.push(one);
  }
  return more;
}
/** One wrong letter for every word, never where two words cross. */
function misprint(
  { slots }: Cross,
  words: readonly string[],
  locale: Locale,
  random: Random,
): ReadonlyMap<Cell, string> | null {
  const twice = crossings(slots);
  const wrong = new Map<Cell, string>();
  for (const slot of slots) {
    const places = cellsOf(slot).flatMap((cell, n) => (twice.has(cell) ? [] : [{ cell, n }]));
    // The first letter is the easiest one to see.
    const later = places.filter(({ n }) => n > 0);
    const at = later.length ? pick(random, later) : places[0];
    if (!at) return null;
    const right = slot.text[at.n]!;
    const other = alike(right, locale).find(
      (one) => !words.includes(slot.text.slice(0, at.n) + one + slot.text.slice(at.n + 1)),
    );
    if (!other) return null;
    wrong.set(at.cell, other);
  }
  return wrong;
}

/** The letters of a word after so many pairs of them have changed places; none is swapped back. */
function shaken(text: string, swaps: number, random: Random): readonly string[] {
  for (let n = 0; n < 60; n++) {
    const order = shuffle(
      random,
      [...text].map((_, at) => at),
    ).slice(0, swaps + 1);
    const letters = [...text];
    // One letter goes round: that is one swap less than there are squares.
    order.forEach((at, k) => (letters[at] = text[order[(k + 1) % order.length]!]!));
    if (order.every((at) => letters[at] !== text[at])) return letters;
  }
  return [...text].reverse();
}
/** What can be on such a page at all. */
function poolFor(spec: PageSpec, locale: Locale): readonly (Word & Pick<Slot, 'units'>)[] {
  if (spec.parts)
    return PARTED[locale].map((toy) => {
      const units = partsOf(toy, locale);
      return { toy, text: units.join(''), units };
    });
  const all = wordsIn(locale);
  if (spec.reads) {
    const reads = (toy: ToyId) => (spec.reads === 'verse' ? toy in VERSES[locale] : hasRiddle(toy));
    return share(all, spec).filter(({ toy }) => reads(toy));
  }
  return share(all, spec);
}
const share = <T>(all: readonly T[], { from = 0, to }: PageSpec): readonly T[] =>
  all.slice(Math.floor(from * all.length), Math.max(8, Math.round(to * all.length)));

export function openPage(
  spec: PageSpec,
  locale: Locale,
  used: ReadonlySet<ToyId>,
  random: Random,
): PopupPage {
  const { kind } = spec;
  const all = wordsIn(locale);
  const pool = poolFor(spec, locale);
  const fresh = pool.filter(({ toy }) => !used.has(toy));
  // Another word is no help where only some have what the page needs.
  const pools = [fresh, pool, ...(spec.reads ? [] : [all])];
  const found = <T>(make: (from: readonly Word[]) => T | null): T | undefined =>
    pools.map(make).find((one): one is T & {} => !!one) ?? undefined;
  const hidden =
    kind === 'find' ? found((some) => hide(some, spec.words, HIDEOUT, locale, random)) : undefined;
  const cross =
    hidden?.cross ?? found((some) => draw(some, spec, random)) ?? list(pool.slice(0, spec.words));
  const right = lettersOf(cross.slots);
  const misprints =
    kind === 'mend'
      ? (misprint(
          cross,
          all.map(({ text }) => text),
          locale,
          random,
        ) ?? new Map<Cell, string>())
      : new Map<Cell, string>();
  const printed = new Map(hidden?.letters);
  if (spec.vowels)
    for (const [cell, letter] of right) if (!isVowel(letter)) printed.set(cell, letter);
  if (kind === 'swap')
    for (const slot of cross.slots) {
      const letters = shaken(slot.text, spec.swaps ?? 1, random);
      cellsOf(slot).forEach((cell, n) => printed.set(cell, letters[n]!));
    }
  const needed =
    kind === 'write'
      ? [...right].flatMap(([cell, letter]) => (printed.has(cell) ? [] : [letter]))
      : [...misprints.keys()].map((cell) => right.get(cell)!);
  // An ink blot is best where the other words cross it.
  const twice = crossings(cross.slots);
  const helped = (n: number) => cellsOf(cross.slots[n]!).filter((cell) => twice.has(cell)).length;
  const blots = [...cross.slots.keys()]
    .sort((one, other) => helped(other) - helped(one))
    .slice(0, spec.blots ?? 0);
  const more = () => {
    if (spec.vowels) return [...'AEIOU'].filter((letter) => !needed.includes(letter));
    if (!spec.parts) return strangers(needed, spec.extra ?? 0, locale, random);
    const others = new Set(PARTED[locale].flatMap((toy) => partsOf(toy, locale)));
    return shuffle(random, [...others].filter((part) => !needed.includes(part))).slice(0, spec.extra); // prettier-ignore
  };
  return {
    ...cross,
    kind,
    misprints,
    printed,
    clues: cross.slots.map((_, n): Clue =>
      (kind === 'place' && !spec.labels) || blots.includes(n) ? 'blot' : (spec.reads ?? 'picture'),
    ),
    piles: needed.length ? count([...needed, ...more()], locale) : [],
    strips: kind === 'place' ? shuffle(random, [...cross.slots.keys()]) : [],
  };
}
/** Words of the same length, as many as possible with the same first letter: only reading helps. */
function twins(pool: readonly Word[], count: number, random: Random): readonly Word[] | null {
  const lengths = shuffle(random, [...new Set(pool.map(({ text }) => text.length))]);
  for (const length of lengths) {
    const some = shuffle(random, pool.filter(({ text }) => text.length === length)); // prettier-ignore
    if (some.length < count) continue;
    const near = (word: Word) =>
      ([0, -1] as const).filter((at) => word.text.at(at) === some[0]!.text.at(at)).length;
    const [first, ...others] = some;
    return [first!, ...others.sort((one, other) => near(other) - near(one)).slice(0, count - 1)];
  }
  return null;
}
function draw(pool: readonly Word[], spec: PageSpec, random: Random): Cross | null {
  if (pool.length < spec.words) return null;
  if (spec.labels) {
    const words = twins(pool, spec.words, random);
    return words && list(shuffle(random, words));
  }
  if (spec.parts) {
    for (let n = 0; n < 40; n++) {
      const some = shuffle(random, pool).slice(0, spec.words);
      const many = some.reduce((sum, word) => sum + unitsOf(word).length, 0);
      // One word alone is a longer one.
      if (spec.words > 1 ? many <= MOST_PARTS : many > 2) return list(some);
    }
    return null;
  }
  if (spec.vowels || spec.kind === 'swap') return list(shuffle(random, pool).slice(0, spec.words));
  // The first misprints stand one below the other; crossing words come later.
  if (spec.words === 1 || (spec.kind === 'mend' && spec.words < 4))
    return list(shuffle(random, pool).slice(0, spec.words));
  const same = (texts: readonly string[]) =>
    new Set(texts.map((text) => text.length)).size < texts.length;
  return crossing(pool, spec.words, ROOM, random, ({ slots }) => {
    if (spec.kind === 'write') return true;
    if (spec.kind === 'mend') {
      const twice = crossings(slots);
      return slots.every((slot) => cellsOf(slot).some((cell, n) => n > 0 && !twice.has(cell)));
    }
    // Counting the squares alone is not enough, but there is only one way.
    return same(slots.map(({ text }) => text)) && waysToFill(slots) === 1;
  });
}

/** All pages of a round; no picture comes twice as long as there are others. */
export function openBook(
  { pages }: PopupStage,
  locale: Locale,
  random: Random,
): readonly PopupPage[] {
  const used = new Set<ToyId>();
  return pages.map((spec) => {
    const page = openPage(spec, locale, used, random);
    for (const { toy } of page.slots) used.add(toy);
    return page;
  });
}
