import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { TOTAL_STAGES } from './tub-levels';
import { type TubMessageKey, tubTranslations } from './tub-messages';
import { THING_COUNT } from './tub-album';

const LOCALES = Object.keys(tubTranslations) as Locale[];

describe('the words of The Bathtub Harbour', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => new Set([...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot));
    for (const locale of LOCALES)
      for (const [key, text] of Object.entries(tubTranslations[locale])) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(tubTranslations.en[key as TubMessageKey]),
        );
      }
  });

  it('gives every level a trick, and a thing with a name', () => {
    expect(THING_COUNT).toBe(TOTAL_STAGES);
    for (const locale of LOCALES) {
      const all = tubTranslations[locale] as Readonly<Record<string, string>>;
      for (const part of ['tip', 'thing', 'tells']) {
        const some = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`${part}${n + 1}`]);
        expect(new Set(some).size, `${locale} ${part}`).toBe(TOTAL_STAGES);
        expect(some).not.toContain(undefined);
      }
    }
  });
});
