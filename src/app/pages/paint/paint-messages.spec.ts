import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { TOTAL_STAGES } from './paint-levels';
import { type PaintMessageKey, paintTranslations } from './paint-messages';
import { POTS } from './paint-pots';

const LOCALES = Object.keys(paintTranslations) as Locale[];

describe('the words of Wet Paint!', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => new Set([...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot));
    for (const locale of LOCALES)
      for (const [key, text] of Object.entries(paintTranslations[locale])) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(paintTranslations.en[key as PaintMessageKey]),
        );
      }
  });

  it('gives every level a trick, and a pot with a name', () => {
    expect(new Set(POTS).size).toBe(TOTAL_STAGES);
    for (const locale of LOCALES) {
      const all = paintTranslations[locale] as Readonly<Record<string, string>>;
      for (const part of ['tip', 'pot', 'tells']) {
        const some = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`${part}${n + 1}`]);
        expect(new Set(some).size, `${locale} ${part}`).toBe(TOTAL_STAGES);
        expect(some).not.toContain(undefined);
      }
    }
  });
});
