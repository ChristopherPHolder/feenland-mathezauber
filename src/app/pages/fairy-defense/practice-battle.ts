import {
  Difficulty,
  PracticeConfig,
  questionPool,
  Question,
  STAGE_QUESTIONS,
} from '../../core/practice';
import { createRound } from '../../core/practice-round';
import { factKey } from '../../core/facts/fact-key';
import type { Battle } from './battle';
import { shuffle, spellChoices } from './spell-choices';

/** Tricky facts that come back in one round, at most. */
export const TRICKY_PER_ROUND = 4;

/**
 * The questions of this stage and difficulty that ask a tricky fact (by `factKey`), in the
 * order of `due`. A school-book lesson draws its own questions, so none come back there.
 */
export function trickyQuestions(
  config: PracticeConfig,
  difficulty: Difficulty,
  due: readonly string[],
): readonly Question[] {
  if (config.lesson || !due.length) return [];
  const asks = new Map<string, Question>();
  for (const question of questionPool(config, difficulty)) {
    const key = factKey(question.text);
    if (!asks.has(key)) asks.set(key, question);
  }
  return due.map((key) => asks.get(key)).filter((question) => question !== undefined);
}

/**
 * One round of a castle stage. Tricky facts that are due (`tricky`, see `trickyQuestions`) are
 * part of it; the rest is drawn fresh, and the order is shuffled.
 */
export function practiceBattle(
  config: PracticeConfig,
  difficulty: Difficulty,
  tricky: readonly Question[] = [],
  random: () => number = Math.random,
): Battle {
  const returning = tricky.slice(0, TRICKY_PER_ROUND);
  const fresh = createRound(config, difficulty, random).filter(
    (question) => !returning.some((back) => back.text === question.text),
  );
  const questions = shuffle([...returning, ...fresh].slice(0, STAGE_QUESTIONS), random);
  return {
    wave: {
      number: config.stage,
      boss: false,
      assistance: difficulty === 'easy' ? 'guided' : 'independent',
      spells: [],
      encores: true,
      range: config.max,
      encounters: questions.map((question, index) => ({
        energy: 0,
        appearance: ['monster-red', 'monster-blue', 'monster-green', 'monster-purple'][index % 4],
        question,
        choices: spellChoices(question, config.max, random),
      })),
    },
    encounter: 0,
    hearts: 3,
    mistakes: 0,
    attempts: 0,
    hintVisible: difficulty === 'easy',
    helpUsed: difficulty === 'easy',
    independent: [],
    clean: [],
    phase: 'ready',
    spell: null,
    damaged: false,
    gems: 0,
    streak: 0,
    lightning: 0,
  };
}

/** Keep campaign encounters, bosses and progress while replacing their maths. */
export function withCampaignMath(
  battle: Battle,
  max: 20 | 30 | 100,
  difficulty: Difficulty,
  random: () => number = Math.random,
): Battle {
  const addition = createRound(
    { stage: 0, skill: 'crossing', max, example: '' },
    difficulty,
    random,
  );
  const subtraction = createRound(
    {
      stage: 0,
      skill: difficulty === 'hard' ? 'startingNumber' : 'subtractionSkill',
      max,
      example: '',
    },
    difficulty,
    random,
  );
  return {
    ...battle,
    wave: {
      ...battle.wave,
      range: max,
      encounters: battle.wave.encounters.map((encounter, index) => {
        const question =
          index % 2 === 0 ? addition[Math.floor(index / 2)]! : subtraction[Math.floor(index / 2)]!;
        return { ...encounter, question, choices: spellChoices(question, max, random) };
      }),
    },
  };
}
