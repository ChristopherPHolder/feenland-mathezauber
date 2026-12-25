import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { TOTAL_STAGES } from './popup-levels';
import { type PopupMessageKey, popupTranslations } from './popup-messages';

const LOCALES = Object.keys(popupTranslations) as Locale[];

describe('the words of The Pop-up Book', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => new Set([...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot));
    for (const locale of LOCALES)
      for (const [key, text] of Object.entries(popupTranslations[locale])) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(popupTranslations.en[key as PopupMessageKey]),
        );
      }
  });

  it('gives every level a tip and a page with something to say', () => {
    for (const locale of LOCALES) {
      const all = popupTranslations[locale] as Readonly<Record<string, string>>;
      for (const part of ['tip', 'land', 'tells']) {
        const some = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`${part}${n + 1}`]);
        expect(new Set(some).size, `${locale} ${part}`).toBe(TOTAL_STAGES);
        expect(some).not.toContain(undefined);
      }
    }
  });
});
