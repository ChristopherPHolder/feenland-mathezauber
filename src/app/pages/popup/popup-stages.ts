import type { Locale } from '../../core/messages';
import type { Random } from '../../core/random';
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
  waysToFill,
} from './popup-cross';
import { TOTAL_STAGES } from './popup-levels';
import { hasRiddle } from './popup-riddles';
import { type Word, wordsIn } from '../../shared/toys/toy-words';
import { alike } from './popup-words';

/**
 * write: the words are missing, letter for letter. mend: they are there, and one letter in each is
 * wrong. place: the words are there, but not at their places.
 */
export type PageKind = 'write' | 'mend' | 'place';
/** What tells which word it is: its picture, a sentence to read, or nothing (an ink blot). */
export type Clue = 'picture' | 'riddle' | 'blot';
export interface PageSpec {
  readonly kind: PageKind;
  readonly words: number;
  /** From the short words to the long ones: which part of them (0 to 1). */
  readonly from?: number;
  readonly to: number;
  /** Letters that are in no word. */
  readonly extra?: number;
  readonly blots?: number;
  readonly riddles?: boolean;
}
export type FilmKind = 'write' | 'cross' | 'mend' | 'blot' | 'place' | 'read';
export interface PopupStage {
  readonly stage: number;
  readonly film: FilmKind;
  /** For one word, at the normal pace. */
  readonly seconds: number;
  readonly pages: readonly PageSpec[];
}
const times = (count: number, page: PageSpec): readonly PageSpec[] =>
  Array.from({ length: count }, () => page);

const STAGES: readonly Omit<PopupStage, 'stage'>[] = [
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
    pages: times(4, { kind: 'write', words: 2, to: 0.9, extra: 2, riddles: true }),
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
      { kind: 'write', words: 3, to: 0.7, extra: 2, riddles: true },
      { kind: 'mend', words: 4, to: 0.75, extra: 4 },
      { kind: 'place', words: 5, to: 0.8 },
      { kind: 'write', words: 4, to: 0.7, blots: 1 },
    ],
  },
];
export const popupStages: readonly PopupStage[] = STAGES.map((one, n) => ({
  ...one,
  stage: n + 1,
}));
export const popupStage = (id: string | null | undefined): PopupStage | undefined =>
  popupStages.find(({ stage }) => id === `popup-${stage}`);
if (popupStages.length !== TOTAL_STAGES) throw new Error('popup: levels and stages differ');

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
  /** The letters in the desk, in the order of the alphabet. */
  readonly piles: readonly Pile[];
  /** place: the words in the desk, as numbers of `slots`. */
  readonly strips: readonly number[];
}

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

export function openPage(
  spec: PageSpec,
  locale: Locale,
  used: ReadonlySet<ToyId>,
  random: Random,
): PopupPage {
  const all = wordsIn(locale);
  const part = all.slice(
    Math.floor((spec.from ?? 0) * all.length),
    Math.max(8, Math.round(spec.to * all.length)),
  );
  const readable = part.filter(({ toy }) => !spec.riddles || hasRiddle(toy));
  const fresh = readable.filter(({ toy }) => !used.has(toy));
  const { kind } = spec;
  const cross =
    [fresh, readable, all]
      .map((pool) => draw(pool, spec, random))
      .find((one): one is Cross => !!one) ?? list(readable.slice(0, spec.words));
  const letters = [...lettersOf(cross.slots).values()];
  const misprints =
    kind === 'mend'
      ? (misprint(
          cross,
          all.map(({ text }) => text),
          locale,
          random,
        ) ?? new Map<Cell, string>())
      : new Map<Cell, string>();
  const right = lettersOf(cross.slots);
  const needed = kind === 'mend' ? [...misprints.keys()].map((cell) => right.get(cell)!) : letters;
  // An ink blot is best where the other words cross it.
  const twice = crossings(cross.slots);
  const helped = (n: number) => cellsOf(cross.slots[n]!).filter((cell) => twice.has(cell)).length;
  const blots = [...cross.slots.keys()]
    .sort((one, other) => helped(other) - helped(one))
    .slice(0, spec.blots ?? 0);
  return {
    ...cross,
    kind,
    misprints,
    clues: cross.slots.map((_, n): Clue =>
      kind === 'place' || blots.includes(n) ? 'blot' : spec.riddles ? 'riddle' : 'picture',
    ),
    piles:
      kind === 'place'
        ? []
        : count([...needed, ...strangers(needed, spec.extra ?? 0, locale, random)], locale),
    strips: kind === 'place' ? shuffle(random, [...cross.slots.keys()]) : [],
  };
}
function draw(pool: readonly Word[], spec: PageSpec, random: Random): Cross | null {
  if (pool.length < spec.words) return null;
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
