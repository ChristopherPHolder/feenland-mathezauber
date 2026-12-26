import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  alike,
  cleverNeeds,
  lettersOf,
  placesOf,
  questionId,
  saysYes,
  worstLeft,
} from './awake-house';
import { awakeLevels, TOTAL_STAGES } from './awake-levels';
import { asksOf, awakeStage, awakeStages, choices, openSearch, placeOf } from './awake-stages';

const HOUSES = 12;

describe('the houses of Who Is Still Awake?', () => {
  it('has a stage for every card in the catalog', () => {
    expect(TOTAL_STAGES).toBe(20);
    expect(awakeStages.map(({ stage }) => `awake-${stage}`)).toEqual(
      awakeLevels.map(({ id }) => id),
    );
    // Every number once, also where a newer level stands between older ones.
    expect(awakeStages.map(({ stage }) => stage).sort((a, b) => a - b)).toEqual(
      Array.from({ length: TOTAL_STAGES }, (_, n) => n + 1),
    );
    expect(placeOf(15)).toBe(3);
    expect(placeOf(14)).toBe(TOTAL_STAGES);
    expect(awakeStage('awake-3')?.stage).toBe(3);
    expect(awakeStage('awake-99')).toBeUndefined();
    expect(awakeStage(null)).toBeUndefined();
  });

  it.each(awakeStages.map((stage) => [stage.stage, stage] as const))(
    'level %i: everybody can be found, and no card lies there for nothing',
    (stage, { searches }) => {
      const random = seeded(stage * 101);
      for (const rules of searches)
        for (let n = 0; n < HOUSES; n++) {
          const search = openSearch(rules, random);
          const { residents, questions, goal, awake } = search;
          expect(residents).toHaveLength(rules.floors * rules.cols);
          expect(residents.map(({ id }) => id)).toEqual(residents.map((_, id) => id));
          expect(residents[awake]).toBeDefined();
          const all = asksOf(search);
          const needs = cleverNeeds(residents, all)!;
          // Whoever halves well reaches the goal even with bad luck.
          expect(goal).toBe(rules.letter || needs + rules.spare);
          expect(goal).toBeLessThanOrEqual(8);
          for (const question of questions)
            expect(worstLeft(residents, question)).toBeLessThan(residents.length);
          if (rules.numbers === 'none') continue;
          const numbers = residents.map(({ n: number }) => number);
          expect(new Set(numbers).size).toBe(numbers.length);
          expect(Math.max(...numbers)).toBeLessThanOrEqual(rules.to);
          if (rules.numbers === 'inOrder')
            expect(numbers).toEqual(residents.map((_, id) => id + 1));
        }
    },
  );

  it('gets harder inside every topic', () => {
    const size = (n: number) =>
      awakeStage(`awake-${n}`)!.searches.reduce((sum, { floors, cols }) => sum + floors * cols, 0);
    expect(size(1)).toBeLessThan(size(2));
    expect(size(4)).toBeLessThan(size(5));
    expect(size(5)).toBeLessThan(size(6));
    expect(size(10)).toBeLessThan(size(11));
    expect(size(11)).toBeLessThan(size(12));
  });

  const houses = (stage: number, count = 40) => {
    const random = seeded(stage * 7 + 3);
    return awakeStage(`awake-${stage}`)!.searches.flatMap((rules) =>
      Array.from({ length: count }, () => ({ rules, search: openSearch(rules, random) })),
    );
  };

  it('level 15: in a house of twins only the place of the window counts', () => {
    for (const { search, rules } of houses(15)) {
      const { residents, questions, placed, floors, cols } = search;
      expect(placed).toBe(true);
      for (const one of residents) expect(one.places).toEqual(placesOf(one.id, floors, cols));
      if (rules.features.length) continue;
      const looks = residents.map(({ animal, hat, glasses, pyjamas, thing }) =>
        [animal, hat, glasses, pyjamas, thing].join(),
      );
      expect(new Set(looks).size).toBe(1);
      expect(questions.every(({ kind }) => kind === 'place')).toBe(true);
    }
  });

  it('level 16: a question of two cards is worth it, for single cards need more questions', () => {
    for (const { search } of houses(16, 15)) {
      const { residents, questions } = search;
      const two = cleverNeeds(residents, asksOf(search))!;
      expect(cleverNeeds(residents, questions) ?? Infinity).toBeGreaterThan(two);
    }
  });

  it('level 17: every number has two digits, and both of them matter', () => {
    for (const { search } of houses(17)) {
      for (const { n } of search.residents) expect(n).toBeGreaterThanOrEqual(10);
      const inside = search.questions.filter(({ kind }) => kind === 'inside');
      expect(inside).toHaveLength(2);
      for (const question of inside) {
        const yes = search.residents.filter((one) => saysYes(one, question)).length;
        expect(yes).toBeGreaterThan(0);
        expect(yes).toBeLessThan(search.residents.length);
      }
    }
  });

  it('level 19: many letters find everybody, but not just any', () => {
    for (const { search } of houses(19)) {
      const { residents, questions, letter, goal } = search;
      expect(goal).toBe(letter);
      const share = lettersOf(residents, questions, letter) / choices(questions.length, letter);
      expect(share).toBeGreaterThanOrEqual(0.3);
      expect(share).toBeLessThanOrEqual(0.75);
      expect(alike(residents, questions)).toBe(0);
    }
  });

  it('level 20: half of the biggest number is a poor question, the middle of all is a good one', () => {
    for (const { search, rules } of houses(20)) {
      const { residents, to, by } = search;
      const count = residents.length;
      expect(worstLeft(residents, { kind: 'over', n: to / 2 })).toBeGreaterThanOrEqual(count * 0.7);
      const best = Math.min(...asksOf(search).map((question) => worstLeft(residents, question)));
      expect(best).toBe(Math.ceil(count / 2));
      expect(residents.every(({ n }) => n % by === 0)).toBe(true);
      // A number of three digits at most: more do not fit on the sill.
      expect(rules.to).toBeLessThan(1000);
      const ids = asksOf(search).map(questionId);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});
