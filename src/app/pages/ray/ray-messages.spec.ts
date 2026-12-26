import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { TOTAL_STAGES } from './ray-levels';
import { type RayMessageKey, rayTranslations } from './ray-messages';
import { ANIMAL_COUNT } from './ray-animals';

const LOCALES = Object.keys(rayTranslations) as Locale[];

describe('the words of The Sunbeam Palace', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => new Set([...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot));
    for (const locale of LOCALES)
      for (const [key, text] of Object.entries(rayTranslations[locale])) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(rayTranslations.en[key as RayMessageKey]),
        );
      }
  });

  it('gives every level a trick, and an animal with a name', () => {
    expect(ANIMAL_COUNT).toBe(TOTAL_STAGES);
    for (const locale of LOCALES) {
      const all = rayTranslations[locale] as Readonly<Record<string, string>>;
      for (const part of ['tip', 'animal', 'tells']) {
        const some = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`${part}${n + 1}`]);
        expect(new Set(some).size, `${locale} ${part}`).toBe(TOTAL_STAGES);
        expect(some).not.toContain(undefined);
      }
    }
  });
});
