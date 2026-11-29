import { findLevel, World } from '../catalog';
import { chapterLinks, wallLevelOf } from './book-links';
import { lessonGameLink, suggestedGame } from './lesson-games';
import { playableLessons } from './schoolbook';
import { firstPage } from './syllabus';

/** Ten chapters, each ending with a Mathe-Check, and "Fit für die 3. Klasse". */
const BOOK_CHAPTERS = 11;

/**
 * One card of the school book: a lesson in the game its card suggests, or another game's level
 * that practises the chapter's pages. The book page shows them chapter by chapter in this order,
 * and a child playing from the book goes on to the next stop of the chapter.
 */
export interface BookStop {
  /** The card's element id on the book page: the lesson id, or `zr2-link-<level id>`. */
  readonly id: string;
  /** 1 to 10, or 11 for "Fit für die 3. Klasse". */
  readonly chapter: number;
  readonly pages: string;
  /** Where the card plays, as router commands. */
  readonly link: readonly string[];
  /** Magic walls opens one of its levels with `?level=n`. */
  readonly query: Readonly<Record<string, number>> | null;
  /** The book page the stop is filed at (a lesson's comes after its practice levels). */
  readonly bookPage: number;
}

/**
 * Every chapter's stops in book order: the lessons and the other games' levels side by side,
 * sorted by book page (a lesson goes before a game for the same page, and after its practice
 * levels). Links to levels
 * the catalog does not have are left out, as the book page leaves them out.
 */
export function bookChapters(catalog: readonly World[]): ReadonlyMap<number, readonly BookStop[]> {
  const chapters = new Map<number, BookStop[]>();
  const add = (stop: BookStop) => {
    const stops = chapters.get(stop.chapter) ?? [];
    stops.push(stop);
    chapters.set(stop.chapter, stops);
  };
  for (const lesson of playableLessons)
    add({
      id: lesson.id,
      chapter: lesson.chapter,
      pages: lesson.pages,
      link: lessonGameLink(lesson.id, suggestedGame(lesson.id)),
      query: null,
      bookPage: lesson.bookPage,
    });
  for (let chapter = 1; chapter <= BOOK_CHAPTERS; chapter++)
    for (const link of chapterLinks(chapter)) {
      const wall = wallLevelOf(link.levelId);
      const levelId = wall === undefined ? link.levelId : 'number-wall';
      if (!findLevel(catalog, levelId)) continue;
      add({
        id: `zr2-link-${link.levelId}`,
        chapter,
        pages: link.pages,
        link: ['/adventure', levelId],
        query: wall === undefined ? null : { level: wall },
        bookPage: firstPage(link.pages),
      });
    }
  for (const stops of chapters.values()) stops.sort((a, b) => a.bookPage - b.bookPage);
  return new Map([...chapters].sort(([a], [b]) => a - b));
}
