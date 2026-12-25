import { describe, expect, it } from 'vite-plus/test';
import { TOTAL_STAGES } from './jam-levels';
import { jamText, jamTranslations } from './jam-messages';

describe('the words of Caterpillar Jam', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot).sort();
    for (const [locale, messages] of Object.entries(jamTranslations))
      for (const [key, text] of Object.entries(messages)) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(jamTranslations.en[key as keyof typeof jamTranslations.en]),
        );
      }
  });
  it('gives every level a tip and a butterfly with its own name', () => {
    for (const messages of Object.values(jamTranslations)) {
      const all = messages as Readonly<Record<string, string>>;
      const names = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`fly${n + 1}`]);
      expect(new Set(names).size).toBe(TOTAL_STAGES);
      for (let stage = 1; stage <= TOTAL_STAGES; stage++) expect(all[`tip${stage}`]).toBeTruthy();
    }
  });
  it('fills in the numbers', () => {
    expect(jamText('en', 'movesOver', { n: 7, goal: 5 })).toContain('5');
  });
});
