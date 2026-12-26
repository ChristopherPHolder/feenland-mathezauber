import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { TOTAL_STAGES } from './cog-levels';
import { type CogMessageKey, cogTranslations } from './cog-messages';
import { THING_COUNT } from './cog-things';

const LOCALES = Object.keys(cogTranslations) as Locale[];

describe('the words of The Music Box', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => new Set([...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot));
    for (const locale of LOCALES)
      for (const [key, text] of Object.entries(cogTranslations[locale])) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(cogTranslations.en[key as CogMessageKey]),
        );
      }
  });

  it('gives every level a trick, and a thing with a name', () => {
    expect(THING_COUNT).toBe(TOTAL_STAGES);
    for (const locale of LOCALES) {
      const all = cogTranslations[locale] as Readonly<Record<string, string>>;
      for (const part of ['tip', 'thing', 'tells']) {
        const some = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`${part}${n + 1}`]);
        expect(new Set(some).size, `${locale} ${part}`).toBe(TOTAL_STAGES);
        expect(some).not.toContain(undefined);
      }
    }
  });
});
