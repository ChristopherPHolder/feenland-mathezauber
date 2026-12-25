import { describe, expect, it } from 'vite-plus/test';
import { TOTAL_STAGES } from './wash-levels';
import { washText, washTranslations } from './wash-messages';

describe('the words of Washing Day', () => {
  it('has the same slots in every language', () => {
    // Once is enough: Spanish counts "de 2 en 2".
    const slots = (text: string) => new Set([...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot));
    for (const [locale, messages] of Object.entries(washTranslations))
      for (const [key, text] of Object.entries(messages)) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(washTranslations.en[key as keyof typeof washTranslations.en]),
        );
      }
  });
  it('gives every level a tip and socks with their own name', () => {
    for (const messages of Object.values(washTranslations)) {
      const all = messages as Readonly<Record<string, string>>;
      const names = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`socks${n + 1}`]);
      expect(new Set(names).size).toBe(TOTAL_STAGES);
      for (let stage = 1; stage <= TOTAL_STAGES; stage++) expect(all[`tip${stage}`]).toBeTruthy();
    }
  });
  it('fills in the numbers', () => {
    expect(washText('en', 'askStep', { step: 7 })).toContain('7');
  });
});
