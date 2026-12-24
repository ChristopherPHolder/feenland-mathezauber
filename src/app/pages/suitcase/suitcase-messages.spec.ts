import { describe, expect, it } from 'vite-plus/test';
import { suitcaseTranslations } from './suitcase-messages';

const holes = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

describe('the words of Pack My Suitcase', () => {
  it('says the same things with the same gaps in every language', () => {
    const { en, ...others } = suitcaseTranslations;
    for (const [locale, texts] of Object.entries(others)) {
      expect(Object.keys(texts).sort(), locale).toEqual(Object.keys(en).sort());
      for (const [key, text] of Object.entries(en)) {
        const other = texts[key as keyof typeof en];
        expect(other, `${locale} ${key}`).toBeTruthy();
        expect(holes(other), `${locale} ${key}`).toEqual(holes(text));
      }
    }
  });

  it('starts the game the way it is played in every language', () => {
    expect(suitcaseTranslations.de.sayFirst).toContain('Ich packe meinen Koffer');
    for (const texts of Object.values(suitcaseTranslations))
      expect(texts.sayFirst).toContain('{thing}');
  });
});
