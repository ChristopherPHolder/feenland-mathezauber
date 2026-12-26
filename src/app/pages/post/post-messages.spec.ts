import { describe, expect, it } from 'vite-plus/test';
import { Locale } from '../../core/messages';
import { type PostMessageKey, postText, postTranslations } from './post-messages';
import { fieldName, SIZE, VILLAGERS } from './post-village';

const LOCALES: readonly Locale[] = ['en', 'de', 'es', 'fr'];
const keys = Object.keys(postTranslations.en) as PostMessageKey[];
const CARDS = [
  'cardAhead',
  'cardLeft',
  'cardRight',
  'cardLoop',
  'cardLoopEnd',
  'cardGap',
  'cardNorth',
  'cardEast',
  'cardSouth',
  'cardWest',
  'cardRepeat',
  'cardGapTimes',
] as const;
const WAYS = ['way0', 'way1', 'way2', 'way3'] as const;
const FIELDS = Array.from({ length: SIZE * SIZE }, (_, at) =>
  fieldName({ x: at % SIZE, y: Math.floor(at / SIZE) }),
);

/** What can stand in each gap of a sentence, in this language. */
function fillings(locale: Locale): Readonly<Record<string, readonly string[]>> {
  const names = VILLAGERS.map((who) => postText(locale, who));
  return {
    name: names,
    who: names,
    at: FIELDS,
    field: FIELDS,
    way: WAYS.map((key) => postText(locale, key)),
    card: CARDS.map((key) => postText(locale, key)),
    names: [names.slice(0, 2).join(', '), names.slice(4, 7).join(', ')],
    cards: [
      ['cardAhead', 'cardLeft', 'cardAhead'] as const,
      ['cardRight', 'cardAhead', 'cardAhead'] as const,
    ].map((three) => three.map((key) => postText(locale, key)).join(', ')),
    n: ['1', '2', '5', '14'],
    total: ['7', '14', '40'],
  };
}
/** Every sentence a pattern can become. */
function sentences(locale: Locale, key: PostMessageKey): string[] {
  const gaps = [...new Set([...postTranslations[locale][key].matchAll(/\{(\w+)\}/g)])].map(
    ([, name]) => name!,
  );
  const words = fillings(locale);
  let all: Record<string, string>[] = [{}];
  for (const gap of new Set(gaps)) {
    expect(words[gap], `${locale} ${key}: {${gap}}`).toBeDefined();
    all = all.flatMap((one) => words[gap]!.map((word) => ({ ...one, [gap]: word })));
  }
  return all.map((values) => postText(locale, key, values));
}

describe('the texts of the post', () => {
  it.each(LOCALES)('%s: says everything English says, with the same gaps', (locale) => {
    expect(Object.keys(postTranslations[locale]).sort()).toEqual([...keys].sort());
    for (const key of keys) {
      const gaps = (one: Locale) =>
        [...postTranslations[one][key].matchAll(/\{\w+\}/g)].map(String).sort();
      expect(gaps(locale), key).toEqual(gaps('en'));
    }
  });

  it.each(LOCALES)('%s: every pattern is a whole sentence with every word in it', (locale) => {
    let made = 0;
    for (const key of keys)
      for (const text of sentences(locale, key)) {
        made++;
        expect(text, key).not.toMatch(/[{}]|undefined| {2}|^\s|\s$|\s[.,]|^$/);
        // "zu dem Dorf dem", "de le chat": a noun glued to the wrong little word.
        if (locale === 'fr')
          expect(text, key).not.toMatch(/(?<!\p{L})(de le|à le|de les|à les)\b/u);
        if (locale === 'es') expect(text, key).not.toMatch(/(?<!\p{L})(de el|a el)\b/u);
        if (locale === 'de') expect(text, key).not.toMatch(/\bSie\b|\bIhr(e|en|em)?\b(?! )/);
      }
    expect(made).toBeGreaterThan(400);
  });

  it.each(LOCALES)('%s: keeps the lines a child sees in play short', (locale) => {
    const words = (text: string) => text.split(/\s+/).filter((one) => /[\p{L}\p{N}]/u.test(one));
    for (const key of keys) {
      const text = postTranslations[locale][key];
      if (key.startsWith('ask')) expect(words(text).length, text).toBeLessThanOrEqual(9);
      if (/^(saw|look)/.test(key)) {
        expect(words(text).length, text).toBeLessThanOrEqual(24);
        // A hint says where to look, never how many or which card.
        expect(text, key).not.toMatch(/\d/);
      }
      if (/^(fly|nextLetter|lastLetter|reward|start$)/.test(key))
        expect(words(text).length, text).toBeLessThanOrEqual(5);
    }
  });

  it('gives everybody in the village a name of their own in every language', () => {
    for (const locale of LOCALES)
      expect(new Set(VILLAGERS.map((who) => postText(locale, who))).size).toBe(VILLAGERS.length);
  });
});
