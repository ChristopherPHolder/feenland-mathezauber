import { describe, expect, it } from 'vite-plus/test';
import { TOTAL_STAGES } from './farm-levels';
import { farmText, farmTranslations } from './farm-messages';
import { herdText, pileText } from './farm-words';

describe('the words of The Growing Farm', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot).sort();
    for (const [locale, messages] of Object.entries(farmTranslations))
      for (const [key, text] of Object.entries(messages)) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(farmTranslations.en[key as keyof typeof farmTranslations.en]),
        );
      }
  });
  it('gives every level a tip and a prize of its own', () => {
    for (const messages of Object.values(farmTranslations)) {
      const all = messages as Readonly<Record<string, string>>;
      const names = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`prize${n + 1}`]);
      expect(new Set(names).size).toBe(TOTAL_STAGES);
      for (let stage = 1; stage <= TOTAL_STAGES; stage++) expect(all[`tip${stage}`]).toBeTruthy();
    }
  });
  it('says how much there is, one or many', () => {
    expect(pileText('en', [1, 0, 0])).toBe('one egg');
    expect(pileText('en', [5, 1, 2])).toBe('5 eggs, one bottle of milk and 2 balls of wool');
    expect(pileText('de', [3, 2, 0])).toBe('3 Eier und 2 Flaschen Milch');
    expect(pileText('en', [0, 0, 0])).toBe('nothing yet');
    expect(herdText('en', ['hen', 'cow', 'hen', 'sheep'])).toBe('2 hens, one cow and one sheep');
    expect(farmText('en', 'nightsOver', { goal: 5 })).toContain('5');
  });
});
