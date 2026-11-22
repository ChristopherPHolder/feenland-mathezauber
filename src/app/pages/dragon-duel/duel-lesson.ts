import { lessonChoices, lessonQuestions } from '../../core/schoolbook/lesson-games';
import { playableLessons } from '../../core/schoolbook/schoolbook';
import type { Lesson } from '../../core/schoolbook/syllabus';
import { Asker, Sprite, SPRITES } from './duel';
import { duelQuestion, sumKey } from './duel-questions';

/**
 * A Zahlenreise 2 lesson played as a duel: the sprite asks the lesson's own questions, so the
 * duel keeps to what the class has learnt by the lesson's page.
 */

/** A lesson sprite's energy: about fifteen right answers, two to three minutes of book sums. */
export const LESSON_ENERGY = 40;
/** Book questions take longer to read than a duel's sums, so the charge waits longer. */
const LESSON_SLOW = 1.4;
const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
/** The sprites a lesson can meet: the boss stays the duels' own finale. */
const FOES = SPRITES.filter((sprite) => !sprite.boss);

/** The lesson, when the id is one that can be played. */
export function playableLesson(id: string | null | undefined): Lesson | undefined {
  return playableLessons.find((lesson) => lesson.id === id);
}

/** The lesson after this one in the book, to play next. */
export function nextLesson(id: string): Lesson | undefined {
  const index = playableLessons.findIndex((lesson) => lesson.id === id);
  return index >= 0 ? playableLessons[index + 1] : undefined;
}

/**
 * The sprite a lesson meets: a new one each chapter, through the meadow, the sky and the night,
 * with ordinary energy. Its sums start at the lesson's usual (medium) round and climb to the
 * hard formats or ease off to the easy ones as the child answers.
 */
export function lessonSprite(lesson: Lesson): Sprite {
  const foe = FOES[(lesson.chapter - 1) % FOES.length]!;
  return {
    ...foe,
    example: lesson.example,
    energy: LESSON_ENERGY,
    slow: LESSON_SLOW,
    tier: 1,
    boss: false,
  };
}

/**
 * The lesson's questions, drawn as the duel needs them: none twice until the lesson has run out
 * of new ones, and then never one of the last two. The tier picks the round's difficulty.
 */
export function lessonAsker(id: string): Asker {
  const asked = new Set<string>();
  return (tier, random, avoid) => {
    const fresh = (difficulty: (typeof DIFFICULTIES)[number]) =>
      lessonQuestions(id, difficulty, random).find(
        (question) => !asked.has(sumKey(question.text)) && !avoid.includes(sumKey(question.text)),
      );
    let question = fresh(DIFFICULTIES[tier]) ?? fresh('hard');
    if (!question) {
      // Every question has come up: start over, only never the last two.
      asked.clear();
      const last = avoid.slice(-2);
      const round = lessonQuestions(id, DIFFICULTIES[tier], random);
      question = round.find((entry) => !last.includes(sumKey(entry.text))) ?? round[0];
    }
    if (!question) return duelQuestion('mixed', tier, random, avoid);
    const key = sumKey(question.text);
    asked.add(key);
    return {
      text: question.text,
      answer: question.answer,
      key,
      tier,
      choices: lessonChoices(question.answer, random),
    };
  };
}
