import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { cleverNeeds, worstLeft } from './awake-house';
import { TOTAL_STAGES } from './awake-levels';
import { awakeStage, awakeStages, dialQuestions, openSearch } from './awake-stages';

const HOUSES = 12;

describe('the houses of Who Is Still Awake?', () => {
  it('has a stage for every card in the catalog', () => {
    expect(awakeStages.map(({ stage }) => stage)).toEqual(
      Array.from({ length: TOTAL_STAGES }, (_, n) => n + 1),
    );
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
          const all = search.dial ? dialQuestions(search.to) : questions;
          const needs = cleverNeeds(residents, all)!;
          // Whoever halves well reaches the goal even with bad luck.
          expect(goal).toBe(needs + rules.spare);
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
      awakeStages[n - 1]!.searches.reduce((sum, { floors, cols }) => sum + floors * cols, 0);
    expect(size(1)).toBeLessThan(size(2));
    expect(size(4)).toBeLessThan(size(5));
    expect(size(5)).toBeLessThan(size(6));
    expect(size(10)).toBeLessThan(size(11));
    expect(size(11)).toBeLessThan(size(12));
  });
});
