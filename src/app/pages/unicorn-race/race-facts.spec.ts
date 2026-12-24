import { describe, expect, it } from 'vite-plus/test';
import {
  EVERY_CHART_FACT,
  levelForFact,
  levelForFacts,
  PLUS_LEVELS,
} from '../../core/facts/fact-levels';
import { factKey } from '../../core/facts/fact-key';
import { practiceConfig, questionPool } from '../../core/practice';
import { seeded } from '../../core/random';
import { raceQuestion, raceStage } from './race-questions';

/** Here because core may not look into the race: every star must be one a level can light. */
describe('the level that practises a fact', () => {
  const asks = new Map(
    Object.values(PLUS_LEVELS).map((id) => {
      const random = seeded(4);
      const draw = () => factKey(raceQuestion(raceStage(id)!.skill, random).text);
      return [id as string, new Set(Array.from({ length: 6000 }, draw))];
    }),
  );
  it('exists for every star of the chart, and asks that fact', () => {
    for (const key of EVERY_CHART_FACT) {
      const id = levelForFact(key);
      expect(id, key).toBeDefined();
      const castle = practiceConfig(id);
      const keys = castle
        ? new Set(questionPool(castle, 'medium').map((question) => factKey(question.text)))
        : asks.get(id!)!;
      expect(keys.has(key), `${key} in ${id}`).toBe(true);
    }
  });
  it('is the table itself, not a mix of tables', () => {
    expect(practiceConfig(levelForFact('7×9'))?.rows).toHaveLength(1);
  });
  it('can be one stop for several facts', () => {
    expect(levelForFacts(['7×8', '3×7', '6×7', '13−6'])).toMatchObject({
      id: levelForFact('7×7'),
      facts: 3,
    });
    expect(levelForFacts([])).toBeUndefined();
  });
});
