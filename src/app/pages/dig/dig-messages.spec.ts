import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { TOTAL_STAGES } from './dig-levels';
import { type DigMessageKey, digTranslations } from './dig-messages';
import { PICTURES } from './dig-pictures';

const LOCALES = Object.keys(digTranslations) as Locale[];

describe('the words of The Meerkat Dig', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => new Set([...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot));
    for (const locale of LOCALES)
      for (const [key, text] of Object.entries(digTranslations[locale])) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(digTranslations.en[key as DigMessageKey]),
        );
      }
  });

  it('gives every level a tip and a mosaic with something to tell', () => {
    for (const locale of LOCALES) {
      const all = digTranslations[locale] as Readonly<Record<string, string>>;
      for (const part of ['tip', 'tells']) {
        const some = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`${part}${n + 1}`]);
        expect(new Set(some).size, `${locale} ${part}`).toBe(TOTAL_STAGES);
        expect(some).not.toContain(undefined);
      }
    }
  });

  it('has a name of its own for every picture, and none for a picture that is gone', () => {
    for (const locale of LOCALES) {
      const names = Object.entries(digTranslations[locale]).filter(([key]) =>
        key.startsWith('is.'),
      );
      expect(names.map(([key]) => key.slice(3)).sort()).toEqual([...PICTURES].sort());
      expect(new Set(names.map(([, name]) => name)).size, locale).toBe(PICTURES.length);
    }
  });
});
