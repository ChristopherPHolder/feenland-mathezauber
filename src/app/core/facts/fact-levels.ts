import { practiceLevels, questionPool } from '../practice';
import { CHART_FACTS, FACT_SIGNS, factKey, isChartFact } from './fact-key';

/** The race's tracks that ask plus facts: the castle hides a number instead, which is minus. */
export const PLUS_LEVELS = {
  toTen: 'unicorn-race-1',
  acrossTen: 'unicorn-race-17',
  toTwenty: 'unicorn-race-3',
} as const;

let castle: ReadonlyMap<string, readonly string[]> | undefined;

/** The chart facts each castle stage asks at its middle difficulty, worked out once. */
function castleFacts(): ReadonlyMap<string, readonly string[]> {
  castle ??= new Map(
    practiceLevels.flatMap(({ id, practice }) => {
      // The mixed stages and the ones to 100 ask too many other sums to practise one fact.
      if (!practice || practice.skill === 'mixed' || practice.skill === 'timesSharing') return [];
      const table = practice.skill === 'times' || practice.skill === 'division';
      if (!table && practice.max > 20) return [];
      const keys = questionPool(practice, 'medium').map((question) => factKey(question.text));
      return [[id, [...new Set(keys)].filter(isChartFact)] as const];
    }),
  );
  return castle;
}

/** The level that practises a chart fact most: the one that asks the fewest others beside it. */
export function levelForFact(key: string): string | undefined {
  if (CHART_FACTS['+'].has(key)) {
    const [a, b] = key.split('+').map(Number);
    if (a + b <= 10) return PLUS_LEVELS.toTen;
    return b < 10 ? PLUS_LEVELS.acrossTen : PLUS_LEVELS.toTwenty;
  }
  let best: string | undefined;
  let fewest = Infinity;
  for (const [level, facts] of castleFacts())
    if (facts.length < fewest && facts.includes(key)) {
      best = level;
      fewest = facts.length;
    }
  return best;
}

/** The level that asks the most of these facts, and how many: one stop for several of them. */
export function levelForFacts(keys: readonly string[]): { id: string; facts: number } | undefined {
  const counts = new Map<string, number>();
  const count = (id: string) => counts.set(id, (counts.get(id) ?? 0) + 1);
  for (const key of keys) {
    if (CHART_FACTS['+'].has(key)) count(levelForFact(key)!);
    else for (const [id, facts] of castleFacts()) if (facts.includes(key)) count(id);
  }
  const [best] = [...counts].sort(([, a], [, b]) => b - a);
  return best && { id: best[0], facts: best[1] };
}

export const EVERY_CHART_FACT: readonly string[] = FACT_SIGNS.flatMap((sign) => [
  ...CHART_FACTS[sign],
]);
