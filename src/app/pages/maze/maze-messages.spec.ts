import { describe, expect, it } from 'vite-plus/test';
import { TOTAL_STAGES } from './maze-levels';
import { mazeText, mazeTranslations } from './maze-messages';

describe('the words of The Wandering Library', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot).sort();
    for (const [locale, messages] of Object.entries(mazeTranslations))
      for (const [key, text] of Object.entries(messages)) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(mazeTranslations.en[key as keyof typeof mazeTranslations.en]),
        );
      }
  });
  it('gives every level a tip and a book of its own', () => {
    for (const messages of Object.values(mazeTranslations)) {
      const all = messages as Readonly<Record<string, string>>;
      const names = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`book${n + 1}`]);
      expect(new Set(names).size).toBe(TOTAL_STAGES);
      for (let stage = 1; stage <= TOTAL_STAGES; stage++) expect(all[`tip${stage}`]).toBeTruthy();
    }
  });
  it('fills in the numbers', () => {
    expect(mazeText('en', 'pushesOver', { n: 7, goal: 5 })).toContain('5');
  });
});
