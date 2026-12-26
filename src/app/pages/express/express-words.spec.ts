import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import type { Clue, Overtaking, Place } from './express-clues';
import type { Theme } from './express-riddles';
import { type Animal, ANIMALS, LUGGAGE } from './express-things';
import { allSentences, clueText, measureText, theThing, thingName } from './express-words';

const LOCALES: readonly Locale[] = ['en', 'de', 'es', 'fr'];
const PLACES: readonly Place[] = ['first', 'second', 'third', 'middle', 'nextToLast', 'last'];
const RACE_PLACES = PLACES.filter((place) => place !== 'middle');
const ASKS: readonly Overtaking[] = [
  ...[2, 3, 4].map((place) => ({ type: 'pass', place }) as const),
  { type: 'passNextToLast' },
  ...[3, 4, 5].map((from) => ({ type: 'passMany', from, count: 2 }) as const),
  ...[1, 2, 3].flatMap((from) => [1, 2].map((count) => ({ type: 'passed', from, count }) as const)),
  ...[1, 2, 3].flatMap((now) => [1, 2].map((count) => ({ type: 'before', now, count }) as const)),
  ...[1, 2, 3].flatMap((up) =>
    [1, 2].map((down) => ({ type: 'chase', from: 4, up, down }) as const),
  ),
];

/** Every clue there can be about this passenger, each with the riddle it belongs to. */
function cluesOf(who: Animal): readonly (readonly [Clue, Theme])[] {
  const others = ANIMALS.filter((one) => one !== who);
  const both = (clue: Clue, ...themes: Theme[]) => themes.map((theme) => [clue, theme] as const);
  return [
    ...PLACES.flatMap((place) => [
      ...both({ kind: 'at', who, place }, 'train', 'luggage'),
      ...both({ kind: 'at', who, place, not: true }, 'train', 'luggage'),
    ]),
    ...RACE_PLACES.flatMap((place) => [
      ...both({ kind: 'at', who, place }, 'race'),
      ...both({ kind: 'at', who, place, not: true }, 'race'),
    ]),
    ...others.flatMap((of) => [
      ...[true, false].flatMap((close) => [
        ...both({ kind: 'before', who, of, close }, 'train', 'race'),
        ...both({ kind: 'behind', who, of, close }, 'train', 'race'),
      ]),
      ...both({ kind: 'beside', who, of }, 'train'),
      ...both({ kind: 'apart', who, of, count: 1 }, 'train'),
      ...both({ kind: 'apart', who, of, count: 2 }, 'train'),
      ...both({ kind: 'before', who, of, close: false }, 'line'),
      ...both({ kind: 'behind', who, of, close: false }, 'line'),
      ...both({ kind: 'double', who, of }, 'weight'),
      ...both({ kind: 'half', who, of }, 'weight'),
      ...both({ kind: 'beside', who, of, not: true }, 'train'),
      ...others
        .filter((and) => and !== of)
        .flatMap((and) => both({ kind: 'between', who, of, and }, 'train', 'race')),
      ...[null, 5].flatMap((by) => [
        ...both({ kind: 'more', who, of, by }, 'height', 'weight'),
        ...both({ kind: 'less', who, of, by }, 'height', 'weight'),
      ]),
    ]),
    ...LUGGAGE.flatMap((of) => [
      ...both({ kind: 'with', who, of }, 'luggage'),
      ...both({ kind: 'with', who, of, not: true }, 'luggage'),
      ...both({ kind: 'before', who, of, close: true }, 'luggage'),
      ...both({ kind: 'behind', who, of, close: true }, 'luggage'),
    ]),
    ...both({ kind: 'either', who, place: 'first', or: 'last' }, 'train'),
    ...both({ kind: 'either', who, place: 'first', or: 'second' }, 'train'),
    ...both({ kind: 'either', who, place: 'second', or: 'last' }, 'train'),
    ...(['first', 'second', 'nextToLast', 'last'] as const).flatMap((place) =>
      both({ kind: 'at', who, place }, 'line'),
    ),
    ...(['first', 'last'] as const).flatMap((place) =>
      both({ kind: 'at', who, place, not: true }, 'line'),
    ),
    ...both({ kind: 'value', who, value: 35 }, 'height', 'weight'),
    ...both({ kind: 'value', who, value: 35, not: true }, 'height', 'weight'),
    ...both({ kind: 'most', who }, 'height', 'weight'),
    ...both({ kind: 'least', who }, 'height', 'weight'),
  ];
}
const LUGGAGE_PLACES: readonly (readonly [Clue, Theme])[] = LUGGAGE.flatMap((who) =>
  PLACES.flatMap((place) => [
    [{ kind: 'at', who, place }, 'luggage'] as const,
    [{ kind: 'at', who, place, not: true }, 'luggage'] as const,
  ]),
);
const YOU: readonly (readonly [Clue, Theme])[] = ASKS.map(
  (ask) => [{ kind: 'overtake', who: 'you', ask }, 'you'] as const,
);
const ALL = [...ANIMALS.flatMap(cluesOf), ...LUGGAGE_PLACES, ...YOU];

/** A noun glued to the wrong little word, letter by letter also next to an accent. */
const WRONG: Readonly<Record<Locale, RegExp>> = {
  en: /(?<!\p{L})(a the|the the)(?!\p{L})/u,
  // Bear and rabbit take an -en behind a preposition; only die-words have "der" there.
  de: /(?<!\p{L})((dem|den) (Bär|Hase)(?!\p{L})|(dem|den) (Eule|Maus|Torte|Trommel|Gitarre)|(hinter|vor|neben|als dem) (die|das|den)(?!\p{L})|(Sie|Ihr)(?!\p{L}))/u,
  es: /(?<!\p{L})(de el|a el|del (rana|pelota|tarta|guitarra)|el (rana|pelota|tarta|guitarra)|la (zorro|oso|búho|ratón|conejo|pingüino|cerdito|paraguas|tambor))(?!\p{L})/u,
  fr: /(?<!\p{L})(de le|à le|que il|le ours|la ours|de la ours|l’hibou|du (souris|grenouille|guitare)|le (souris|grenouille|guitare)|la (renard|hibou|lapin|pingouin|cochon|ballon|parapluie|gâteau|tambour))(?!\p{L})/u,
};

/** In a line by height "in front of" is said as "taller than", as with the heights themselves. */
function asCompared(clue: Clue, theme: Theme): Clue {
  if (theme !== 'line') return clue;
  if (clue.kind === 'before') return { kind: 'more', who: clue.who, of: clue.of, by: null };
  if (clue.kind === 'behind') return { kind: 'less', who: clue.who, of: clue.of, by: null };
  if (clue.kind !== 'at' || clue.not) return clue;
  if (clue.place === 'first') return { kind: 'most', who: clue.who };
  return clue.place === 'last' ? { kind: 'least', who: clue.who } : clue;
}

describe('what the passengers say', () => {
  it.each(LOCALES)('%s: every sentence for every passenger is whole and right', (locale) => {
    const used = new Set<string>();
    for (const [clue, theme] of ALL) {
      const text = clueText(locale, clue, theme);
      expect(text, JSON.stringify(clue)).not.toMatch(
        /[{}]|undefined| {2}|^\s|\s$|\p{L}['’]\s|^\p{Ll}/u,
      );
      expect(text, JSON.stringify(clue)).toMatch(/[.?]$/);
      expect(text).not.toMatch(WRONG[locale]);
      used.add(text);
    }
    // Two different clues never sound the same, or a riddle could not be solved by reading.
    const said = new Map<string, string>();
    for (const [clue, theme] of ALL) {
      // An animal says "I", so who speaks is told by the face beside it.
      const { who, ...rest } = asCompared(clue, theme) as { who: string };
      const about = JSON.stringify([
        // "I'm taller than the bear" means the same in a line as with numbers.
        theme === 'luggage' ? 'train' : theme === 'height' ? 'line' : theme,
        rest,
        theme === 'you' || (LUGGAGE as readonly string[]).includes(who) ? who : null,
      ]);
      const text = clueText(locale, clue, theme);
      expect(said.get(text) ?? about, text).toBe(about);
      said.set(text, about);
    }
    expect(used.size).toBeGreaterThan(300);
  });

  it.each(LOCALES)('%s: "directly behind" and "behind" are two different sentences', (locale) => {
    for (const theme of ['train', 'race'] as const)
      for (const kind of ['before', 'behind'] as const) {
        const say = (close: boolean) =>
          clueText(locale, { kind, who: 'fox', of: 'owl', close }, theme);
        const close = { en: 'directly', de: 'direkt', es: 'justo', fr: 'juste' }[locale];
        const far = { en: 'somewhere', de: 'irgendwo', es: 'en algún', fr: 'quelque part' }[locale];
        expect(say(true)).toContain(close);
        expect(say(false)).not.toContain(close);
        expect(say(false)).toContain(theme === 'train' || locale === 'en' ? far : '');
      }
  });

  it.each(LOCALES)('%s: never speaks of left and right', (locale) => {
    const sides = /(?<!\p{L})(left|right|links|rechts|izquierda|derecha|gauche|droite)(?!\p{L})/iu;
    for (const sentence of allSentences(locale)) expect(sentence).not.toMatch(sides);
  });

  it.each(LOCALES)('%s: keeps the clues short', (locale) => {
    for (const [clue, theme] of ALL) {
      if (theme === 'you') continue;
      const text = clueText(locale, clue, theme);
      const words = text.split(/\s+/).filter((one) => /[\p{L}\p{N}]/u.test(one));
      expect(words.length, text).toBeLessThanOrEqual(14);
    }
  });

  it('writes heights and weights as the book does, on one line', () => {
    expect(measureText('height', 40)).toBe('1\u00a0m\u00a040\u00a0cm');
    expect(measureText('weight', 36)).toBe('36\u00a0kg');
    const said = clueText('de', { kind: 'less', who: 'fox', of: 'bear', by: 5 }, 'height');
    expect(said).toContain('5\u00a0cm');
    expect(said).toContain('der Bär');
  });

  it('knows the nouns a language bends', () => {
    const behind = (locale: Locale, of: Animal) =>
      clueText(locale, { kind: 'behind', who: 'fox', of, close: true }, 'train');
    expect(behind('de', 'bear')).toBe('Ich sitze direkt hinter dem Bären.');
    expect(behind('de', 'rabbit')).toContain('dem Hasen');
    expect(behind('de', 'owl')).toContain('der Eule');
    expect(behind('es', 'bear')).toContain('del oso');
    expect(behind('es', 'frog')).toContain('de la rana');
    expect(behind('fr', 'bear')).toContain('l’ours');
    expect(behind('fr', 'owl')).toContain('le hibou');
  });

  it.each(LOCALES)('%s: gives everybody a name of their own', (locale) => {
    const things = [...ANIMALS, ...LUGGAGE];
    expect(new Set(things.map((one) => thingName(locale, one))).size).toBe(things.length);
    for (const one of things) expect(theThing(locale, one)).toMatch(/^\p{Lu}/u);
  });
});
