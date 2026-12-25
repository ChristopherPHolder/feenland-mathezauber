import { describe, expect, it } from 'vite-plus/test';
import { turtleText, turtleTranslations } from './turtle-messages';
import { fieldName } from './turtle-words';

describe('the words of Turtle Land', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot).sort();
    for (const [locale, messages] of Object.entries(turtleTranslations))
      for (const [key, text] of Object.entries(messages)) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(turtleTranslations.en[key as keyof typeof turtleTranslations.en]),
        );
      }
  });
  it('names a field with its houses', () => {
    const wood = fieldName('en', { land: 'forest', houses: 0 });
    const housed = fieldName('en', { land: 'forest', houses: 2 });
    expect(housed).toContain('2');
    expect(housed).not.toBe(wood);
  });
  it('fills in the numbers', () => {
    expect(turtleText('en', 'statusCount', { n: 12 })).toContain('12');
  });
});
