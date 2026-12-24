import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { type ExpressMessageKey, expressText, expressTranslations } from './express-messages';
import { ANIMALS, LUGGAGE } from './express-things';
import { theThing, thingName } from './express-words';

const LOCALES: readonly Locale[] = ['en', 'de', 'es', 'fr'];
const keys = Object.keys(expressTranslations.en) as ExpressMessageKey[];
const gapsIn = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map(([, name]) => name!).sort();

describe('the texts of the express', () => {
  it.each(LOCALES)('%s: says everything English says, with the same gaps', (locale) => {
    expect(Object.keys(expressTranslations[locale]).sort()).toEqual([...keys].sort());
    for (const key of keys)
      expect(gapsIn(expressTranslations[locale][key]), key).toEqual(
        gapsIn(expressTranslations.en[key]),
      );
  });

  it.each(LOCALES)('%s: every pattern is whole with everybody in it', (locale) => {
    const things = [...ANIMALS, ...LUGGAGE];
    for (const key of keys)
      for (const thing of things) {
        const values = Object.fromEntries(
          gapsIn(expressTranslations[locale][key]).map((gap) => [
            gap,
            gap === 'The'
              ? theThing(locale, thing)
              : gap === 'who'
                ? thingName(locale, thing)
                : gap === 'car'
                  ? expressText(locale, 'carNumber', { n: 2 })
                  : '3',
          ]),
        );
        const text = expressText(locale, key, values);
        expect(text, key).not.toMatch(/[{}]|undefined| {2}|^\s|\s$|^$/);
        if (locale !== 'fr') expect(text, key).not.toMatch(/\s[.,!?:;]/);
        if (locale === 'fr')
          // French puts a space before "?", "!" and ":", and it never breaks the line there.
          expect(text, key).not.toMatch(/(?<!\p{L})(de le|à le)(?!\p{L})| [?!:;]/u);
        if (locale === 'es') expect(text, key).not.toMatch(/(?<!\p{L})(de el|a el)(?!\p{L})/u);
        if (locale === 'de')
          expect(text, key).not.toMatch(/(?<!\p{L})(Sie|Ihr|Ihre|Ihnen)(?!\p{L})/u);
      }
  });

  it.each(LOCALES)('%s: a hint says where to look, never which carriage or number', (locale) => {
    for (const key of keys.filter((one) => /^(hint|lamp|slip|spare|like)/.test(one)))
      expect(expressTranslations[locale][key], key).not.toMatch(/\d|\{/);
  });

  it.each(LOCALES)('%s: keeps what a child reads in play short', (locale) => {
    for (const key of keys) {
      const text = expressTranslations[locale][key];
      const words = text.split(/\s+/).filter((one) => /[\p{L}\p{N}]/u.test(one)).length;
      if (key.startsWith('ask') || key.endsWith('Banner'))
        expect(words, text).toBeLessThanOrEqual(8);
      if (key.startsWith('hint') || key.startsWith('lamp'))
        expect(words, text).toBeLessThanOrEqual(24);
      if (key.endsWith('Short')) expect(words, text).toBeLessThanOrEqual(3);
    }
  });

  it.each(LOCALES)('%s: scolds nobody', (locale) => {
    for (const key of keys)
      expect(expressTranslations[locale][key], key).not.toMatch(
        /(?<!\p{L})(wrong|falsch|incorrecto|faux|erreur|error|fehler|mistake)(?!\p{L})/iu,
      );
  });
});
