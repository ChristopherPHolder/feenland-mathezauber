import { describe, expect, it } from 'vite-plus/test';
import type { Random } from './formats';
import { lessonKnowledge, lessonPlan, lessonRound, LESSON_QUESTIONS } from './lesson-plans';
import { lessonSteps } from './step-list';
import { beyond, isTrue, solutions } from './statement';
import { bookLessonList, firstPage, lastPage, lessons } from './syllabus';
import { locales } from '../messages';
import { translations } from '../messages/all';

/** Each chapter's book pages, from the page after the last Mathe-Check to its own. */
const CHAPTER_PAGES = [
  [7, 21],
  [22, 41],
  [42, 68],
  [69, 84],
  [85, 116],
  [117, 134],
  [135, 150],
  [151, 165],
  [166, 180],
  [181, 197],
  [198, 203],
] as const;

/** Practice levels need this many different questions at least, so they never feel the same. */
const STEP_DISTINCT = 30;

/** A repeatable random sequence (mulberry32). */
function seeded(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('the Zahlenreise 2 syllabus', () => {
  it('lists every lesson once, in book order', () => {
    const ids = lessons.map((lesson) => lesson.id);
    expect(new Set(ids).size).toBe(ids.length);
    const pages = bookLessonList.map((lesson) => lesson.page);
    expect(pages).toEqual([...pages].sort((a, b) => a - b));
    for (const lesson of bookLessonList) expect(lesson.id).toBe(`zr2-${lesson.page}`);
  });

  it('has questions for every lesson and practice level', () => {
    expect(lessons.filter((lesson) => !lessonPlan(lesson.id)).map((lesson) => lesson.id)).toEqual(
      [],
    );
  });

  it('has five levels for every lesson of the book', () => {
    expect(lessons.length).toBeGreaterThanOrEqual(5 * bookLessonList.length);
  });

  it('numbers each lesson’s practice levels from 1, in book order, before the lesson', () => {
    for (const lesson of bookLessonList) {
      const steps = lessons.filter((entry) => entry.lesson === lesson.id);
      expect(
        steps.map((step) => step.id),
        lesson.id,
      ).toEqual(steps.map((_, index) => `${lesson.id}-${index + 1}`));
      const pages = steps.map((step) => step.bookPage);
      expect(pages, lesson.id).toEqual([...pages].sort((a, b) => a - b));
      const index = lessons.findIndex((entry) => entry.id === lesson.id);
      expect(lessons.slice(index - steps.length, index), lesson.id).toEqual(steps);
    }
  });

  it('files every practice level at its lesson’s chapter pages', () => {
    for (const step of lessons.filter((entry) => entry.lesson)) {
      const [from, to] = CHAPTER_PAGES[step.chapter - 1]!;
      expect(firstPage(step.pages), step.id).toBeGreaterThanOrEqual(from);
      expect(lastPage(step.pages), step.id).toBeLessThanOrEqual(to);
    }
  });

  it('names every practice level in every language', () => {
    for (const step of lessonSteps)
      for (const locale of locales) {
        const title = translations[locale][step.id];
        expect(title?.trim(), `${step.id} ${locale}`).toBeTruthy();
      }
  });

  it('shows a true example on every lesson card', () => {
    for (const lesson of lessons) {
      const [answer] = solutions(lesson.example, 1000);
      expect(answer, lesson.example).toBeDefined();
    }
  });
});

// Every playable lesson is checked the same way: many questions, each one true, with exactly one
// answer, and asking nothing the class has not learnt by the lesson's page.
describe.each(lessons.map((lesson) => [lesson.id, lesson] as const))('lesson %s', (id, lesson) => {
  const plan = lessonPlan(id)!;
  const known = lessonKnowledge(lesson);
  const random = seeded(lesson.page * 7919);
  const drawn = plan.formats.map((entry) => {
    const texts = new Map<string, number>();
    for (let i = 0; i < 400; i++) {
      const question = entry.make(random);
      if (question) texts.set(question.text, question.answer);
    }
    return texts;
  });

  it('can ask every one of its kinds of question', () => {
    drawn.forEach((texts, index) => expect(texts.size, `format ${index}`).toBeGreaterThan(0));
  });

  it('asks only true questions with a whole-number answer', () => {
    for (const texts of drawn)
      for (const [text, answer] of texts) {
        expect(Number.isInteger(answer) && answer >= 0, `${text} → ${answer}`).toBe(true);
        expect(isTrue(text, answer), `${text} → ${answer}`).toBe(true);
      }
  });

  it('asks only what the class has learnt by this page', () => {
    for (const texts of drawn)
      for (const [text, answer] of texts)
        expect(beyond(text, answer, known), `${text} → ${answer}`).toEqual([]);
  });

  it('has exactly one right answer', () => {
    const limit = Math.max(100, known.max);
    for (const texts of drawn)
      for (const [text, answer] of [...texts].slice(0, 25))
        expect(solutions(text, limit), text).toEqual([answer]);
  });

  it(`has at least ${plan.distinct} different questions`, () => {
    const all = new Set(drawn.flatMap((texts) => [...texts.keys()]));
    expect(all.size).toBeGreaterThanOrEqual(plan.distinct);
    if (lesson.lesson) expect(plan.distinct).toBeGreaterThanOrEqual(STEP_DISTINCT);
  });

  it('fills a battle with different questions at every difficulty', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      const round = lessonRound(id, difficulty, seeded(lesson.page + difficulty.length));
      expect(round).toHaveLength(LESSON_QUESTIONS);
      expect(new Set(round.map((question) => question.text)).size).toBe(LESSON_QUESTIONS);
    }
  });
});
