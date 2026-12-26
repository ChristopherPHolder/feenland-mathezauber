import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { answerHint, planHint, sumHint } from './theatre-hints';
import { theatreText, theatreTranslations } from './theatre-messages';
import { createRound, type Story, sumOf, theatreStages, type StoryNumbers } from './theatre-rounds';
import type { PlayId } from './theatre-plays';
import { type Op, sum, sumKey } from './theatre-sums';

const LOCALES = ['en', 'de', 'es', 'fr'] as const;
const told = (play: PlayId, numbers: StoryNumbers) => ({
  play,
  numbers,
  sum: sumOf(play, numbers),
});
const slip = (a: number, op: Op, b: number) => sum(a, op, b);

describe('the help after a slip', () => {
  it('answers the slip that was made', () => {
    const away = told('awayApples', { a: 8, b: 3 });
    expect(sumHint(away, slip(8, '+', 3))).toBe('hintAway');
    expect(sumHint(away, slip(3, '−', 8))).toBe('hintOrder');
    expect(sumHint(told('joinApples', { a: 4, b: 3 }), slip(4, '−', 3))).toBe('hintTogether');
    expect(sumHint(told('diffApples', { a: 8, b: 3 }), slip(8, '+', 3))).toBe('hintDiff');
    expect(sumHint(told('groupsAcorns', { a: 3, b: 5 }), slip(3, '+', 5))).toBe('hintGroups');
    expect(sumHint(told('shareCookies', { a: 12, b: 3 }), slip(12, '−', 3))).toBe('hintShare');
    expect(sumHint(told('beforeLadybirds', { a: 4, b: 3 }), slip(4, '−', 3))).toBe('hintBefore');
  });

  it('never names a number, a sign or the answer, in any language', () => {
    for (const stage of theatreStages) {
      const random = seeded(stage.stage);
      for (let show = 0; show < 30; show++)
        for (const story of createRound(stage, random)) {
          const keys = [
            ...story.sums
              .filter((choice) => sumKey(choice) !== sumKey(story.sum))
              .map((choice) => sumHint(story, choice)),
            answerHint(story, story.answer + 1),
            answerHint(story, story.answer - 1),
            ...story.plans
              .filter((plan) => plan !== story.plan)
              .map((plan) => planHint(story, plan)),
            'hintQuestion' as const,
            'hintSentence' as const,
            'hintAsk' as const,
            'tooFew' as const,
            'tooMany' as const,
            'hintPlan' as const,
            'hintCard' as const,
          ];
          for (const locale of LOCALES)
            for (const key of keys) expect(theatreText(locale, key), key).not.toMatch(/[\d+−×÷·=]/);
        }
    }
  });

  it('knows the new kinds of stories', () => {
    expect(sumHint(told('timesBalls', { a: 3, b: 4 }), slip(3, '+', 4))).toBe('hintTimes');
    expect(sumHint(told('partAcorns', { a: 12, b: 4 }), slip(12, '−', 4))).toBe('hintTimes');
    expect(sumHint(told('restBalls', { a: 14, b: 4 }), slip(14, '−', 4))).toBe('hintRest');
    expect(sumHint(told('gapBalls', { a: 14, b: 4 }), slip(14, '+', 4))).toBe('hintAway');
    expect(sumHint(told('gapApples', { a: 14, b: 4 }), slip(14, '−', 4))).toBe('hintTogether');
  });

  it('sees when the answer belongs to another question about the same pile', () => {
    // 17 for 5: three each, two left over, four dishes for all.
    const of = (play: PlayId, answer: number) =>
      ({ ...told(play, { a: 17, b: 5 }), answer }) as Story;
    expect(answerHint(of('restBalls', 2), 3)).toBe('hintOther');
    expect(answerHint(of('restFlowers', 3), 2)).toBe('hintOther');
    expect(answerHint(of('restNests', 4), 3)).toBe('hintOther');
    expect(answerHint(of('restNests', 4), 5)).toBe('helpRest');
  });

  it('is written in every language', () => {
    const keys = Object.keys(theatreTranslations.en) as (keyof typeof theatreTranslations.en)[];
    for (const locale of LOCALES) {
      expect(Object.keys(theatreTranslations[locale]).sort()).toEqual([...keys].sort());
      for (const key of keys) {
        const text = theatreTranslations[locale][key];
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        // The same places to fill in as in English.
        const places = (line: string) => (line.match(/\{\w+\}/g) ?? []).sort();
        expect(places(text), `${locale} ${key}`).toEqual(places(theatreTranslations.en[key]));
      }
    }
  });
});
