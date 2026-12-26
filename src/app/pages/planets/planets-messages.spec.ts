import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { TOTAL_STAGES } from './planets-cards';
import {
  introText,
  nameOf,
  planetsTranslations,
  planetsText,
  type PlanetsMessageKey,
  sizeText,
  wishText,
} from './planets-messages';
import { cluesFor, FACT_IDS, FACTS, goalOf, PLANETS, type Wish } from './planets-sky';

const LOCALES = Object.keys(planetsTranslations) as Locale[];

describe('the words of The Runaway Planets', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => new Set([...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot));
    for (const locale of LOCALES)
      for (const [key, text] of Object.entries(planetsTranslations[locale])) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(planetsTranslations.en[key as PlanetsMessageKey]),
        );
      }
  });

  it('gives every level a tip and a card with a name and something to tell', () => {
    for (const locale of LOCALES) {
      const all = planetsTranslations[locale] as Readonly<Record<string, string>>;
      for (const part of ['tip', 'card', 'tells']) {
        const some = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`${part}${n + 1}`]);
        expect(new Set(some).size, `${locale} ${part}`).toBe(TOTAL_STAGES);
        expect(some).not.toContain(undefined);
      }
    }
  });

  it('has a sentence whose first letters are those of the planets', () => {
    for (const locale of LOCALES)
      PLANETS.forEach((planet, n) => {
        const word = planetsText(locale, `rhyme${n + 1}` as PlanetsMessageKey);
        expect(word[0]!.toLowerCase(), `${locale} ${word}`).toBe(
          nameOf(locale, planet)[0]!.toLowerCase(),
        );
      });
  });

  it('sends the rocket out without naming the planet, unless the name is the task', () => {
    const wishes: Wish[] = [
      ...FACT_IDS.map((fact): Wish => ({ kind: 'fact', fact })),
      ...PLANETS.map((_, n): Wish => ({ kind: 'nth', n: n + 1 })),
      ...PLANETS.slice(1, -1).map((planet): Wish => ({ kind: 'between', planet })),
      ...PLANETS.slice(1).map((of): Wish => ({ kind: 'next', of, way: 'in' })),
      ...PLANETS.slice(0, -1).map((of): Wish => ({ kind: 'next', of, way: 'out' })),
      ...PLANETS.flatMap(cluesFor),
    ];
    for (const locale of LOCALES) {
      const texts = wishes.map((wish) => {
        const text = wishText(locale, wish);
        expect(text, locale).not.toMatch(/[{}]|undefined/);
        expect(text, locale).not.toContain(nameOf(locale, goalOf(wish)));
        return text;
      });
      expect(new Set(texts).size).toBe(texts.length);
      for (const planet of PLANETS)
        expect(wishText(locale, { kind: 'name', planet })).toContain(nameOf(locale, planet));
    }
    expect(wishText('de', { kind: 'next', of: 'earth', way: 'out' })).toBe(
      'Von der Erde aus eine Bahn weiter nach außen',
    );
  });

  it('never lets a cloud name the planet inside', () => {
    for (const locale of LOCALES)
      for (const fact of FACT_IDS)
        expect(planetsText(locale, `say.${fact}`), locale).not.toContain(
          nameOf(locale, FACTS[fact]),
        );
  });

  it('writes both clues in one sentence', () => {
    const clues = cluesFor('saturn').find(
      ({ size, than }) => size === 'bigger' && than === 'uranus',
    )!;
    expect(wishText('de', clues)).toBe(
      'Größer als Uranus und weiter weg von der Sonne als Jupiter',
    );
    expect(wishText('fr', clues)).toContain('qu’Uranus');
  });

  it('lets every planet speak', () => {
    for (const locale of LOCALES) {
      for (const fact of FACT_IDS)
        expect(introText(locale, FACTS[fact], fact)).not.toMatch(/[{}]|undefined/);
      for (const body of [...PLANETS, 'sun'] as const)
        expect(sizeText(locale, body)).not.toMatch(/[{}]|undefined/);
    }
    expect(introText('de', 'earth', 'home')).toBe('Ich bin die Erde. Auf mir wohnst du!');
  });
});
