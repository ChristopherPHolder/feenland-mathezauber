import { Difficulty, PracticeConfig, Question, questionPool, STAGE_QUESTIONS } from './practice';
import { lessonRound } from './schoolbook/lesson-plans';

/** A castle battle's questions: from the level's skill pool, or from the school book's lesson. */
export function createRound(
  config: PracticeConfig,
  difficulty: Difficulty,
  random = Math.random,
): readonly Question[] {
  if (config.lesson) return lessonRound(config.lesson, difficulty, random);
  const pool = [...questionPool(config, difficulty)];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }
  return pool.slice(0, STAGE_QUESTIONS);
}
