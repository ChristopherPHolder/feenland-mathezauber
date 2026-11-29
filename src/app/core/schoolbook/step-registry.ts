import { chapter1Steps } from './chapters/chapter-01-steps';
import { chapter2Steps } from './chapters/chapter-02-steps';
import { chapter3Steps } from './chapters/chapter-03-steps';
import { chapter4Steps } from './chapters/chapter-04-steps';
import { chapter5Steps } from './chapters/chapter-05-steps';
import { chapter6Steps } from './chapters/chapter-06-steps';
import { chapter7Steps } from './chapters/chapter-07-steps';
import { chapter8Steps } from './chapters/chapter-08-steps';
import { chapter9Steps } from './chapters/chapter-09-steps';
import { chapter10Steps } from './chapters/chapter-10-steps';
import { chapter11Steps } from './chapters/chapter-11-steps';
import type { LessonStep, StepId, StepTitle } from './steps';

/** Every lesson's practice levels, chapter by chapter. */
export const lessonSteps: readonly LessonStep[] = [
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
];

/** The practice levels' names in one language, keyed by their ids, for the messages. */
export function stepTitles(locale: keyof StepTitle): Readonly<Record<StepId, string>> {
  return Object.fromEntries(lessonSteps.map((step) => [step.id, step.title[locale]])) as Record<
    StepId,
    string
  >;
}
