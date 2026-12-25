import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { DOG_IDS } from './snow-breeds';
import { LONG_THINGS, SMALL_THINGS } from './snow-field';
import { TOTAL_STAGES } from './snow-levels';
import { type SnowMessageKey, snowTranslations } from './snow-messages';

const LOCALES = Object.keys(snowTranslations) as Locale[];

describe('the words of Snow Dogs', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => new Set([...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot));
    for (const locale of LOCALES)
      for (const [key, text] of Object.entries(snowTranslations[locale])) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(snowTranslations.en[key as SnowMessageKey]),
        );
      }
  });

  it('gives every level a tip and a dog with something to tell', () => {
    for (const locale of LOCALES) {
      const all = snowTranslations[locale] as Readonly<Record<string, string>>;
      for (const part of ['tip', 'tells']) {
        const some = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`${part}${n + 1}`]);
        expect(new Set(some).size, `${locale} ${part}`).toBe(TOTAL_STAGES);
        expect(some).not.toContain(undefined);
      }
    }
  });

  it('has a name of its own for every dog and every thing', () => {
    for (const locale of LOCALES)
      for (const [start, ids] of [
        ['is.', [...SMALL_THINGS, ...LONG_THINGS]],
        ['dog.', DOG_IDS],
      ] as const) {
        const names = Object.entries(snowTranslations[locale]).filter(([key]) =>
          key.startsWith(start),
        );
        expect(names.map(([key]) => key.slice(start.length)).sort()).toEqual([...ids].sort());
        expect(new Set(names.map(([, name]) => name)).size, locale).toBe(ids.length);
      }
  });
});
