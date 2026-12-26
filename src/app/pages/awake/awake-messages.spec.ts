import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { questionId, type Question } from './awake-house';
import { TOTAL_STAGES } from './awake-levels';
import { awakeTranslations, questionText, residentText } from './awake-messages';
import { awakeStage, awakeStages, openSearch, questionsOf } from './awake-stages';

describe('the words of Who Is Still Awake?', () => {
  it('has the same slots in every language', () => {
    const slots = (text: string) => new Set([...text.matchAll(/\{\w+\}/g)].map(([slot]) => slot));
    for (const [locale, messages] of Object.entries(awakeTranslations))
      for (const [key, text] of Object.entries(messages)) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(slots(text), `${locale} ${key}`).toEqual(
          slots(awakeTranslations.en[key as keyof typeof awakeTranslations.en]),
        );
      }
  });
  it('gives every level a tip and a story with its own name', () => {
    for (const messages of Object.values(awakeTranslations)) {
      const all = messages as Readonly<Record<string, string>>;
      const names = Array.from({ length: TOTAL_STAGES }, (_, n) => all[`story${n + 1}`]);
      expect(new Set(names).size).toBe(TOTAL_STAGES);
      for (let stage = 1; stage <= TOTAL_STAGES; stage++) expect(all[`tip${stage}`]).toBeTruthy();
    }
  });
  it('asks every question in words, and says who sleeps after it', () => {
    const questions = [
      ...awakeStages.flatMap(({ searches }) => searches.flatMap(questionsOf)),
      { kind: 'over', n: 5 },
      { kind: 'guess', id: 2 },
      {
        kind: 'either',
        of: [
          { kind: 'animal', is: 'bear' },
          { kind: 'thing', is: 'mug' },
        ],
      },
    ] satisfies readonly Question[];
    for (const locale of Object.keys(awakeTranslations) as (keyof typeof awakeTranslations)[])
      for (const question of questions) {
        const [ask, yes, no] = (['q', 'yes', 'no'] as const).map((part) =>
          questionText(locale, question, part),
        );
        const name = `${locale} ${questionId(question)}`;
        expect(ask, name).toMatch(/\?$/);
        for (const text of [ask, yes, no]) {
          expect(text, name).toBeTruthy();
          expect(text, name).not.toMatch(/[{}]|undefined/);
        }
        if (question.kind !== 'guess') expect(yes, name).not.toBe(no);
      }
  });
  it('names somebody by what counts in the house', () => {
    const { residents } = openSearch(awakeStages[0]!.searches[0]!, seeded(3));
    const names = residents.map((one) =>
      residentText('en', one, { features: ['animal', 'hat'], plates: false }),
    );
    expect(new Set(names).size).toBe(residents.length);
    // Twins are named by their place.
    const twins = openSearch(awakeStage('awake-15')!.searches[1]!, seeded(4));
    const places = twins.residents.map((one) =>
      residentText('fr', one, { features: [], plates: false, cols: twins.cols }),
    );
    expect(new Set(places).size).toBe(12);
    expect(residentText('de', residents[0]!, { features: [], plates: true })).toContain(
      String(residents[0]!.n),
    );
  });
});
