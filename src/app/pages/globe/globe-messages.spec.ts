import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { land, type OrderPlay, startOf } from './globe-game';
import { TOTAL_STAGES } from './globe-levels';
import {
  factText,
  type GlobeMessageKey,
  globeTranslations,
  goalText,
  missText,
  roundKm,
} from './globe-messages';
import {
  AREA_FACTS,
  AREAS,
  CAPITALS,
  COUNTRIES,
  COUNTRY_FACTS,
  RIDDLE_TEXTS,
  SUBJECTS,
  WAYS,
  type Words,
  ZONES,
} from './globe-names';
import { HIDEOUTS } from './globe-places';
import { globeStages } from './globe-stages';

const LOCALES = Object.keys(globeTranslations) as Locale[];

describe('the words of Around the World', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => new Set([...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot));
    for (const locale of LOCALES)
      for (const [key, text] of Object.entries(globeTranslations[locale])) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(globeTranslations.en[key as GlobeMessageKey]),
        );
      }
  });

  it('gives every level a tip of its own', () => {
    for (const locale of LOCALES) {
      const all = globeTranslations[locale] as Readonly<Record<string, string>>;
      const tips = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`tip${n + 1}`]);
      expect(new Set(tips).size, locale).toBe(TOTAL_STAGES);
      expect(tips).not.toContain(undefined);
    }
  });

  it('names everything in four languages', () => {
    const lists: readonly Words[] = [
      AREAS,
      ZONES,
      SUBJECTS,
      COUNTRIES,
      CAPITALS,
      AREA_FACTS,
      RIDDLE_TEXTS,
      COUNTRY_FACTS,
      WAYS,
    ].flatMap((table) =>
      Object.values(table).flatMap((one: Words | Readonly<Record<string, Words>>) =>
        Array.isArray(one) ? [one as Words] : Object.values(one as Record<string, Words>),
      ),
    );
    for (const words of lists) {
      expect(words, words[0]).toHaveLength(4);
      for (const word of words) expect(word.trim()).toBe(word);
    }
  });

  it('asks without giving the answer away, and tells something about it afterwards', () => {
    const cases = HIDEOUTS.map((at) => ({ kind: 'case', at, from: at }) as const);
    for (const locale of LOCALES)
      for (const pool of [...globeStages.map((stage) => stage.pool), cases])
        for (const goal of pool) {
          const asked = goalText(locale, goal);
          expect(asked).not.toMatch(/[{}]|undefined/);
          const told = factText(locale, goal);
          expect(told, asked).not.toMatch(/[{}]|undefined/);
          if (goal.kind === 'capital') expect(told).toContain(asked);
        }
  });

  it('says what a wrong place is, and which way to go on', () => {
    const start = (goal: OrderPlay['task']['goal']) =>
      startOf({ kind: 'order', goal }) as OrderPlay;
    const miss = land(start({ kind: 'animal', animal: 'lion' }), { lat: 33, lon: 104 }, false);
    const plain = (n: number) => String(n);
    expect(missText('en', miss, plain)).toBe('Look, a panda! You are in China.');
    expect(missText('de', miss, plain)).toBe('Schau, ein Panda! Du bist in China.');
    const far = land(start({ kind: 'landmark', landmark: 'taj' }), { lat: 60, lon: 90 }, false);
    expect(missText('en', far, plain)).toMatch(
      /^Look, a fox! You are in Asia\. Farther south! Still about \d+ km\.$/,
    );
    const flag = land(start({ kind: 'country', country: 'it' }), { lat: 47, lon: 2.4 }, true);
    expect(missText('fr', flag, plain)).toMatch(/^Voici le drapeau d’ici\. Tu es en France\./);
  });

  it('says which field one is in, and how far off a suitcase beeps', () => {
    const plain = (n: number) => String(n);
    const start = (goal: OrderPlay['task']['goal']) =>
      startOf({ kind: 'order', goal }) as OrderPlay;
    const field = start({ kind: 'field', subject: 'taj' });
    expect(goalText('de', field.task.goal)).toBe('Feld I 3');
    const miss = land(field, { lat: 33, lon: 104 }, false);
    expect(missText('en', miss, plain)).toBe('Look, a panda! This is field J 2.');
    const lost = start({ kind: 'case', at: { lat: 26, lon: 29 }, from: { lat: -2, lon: 22 } });
    const far = land(lost, { lat: -10, lon: -53 }, false);
    expect(missText('en', far, plain)).toMatch(/^Beep, beep! It is \d+ km from here\./);
    expect(factText('en', lost.task.goal)).toBe('Found it! The suitcase was in Egypt.');
  });

  it('rounds a way to something one can say', () => {
    expect([432, 3278, 12_345].map(roundKm)).toEqual([450, 3300, 12_000]);
  });
});
