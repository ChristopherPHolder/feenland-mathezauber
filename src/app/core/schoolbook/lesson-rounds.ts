import type { Question } from '../practice';
import { Random, shuffle } from './formats';
import { lessonKnowledge, lessonPlan, lessonRound } from './lesson-plans';
import { beyond } from './statement';
import { lessonById } from './syllabus';

/** Questions for a lesson in any game: the castle's round, the same draw. */
export function lessonQuestions(
  id: string,
  difficulty: 'easy' | 'medium' | 'hard',
  random: Random = Math.random,
): readonly Question[] {
  return lessonRound(id, difficulty, random);
}

/**
 * Four choices for a question, the answer among them: near misses of the kind children make
 * (one off, two off, a ten off), never negative and never twice.
 */
export function lessonChoices(answer: number, random: Random = Math.random): readonly number[] {
  const near = [answer + 1, answer - 1, answer + 2, answer - 2, answer + 10, answer - 10];
  const picks = new Set<number>([answer]);
  for (const candidate of shuffle(random, near)) {
    if (picks.size === 4) break;
    if (candidate >= 0) picks.add(candidate);
  }
  for (let extra = answer + 3; picks.size < 4; extra++) picks.add(extra);
  return shuffle(random, [...picks]);
}

/** One side of a crocodile comparison, in the castle's English form: `7 × 2`, `12 kg + 5 kg`. */
export interface LessonSide {
  readonly text: string;
  readonly value: number;
}
export interface LessonComparison {
  readonly left: LessonSide;
  readonly right: LessonSide;
  readonly answer: '<' | '=' | '>';
}

/** `7 × 2 = □` or `12 kg + 5 kg = □ kg`: a worked-out side and its unit. */
const WORKED = /^(.*[+−×÷].*|Half of .*) = □(?: (\S+))?$/;

function sides(question: Question): { side: LessonSide; unit: string } | null {
  const match = WORKED.exec(question.text);
  if (!match || match[1]!.includes('□') || !fitsPad(match[1]!)) return null;
  return { side: { text: match[1]!, value: question.answer }, unit: match[2] ?? '' };
}

/**
 * A side the crocodile's lily pad can hold, read at a glance on a phone: three numbers at most
 * and short. `30 cm + 20 cm + 40 cm + 2 cm` stays in the castle; `50 kg + 3 kg` comes along.
 */
function fitsPad(text: string): boolean {
  return (text.match(/\d+/g) ?? []).length <= 3 && text.length <= 16;
}

/** Worked-out sides a lesson can give, drawn from its plan. */
function sidePool(id: string, random: Random, draws = 300) {
  const plan = lessonPlan(id);
  const pool = new Map<string, { side: LessonSide; unit: string }>();
  if (!plan) return pool;
  for (let i = 0; i < draws; i++) {
    const entry = plan.formats[i % plan.formats.length]!.make(random);
    const found = entry && sides(entry);
    if (found) pool.set(found.side.text, found);
  }
  return pool;
}

/** Snacks in a crocodile round for a lesson, like the pond's own levels with sums. */
export const LESSON_SNACKS = 12;

/**
 * The lesson has enough short sums with a result to feed the crocodile a whole round. Lessons
 * that only read, order or place numbers (no sums to work out) stay with the other games. The
 * app reads the answer from `without-crocodile.ts`; the spec compares the two.
 */
export function feedsCrocodile(id: string): boolean {
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  return (
    sidePool(id, random).size >= LESSON_SNACKS &&
    lessonComparisons(id, LESSON_SNACKS, random).length === LESSON_SNACKS
  );
}

/**
 * A crocodile round for a lesson: each snack compares one of the lesson's sums with a number
 * close to its result, or with another of its sums. About a third are equal, the rest split
 * between bigger and smaller. Numbers stay in the lesson's range.
 */
export function lessonComparisons(
  id: string,
  count: number,
  random: Random = Math.random,
): readonly LessonComparison[] {
  const lesson = lessonById(id);
  if (!lesson) return [];
  const known = lessonKnowledge(lesson);
  const max = known.max;
  const pool = [...sidePool(id, random).values()];
  if (!pool.length) return [];
  const round: LessonComparison[] = [];
  const seen = new Set<string>();
  for (let attempt = 0; round.length < count && attempt < count * 40; attempt++) {
    const { side: left, unit } = pool[Math.floor(random() * pool.length)]!;
    const wanted = (['<', '=', '>'] as const)[round.length % 3]!;
    const others = pool.filter((entry) => entry.unit === unit && entry.side.text !== left.text);
    let right: LessonSide | null = null;
    if (random() < 0.4 && others.length) {
      const fits = others.filter(({ side }) => relation(left.value, side.value) === wanted);
      const other = fits[Math.floor(random() * fits.length)];
      if (other) right = other.side;
    }
    if (!right) {
      const offset =
        wanted === '=' ? 0 : (1 + Math.floor(random() * 3)) * (wanted === '<' ? 1 : -1);
      const value = left.value + offset;
      if (value < 0 || value > max) continue;
      right = { text: unit ? `${value} ${unit}` : String(value), value };
    }
    const key = `${left.text}|${right.text}`;
    if (seen.has(key)) continue;
    // The whole comparison stays inside what the class knows: `12 T` is 120, and `4 kg` is 400 dag.
    if (beyond(`${left.text} ${relation(left.value, right.value)} ${right.text}`, 0, known).length)
      continue;
    seen.add(key);
    // Half the time the sum sits on the right, as in the book.
    round.push(
      random() < 0.5
        ? { left, right, answer: relation(left.value, right.value) }
        : { left: right, right: left, answer: relation(right.value, left.value) },
    );
  }
  return shuffle(random, round);
}

function relation(a: number, b: number): '<' | '=' | '>' {
  return a < b ? '<' : a > b ? '>' : '=';
}
