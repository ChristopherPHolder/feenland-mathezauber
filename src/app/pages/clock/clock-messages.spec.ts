import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { type ClockMessageKey, clockText, clockTranslations, handParts } from './clock-messages';

const say = (locale: Locale, dial: number) =>
  handParts(dial).map((part) => clockText(locale, part.key, part.values));

describe('The clock tower in four languages', () => {
  const locales = Object.keys(clockTranslations) as Locale[];
  const holes = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

  it('fills the same values into every translation', () => {
    for (const locale of locales)
      for (const [key, text] of Object.entries(clockTranslations.en))
        expect(
          holes(clockTranslations[locale][key as ClockMessageKey]),
          `${locale} ${key}`,
        ).toEqual(holes(text));
  });
});

describe('Spanish hours in a sentence', () => {
  const es = (key: ClockMessageKey, values: Record<string, string>) => clockText('es', key, values);

  it('says the article once when the time is in words', () => {
    expect(es('laterOne', { start: 'las cinco y media' })).toBe(
      'Empieza a las cinco y media. ¿Una hora después?',
    );
    expect(es('right', { event: 'Canta el gallo', time: 'la una y cuarto' })).toContain(
      'a la una y cuarto',
    );
  });

  it("knows that one o'clock is singular", () => {
    expect(es('agoAsk', { start: '12:40', end: '1:05' })).toBe(
      'Empezó a las 12:40. Ahora es la 1:05.',
    );
    expect(es('untilAsk', { start: 'la una en punto', end: '11:10' })).toBe(
      'Ahora es la una en punto. Empieza a las 11:10.',
    );
  });
});

describe('What the hands show, in words', () => {
  it('counts the little marks after a number', () => {
    expect(say('en', 3 * 60 + 17)[1]).toBe('The long hand is 2 little marks after the 3.');
    expect(say('en', 3 * 60 + 15)[1]).toContain('3');
    expect(say('en', 3 * 60 + 15)[1]).not.toContain('mark');
  });

  it('says one mark in the singular, in every language', () => {
    expect(say('en', 3 * 60 + 16)[1]).toBe('The long hand is 1 little mark after the 3.');
    expect(say('de', 3 * 60 + 16)[1]).toContain('1 kleinen Strich nach der 3');
    expect(say('es', 3 * 60 + 16)[1]).toContain('1 rayita después del 3');
    expect(say('fr', 3 * 60 + 16)[1]).toContain('1 petit trait après le 3');
  });
});
