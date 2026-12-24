import type { Level } from '../catalog';
import type { SchoolbookKey } from '../messages/schoolbook-en';
import { lessons } from './syllabus';

/**
 * The lessons as castle levels, one topic per chapter. They play in the castle, which asks the
 * lesson for its questions instead of its own skill pools.
 */
export const schoolbookLevels: readonly Level[] = lessons.map((lesson, index) => ({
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
