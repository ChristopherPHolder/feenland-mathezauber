import type { Chapter, Level, World } from '../catalog';
import { bookChapters } from '../schoolbook/book-stops';
import { lessonById } from '../schoolbook/syllabus';

export interface PickableLevel {
  readonly level: Level;
  readonly chapter: Chapter;
  /** School-book pages, when picked from the book. */
  readonly pages?: string;
}

/** Levels a grown-up can pick from, together: a chapter of the school book or a game. */
export interface PickSource {
  /** `book-3`, or the game's id. */
  readonly id: string;
  /** The book chapter's number; undefined for a game. */
  readonly bookChapter?: number;
  readonly chapter: Chapter;
  readonly levels: readonly PickableLevel[];
}

/**
 * Everything a grown-up can pick for "Practise this week": the school book chapter by chapter
 * (its lessons and the other games' levels for its pages, but not every small practice level of a
 * lesson), then every game. The castle's waves and the magic walls are one level each with a path
 * of their own, so there is nothing to pick in them.
 */
export function pickSources(catalog: readonly World[]): readonly PickSource[] {
  const pickable = ({ format, playtest }: Level) =>
    !playtest && format !== 'fairy-defense' && format !== 'number-wall';
  const chapters = catalog.flatMap((world) => world.chapters);
  const found = new Map(
    chapters.flatMap((chapter) =>
      chapter.levels.filter(pickable).map((level) => [level.id, { level, chapter }] as const),
    ),
  );
  const school = catalog.find((world) => world.id === 'school')?.chapters[0];
  const book = school
    ? [...bookChapters(catalog)].map(([number, stops]) => ({
        id: `book-${number}`,
        bookChapter: number,
        chapter: school,
        levels: stops.flatMap((stop) => {
          if (stop.query || lessonById(stop.id)?.lesson) return [];
          const level = found.get(stop.id.replace(/^zr2-link-/, ''));
          return level ? [{ ...level, pages: stop.pages }] : [];
        }),
      }))
    : [];
  const games = chapters
    .filter((chapter) => chapter !== school)
    .map((chapter) => ({
      id: chapter.id,
      chapter,
      levels: chapter.levels.filter(pickable).map((level) => ({ level, chapter })),
    }));
  return [...book, ...games].filter((source) => source.levels.length > 0);
}
