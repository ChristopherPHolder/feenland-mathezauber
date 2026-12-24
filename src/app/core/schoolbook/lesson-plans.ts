import type { Difficulty, Question } from '../practice';
import { chapter1 } from './chapters/chapter-01';
import { chapter1Steps } from './chapters/chapter-01-steps';
import { chapter2 } from './chapters/chapter-02';
import { chapter2Steps } from './chapters/chapter-02-steps';
import { chapter3 } from './chapters/chapter-03';
import { chapter3Steps } from './chapters/chapter-03-steps';
import { chapter4 } from './chapters/chapter-04';
import { chapter4Steps } from './chapters/chapter-04-steps';
import { chapter5 } from './chapters/chapter-05';
import { chapter5Steps } from './chapters/chapter-05-steps';
import { chapter6 } from './chapters/chapter-06';
import { chapter6Steps } from './chapters/chapter-06-steps';
import { chapter7 } from './chapters/chapter-07';
import { chapter7Steps } from './chapters/chapter-07-steps';
import { chapter8 } from './chapters/chapter-08';
import { chapter8Steps } from './chapters/chapter-08-steps';
import { chapter9 } from './chapters/chapter-09';
import { chapter9Steps } from './chapters/chapter-09-steps';
import { chapter10 } from './chapters/chapter-10';
import { chapter10Steps } from './chapters/chapter-10-steps';
import { chapter11 } from './chapters/chapter-11';
import { chapter11Steps } from './chapters/chapter-11-steps';
import { drawRound, LessonPlan, Random } from './formats';
import { Knowledge, knowledgeAt } from './knowledge';
import type { Lesson } from './syllabus';

/**
 * What every lesson and practice level asks. Only the games that ask the questions import this:
 * the menus, the routes and the catalog work from `syllabus.ts` and `schoolbook.ts`, so the
 * plans (about 100 kB) are not in the start download.
 */
const plans: Readonly<Record<string, LessonPlan>> = {
  ...chapter1,
  ...chapter2,
  ...chapter3,
  ...chapter4,
  ...chapter5,
  ...chapter6,
  ...chapter7,
  ...chapter8,
  ...chapter9,
  ...chapter10,
  ...chapter11,
  ...chapter1Steps,
  ...chapter2Steps,
  ...chapter3Steps,
  ...chapter4Steps,
  ...chapter5Steps,
  ...chapter6Steps,
  ...chapter7Steps,
  ...chapter8Steps,
  ...chapter9Steps,
  ...chapter10Steps,
  ...chapter11Steps,
};

/** The lesson's question plan, once its chapter has one. */
export function lessonPlan(id: string): LessonPlan | undefined {
  return plans[id];
}

/**
 * What a lesson may ask: everything taught up to its page, adjusted by its plan. A practice
 * level asks what its lesson asks, unless its own plan adjusts it.
 */
export function lessonKnowledge(lesson: Lesson): Knowledge {
  const known = knowledgeAt(lesson.page);
  const adjust =
    lessonPlan(lesson.id)?.knowledge ??
    (lesson.lesson ? lessonPlan(lesson.lesson)?.knowledge : undefined);
  return adjust?.(known) ?? known;
}

/** Questions in a school-book battle: the castle's usual ten. */
export const LESSON_QUESTIONS = 10;

/** A battle's questions for a lesson, drawn fresh every time. */
export function lessonRound(
  id: string,
  difficulty: Difficulty,
  random: Random = Math.random,
): readonly Question[] {
  const plan = plans[id];
  return plan ? drawRound(plan, difficulty, LESSON_QUESTIONS, random) : [];
}
