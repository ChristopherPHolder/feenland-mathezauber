import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { GUESTS } from './hotel-guests';
import { TOTAL_STAGES } from './hotel-levels';
import { type HotelMessageKey, hotelTranslations } from './hotel-messages';

const LOCALES = Object.keys(hotelTranslations) as Locale[];

describe('the words of The Ghost Hotel', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => new Set([...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot));
    for (const locale of LOCALES)
      for (const [key, text] of Object.entries(hotelTranslations[locale])) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(hotelTranslations.en[key as HotelMessageKey]),
        );
      }
  });

  it('gives every level a trick, and a guest with something to say', () => {
    expect(GUESTS).toHaveLength(TOTAL_STAGES);
    for (const locale of LOCALES) {
      const all = hotelTranslations[locale] as Readonly<Record<string, string>>;
      for (const part of ['tip', 'tells']) {
        const some = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`${part}${n + 1}`]);
        expect(new Set(some).size, `${locale} ${part}`).toBe(TOTAL_STAGES);
        expect(some).not.toContain(undefined);
      }
    }
  });
});
