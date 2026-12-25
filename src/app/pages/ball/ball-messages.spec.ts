import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { TOTAL_STAGES } from './ball-levels';
import { type BallMessageKey, ballTranslations } from './ball-messages';

const LOCALES = Object.keys(ballTranslations) as Locale[];

describe('the words of The Butterfly Ball', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => new Set([...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot));
    for (const locale of LOCALES)
      for (const [key, text] of Object.entries(ballTranslations[locale])) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(ballTranslations.en[key as BallMessageKey]),
        );
      }
  });

  it('gives every level a tip and a butterfly with something to tell', () => {
    for (const locale of LOCALES) {
      const all = ballTranslations[locale] as Readonly<Record<string, string>>;
      for (const part of ['tip', 'book', 'tells']) {
        const some = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`${part}${n + 1}`]);
        expect(new Set(some).size, `${locale} ${part}`).toBe(TOTAL_STAGES);
        expect(some).not.toContain(undefined);
      }
    }
  });
});
