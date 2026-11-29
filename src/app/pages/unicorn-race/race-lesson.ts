import type { Question } from '../../core/practice';
import { lessonChoices, lessonQuestions } from '../../core/schoolbook/lesson-games';
import { playableLessons } from '../../core/schoolbook/schoolbook';
import type { Lesson } from '../../core/schoolbook/syllabus';
import { CUP_EASE, FixedPace, Pace } from './race';
import { START_FORM } from './race-form';
import { cupTracks, PAR_PER_UNIT, RaceCup, RaceQuestion, RaceStage } from './race-questions';

type Random = () => number;

/** The school-book lesson behind a route id, when it is one the race can play. */
export function raceLesson(id: string | null | undefined): Lesson | undefined {
  return playableLessons.find((lesson) => lesson.id === id);
}

/**
 * A lesson is one plain race against the three friends, tuned like the star cup (the times
 * tables and missing factors): book sums with a box anywhere and units read about as slowly as
 * those. The child-model simulation (4 s per sum at the star cup's 1/0.79, 85% right) runs this
 * track in about 80 s with twelve sums and wins about three races in five at Normal; a child a
 * tenth slower on the book's longer sums wins about two in five, so it stays near a coin flip.
 */
export const LESSON_LENGTH = 210;
const LESSON_TUNING: RaceCup = 'star';

/** The scenery moves on with the book: meadow first, the rainbow cup for the last chapters. */
export function lessonCup(chapter: number): RaceCup {
  return chapter <= 2
    ? 'meadow'
    : chapter <= 4
      ? 'sky'
      : chapter <= 6
        ? 'star'
        : chapter <= 8
          ? 'castle'
          : 'rainbow';
}

/** The lesson's race: one daytime heat whose rivals run at the star cup's pace in any scenery. */
export function lessonStage(lesson: Lesson): RaceStage {
  const cup = lessonCup(lesson.chapter);
  return {
    stage: cupTracks(cup)[0]!.stage,
    heat: 1,
    cup,
    mode: 'race',
    skill: 'mixed',
    example: lesson.example,
    length: LESSON_LENGTH,
    rivals: CUP_EASE[LESSON_TUNING] / CUP_EASE[cup],
    headStart: 0,
    sky: 'day',
    parMs: Math.round(LESSON_LENGTH * PAR_PER_UNIT[LESSON_TUNING]) * 1000,
  };
}

type Difficulty = 'easy' | 'medium' | 'hard';
/** Relaxed racers get the lesson's easy round, fast ones its hard formats too. */
const DIFFICULTY: Readonly<Record<FixedPace, Difficulty>> = {
  relaxed: 'easy',
  normal: 'medium',
  fast: 'hard',
};
/** In Auto a child who takes her time gets the easy round, a quick one the hard formats. */
const EASY_FROM = 1.25;
const HARD_UNTIL = 0.7;

/** The lesson round a race asks: set by a fixed pace, or in Auto by the child's overall form. */
export function lessonDifficulty(pace: Pace, form: number = START_FORM): Difficulty {
  if (pace !== 'auto') return DIFFICULTY[pace];
  return form >= EASY_FROM ? 'easy' : form <= HARD_UNTIL ? 'hard' : 'medium';
}

/** A lesson sum with four near-miss choices, for a new question or one coming back. */
export function lessonRaceQuestion(sum: Question, random: Random = Math.random): RaceQuestion {
  return { text: sum.text, answer: sum.answer, choices: lessonChoices(sum.answer, random) };
}

/**
 * The lesson's questions, a round of ten at a time and as many rounds as the heat needs. A new
 * round never opens with the sum just asked. `form` is the child's overall form, for Auto.
 */
export function lessonDeck(
  id: string,
  pace: Pace,
  random: Random = Math.random,
  form: number = START_FORM,
): () => RaceQuestion | undefined {
  const difficulty = lessonDifficulty(pace, form);
  let queue: Question[] = [];
  let previous = '';
  return () => {
    if (!queue.length) {
      queue = [...lessonQuestions(id, difficulty, random)];
      if (queue.length > 1 && queue[0]!.text === previous) queue.push(queue.shift()!);
    }
    const next = queue.shift();
    if (!next) return undefined;
    previous = next.text;
    return lessonRaceQuestion(next, random);
  };
}
