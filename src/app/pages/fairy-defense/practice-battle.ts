import {
  createRound,
  Difficulty,
  PracticeConfig,
  questionPool,
  Question,
  STAGE_QUESTIONS,
} from '../../core/practice';
import type { Battle } from './battle';
import { shuffle, spellChoices } from './spell-choices';

/** Facts missed last time that open the next round of the same stage, at most. */
export const TRICKY_PER_ROUND = 4;

/**
 * One round of a castle stage. Facts the child missed last time (`tricky`, by question text) are
 * part of it when this difficulty has them; the rest is drawn fresh, and the order is shuffled.
 */
export function practiceBattle(
  config: PracticeConfig,
  difficulty: Difficulty,
  tricky: readonly string[] = [],
  random: () => number = Math.random,
): Battle {
  // A school-book lesson draws its own questions, so only castle stages bring facts back.
  const pool = config.lesson ? [] : questionPool(config, difficulty);
  const returning = tricky
    .map((text) => pool.find((question) => question.text === text))
    .filter((question): question is Question => !!question)
    .slice(0, TRICKY_PER_ROUND);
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
  max: 30 | 100,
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
