import type { Level } from '../catalog';
import type { Difficulty, Question } from '../practice';
import { chapter1 } from './chapters/chapter-01';
import { chapter2 } from './chapters/chapter-02';
import { chapter3 } from './chapters/chapter-03';
import { chapter4 } from './chapters/chapter-04';
import { chapter5 } from './chapters/chapter-05';
import { chapter6 } from './chapters/chapter-06';
import { chapter7 } from './chapters/chapter-07';
import { chapter8 } from './chapters/chapter-08';
import { chapter9 } from './chapters/chapter-09';
import { chapter10 } from './chapters/chapter-10';
import { chapter11 } from './chapters/chapter-11';
import { drawRound, LessonPlan, Random } from './formats';
import { Knowledge, knowledgeAt } from './knowledge';
import { lessonSteps } from './step-registry';
import { Lesson, lessons } from './syllabus';
import type { SchoolbookKey } from '../messages/schoolbook-en';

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
  ...Object.fromEntries(lessonSteps.map((step) => [step.id, step.plan])),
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

/** Lessons that can be played, in book order. */
export const playableLessons: readonly Lesson[] = lessons.filter((lesson) => plans[lesson.id]);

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

/**
 * The lessons as castle levels, one topic per chapter. They play in the castle, which asks the
 * lesson for its questions instead of its own skill pools.
 */
export const schoolbookLevels: readonly Level[] = playableLessons.map((lesson, index) => ({
  id: lesson.id,
  title: lesson.title,
  description: 'zahlenreiseChapterHelp',
  skills: ['schoolbook'],
  format: 'math-practice',
  group: `zrChapter${lesson.chapter}` as SchoolbookKey,
  pages: lesson.pages,
  bookPage: lesson.bookPage,
  practice: {
    id: lesson.id,
    stage: index + 1,
    skill: 'mixed',
    max: lesson.max === 20 ? 20 : 100,
    example: lesson.example,
    title: lesson.title,
    lesson: lesson.id,
  },
}));
