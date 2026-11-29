import type { LessonPlan } from './formats';

/** A practice level's id: its lesson's id and its place in the lesson, `zr2-31-2`. */
export type StepId = `zr2-${number}-${number}`;

/** A practice level's name in each of the app's languages; German follows the book's words. */
export type StepTitle = Readonly<Record<'en' | 'de' | 'es' | 'fr', string>>;

/**
 * A practice level inside a lesson: one or two kinds of exercise from the lesson's book pages,
 * like "7 × 2 = □" on its own before "□ × 2 = 14". A lesson's practice levels come first on the
 * book page, in book order, and the lesson itself follows them as the mix of everything.
 *
 * A practice level asks what its lesson may ask (`lessonKnowledge` of the lesson, unless its
 * plan says otherwise), and the specs check it the same way as a lesson.
 */
export interface LessonStep {
  /** `<lesson id>-<n>`, numbered from 1 in book order. Saved progress uses it: never change it. */
  readonly id: StepId;
  /** The book pages of these exercises, inside the lesson's own: "31" or "31–32". */
  readonly pages: string;
  /** A typical question in the castle's English form, shown on the card. */
  readonly example: string;
  readonly title: StepTitle;
  readonly plan: LessonPlan;
}

/** The lesson a practice level belongs to: `zr2-31-2` → `zr2-31`. */
export function stepLesson(id: StepId): string {
  return id.slice(0, id.lastIndexOf('-'));
}
