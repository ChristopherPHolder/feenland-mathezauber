import type { SchoolbookKey } from '../messages/schoolbook-en';
import { lessonSteps } from './step-registry';
import { LessonStep, stepLesson } from './steps';

/**
 * Zahlenreise 2 (Veritas), the class's maths book, lesson by lesson. Teil 1 runs from page 7 to
 * 100, Teil 2 from page 111 to 203. Each chapter ends with a Mathe-Check, so a chapter here is
 * everything up to and including one Mathe-Check, and the last one is "Fit für die 3. Klasse".
 *
 * A lesson covers one topic of the book's table of contents (sometimes two or three pages that
 * belong together). Its id is `zr2-<first page>`: saved progress uses it, so never change it.
 * Pages without sums to work out (shapes, mazes, symmetry, charts, word problems to discuss)
 * are not lessons here; docs/schoolbook.md lists them with the games that practise them.
 *
 * Every lesson starts with practice levels (`steps.ts`): one or two kinds of the lesson's
 * exercises each, in book order. The lesson itself comes after them and mixes them all.
 */
export interface Lesson {
  readonly id: string;
  /** The lesson's first book page. Everything taught up to this page may be asked. */
  readonly page: number;
  /** The pages as the book numbers them: "31–32". */
  readonly pages: string;
  /** 1 to 10, the Mathe-Check that ends the chapter; 11 is "Fit für die 3. Klasse". */
  readonly chapter: number;
  readonly title: SchoolbookKey;
  /** A typical question, shown on the lesson's card. */
  readonly example: string;
  /** The biggest number the lesson reaches, for the card. */
  readonly max: 20 | 100 | 1000;
  /** A practice level's lesson; a lesson has none. */
  readonly lesson?: string;
  /**
   * Where the card goes on the book page, by book page: a practice level at its first page, a
   * lesson after its practice levels (at its last page, or the last practice level's page).
   */
  readonly bookPage: number;
}

/** The first page of "31–32", or of "46, 156". */
export function firstPage(pages: string): number {
  return Number.parseInt(pages, 10);
}

/** The last page of "31–32" (32), or of "46" (46). */
export function lastPage(pages: string): number {
  return Number.parseInt(pages.split(/[–,]/).at(-1)!.trim(), 10);
}

const lesson = (
  page: number,
  pages: string,
  chapter: number,
  example: string,
  max: 20 | 100 | 1000 = 100,
): Lesson => ({
  id: `zr2-${page}`,
  page,
  pages,
  chapter,
  title: `zr${page}` as SchoolbookKey,
  example,
  max,
  bookPage: firstPage(pages),
});

const bookLessons: readonly Lesson[] = [
  // Chapter 1, pages 7–21: back to numbers to 20, then the tens to 100.
  lesson(8, '7–8', 1, '6 + □ = 9', 20),
  lesson(9, '9–10', 1, '13 + 4 = □', 20),
  lesson(13, '12–13', 1, '12 kg + 5 kg = □ kg', 20),
  lesson(14, '14–15', 1, '8 + □ = 13', 20),
  lesson(16, '16', 1, '15 − □ = 7', 20),
  lesson(18, '18', 1, '40, 50, 60, □'),
  lesson(19, '19', 1, '4 T 6 O = □'),
  lesson(21, '21', 1, '17 − □ = 9'),
  // Chapter 2, pages 22–41: missing numbers, comparing, first times sums, ×2, whole tens.
  lesson(22, '22', 2, '14 − □ = 8', 20),
  lesson(23, '23–25', 2, '12 < □ < 14', 20),
  lesson(26, '26–30', 2, '4 + 4 + 4 = □ × 4', 20),
  lesson(31, '31–32', 2, '7 × 2 = □', 20),
  lesson(33, '33', 2, '37 = □ T 7 O'),
  lesson(34, '34–37', 2, '30 + 40 = □'),
  lesson(39, '38–39', 2, '50 € − 20 € = □ €'),
  lesson(41, '41', 2, '5 × 2 = □'),
  // Chapter 3, pages 42–68: ×10, tens and ones, the hundred square, ×5, lengths.
  lesson(42, '42–44', 3, '6 × 10 = □'),
  lesson(45, '45–46', 3, '5 T 3 O = □'),
  lesson(47, '47–48', 3, '47 + 10 = □'),
  lesson(49, '49–50', 3, '46 − 6 = □'),
  lesson(60, '60', 3, '8 × 5 = □'),
  lesson(61, '61–66', 3, '1 m = □ cm'),
  lesson(68, '67–68', 3, '9 × 10 = □'),
  // Chapter 4, pages 69–84: ×1 and ×0, plus and minus to 100 without crossing, sharing.
  lesson(69, '69', 4, '7 × 1 = □'),
  lesson(71, '71', 4, '8 × 0 = □'),
  lesson(72, '72–73', 4, '25 + 4 = □'),
  lesson(74, '74', 4, '46 + □ = 49'),
  lesson(75, '75–76', 4, '34 + 20 = □'),
  lesson(79, '79–82', 4, '10 ÷ 2 = □'),
  lesson(84, '84', 4, '12 ÷ 3 = □'),
  // Chapter 5, pages 85–116: grouping, times and sharing, ×4, to the next ten and to 100.
  lesson(85, '85–88', 5, '20 ÷ 5 = □'),
  lesson(89, '89–90', 5, '□ × 5 = 30'),
  lesson(92, '92–94', 5, '6 × 5 = 5 × 5 + □'),
  lesson(95, '95–96', 5, '6 × 4 = □'),
  lesson(97, '97–100', 5, '□ × 5 = 45'),
  lesson(112, '112', 5, '57 + □ = 60'),
  lesson(113, '113–114', 5, '64 + □ = 100'),
  lesson(116, '115–116', 5, '□ × 4 = 28'),
  // Chapter 6, pages 117–134: money, ×3, times and sharing, time.
  lesson(117, '117–119', 6, '45 c + □ c = 1 €'),
  lesson(120, '120–121', 6, '7 × 3 = □'),
  lesson(122, '122–125', 6, '27 ÷ 3 = □'),
  lesson(129, '129–132', 6, '1 h = □ min'),
  lesson(134, '133–134', 6, '24 ÷ 3 = □'),
  // Chapter 7, pages 135–150: two-digit plus and minus, crossing a ten, weights.
  lesson(135, '135–136', 7, '45 + 23 = □'),
  lesson(137, '137–139', 7, '60 − 7 = □'),
  lesson(140, '140–143', 7, '47 + 8 = □'),
  lesson(144, '144–148', 7, '1 kg = □ dag'),
  lesson(150, '149–150', 7, '38 + 7 = □'),
  // Chapter 8, pages 151–165: doubling and halving, ×6 and ×8, mental maths.
  lesson(151, '151–153', 8, '2 × 34 = □'),
  lesson(154, '154–156', 8, 'Half of 46 = □'),
  lesson(157, '157–158', 8, '7 × 6 = □'),
  lesson(159, '159–161', 8, '7 × 8 = □'),
  lesson(162, '162–164', 8, '54, 58, 62, □'),
  lesson(165, '165', 8, '48 ÷ 8 = □'),
  // Chapter 9, pages 166–180: taking away across a ten, two-digit across a ten, ×9 and ×7.
  lesson(166, '166–167', 9, '43 − 7 = □'),
  lesson(168, '168–169', 9, '47 + 36 = □'),
  lesson(170, '170–171', 9, '79 + □ = 82'),
  lesson(174, '174–175', 9, '9 × 6 = □'),
  lesson(176, '176', 9, '7 × 7 = □'),
  lesson(177, '177–178', 9, '47 ≈ □'),
  lesson(180, '179–180', 9, '72 − 28 = □'),
  // Chapter 10, pages 181–197: every table, ways to calculate, numbers to 1000.
  lesson(182, '182–185', 10, '56 ÷ 7 = □'),
  lesson(186, '186–190', 10, '64 − 20 + 1 = □'),
  lesson(191, '191–195', 10, '5 H 4 T 3 O = □', 1000),
  lesson(197, '196–197', 10, '7 H 0 T 1 O = □', 1000),
  // Fit für die 3. Klasse, pages 198–203: the whole year mixed, one lesson per double page.
  lesson(198, '198–199', 11, '46 + 27 = □'),
  lesson(200, '200–201', 11, '1 m − 90 cm = □ cm', 1000),
  lesson(202, '202–203', 11, '84 dag + □ dag = 1 kg', 1000),
];

/** A practice level as a lesson of its own, filed under its lesson. */
function stepAsLesson(step: LessonStep, lesson: Lesson): Lesson {
  return {
    id: step.id,
    page: lesson.page,
    pages: step.pages,
    chapter: lesson.chapter,
    title: step.id,
    example: step.example,
    max: lesson.max,
    lesson: lesson.id,
    bookPage: firstPage(step.pages),
  };
}

/** Every lesson in book order, each one after its practice levels. */
export const lessons: readonly Lesson[] = bookLessons.flatMap((lesson) => {
  const steps = lessonSteps
    .filter((step) => stepLesson(step.id) === lesson.id)
    .map((step) => stepAsLesson(step, lesson));
  if (!steps.length) return [lesson];
  const bookPage = Math.max(lastPage(lesson.pages), ...steps.map((step) => step.bookPage));
  return [...steps, { ...lesson, bookPage }];
});

/** The lessons of the book's table of contents, without their practice levels. */
export const bookLessonList: readonly Lesson[] = bookLessons;

export function lessonById(id: string | null | undefined): Lesson | undefined {
  return lessons.find((entry) => entry.id === id);
}
