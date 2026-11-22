import type { Question } from '../practice';
import type { Knowledge } from './knowledge';

export type Random = () => number;

/**
 * One kind of exercise in a lesson, like "7 × 2 = □" or "□ × 2 = 14". `make` draws a fresh
 * question each time; it may return null when a draw does not fit, and the round draws again.
 */
export interface Format {
  readonly make: (random: Random) => Question | null;
  /** Easy rounds leave out medium and hard formats; medium rounds leave out hard ones. */
  readonly from?: 'medium' | 'hard';
}

/** How a lesson's questions are made. */
export interface LessonPlan {
  readonly formats: readonly Format[];
  /**
   * The fewest different questions the lesson must be able to ask (checked by the specs), so a
   * child can play it many times without it turning into the same ten questions.
   */
  readonly distinct: number;
  /** What the lesson may ask, when it differs from everything taught up to its page. */
  readonly knowledge?: (known: Knowledge) => Knowledge;
}

/** A whole number from `min` to `max`, both included. */
export const int = (random: Random, min: number, max: number) =>
  min + Math.floor(random() * (max - min + 1));

export const pick = <T>(random: Random, items: readonly T[]): T =>
  items[Math.floor(random() * items.length)]!;

/**
 * A factor for a times or sharing fact, 2 to 10, and 0 or 1 only now and then: they are no
 * challenge. `least` is the smallest factor the exercise allows (1 where 0 does not fit).
 */
export function factor(random: Random, least: 0 | 1 = 0): number {
  if (random() < 0.1) return least === 0 && random() < 0.5 ? 0 : 1;
  return int(random, 2, 10);
}

export function shuffle<T>(random: Random, items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

/** A question: shorthand for formats. */
export const q = (text: string, answer: number): Question => ({ text, answer });

/** A format from a maker, optionally only on medium or hard rounds. */
export const format = (
  make: (random: Random) => Question | null,
  from?: 'medium' | 'hard',
): Format => (from ? { make, from } : { make });

/**
 * Draw a round: formats take turns in a shuffled order, so a round mixes kinds of exercise, and
 * no question comes twice.
 */
export function drawRound(
  plan: LessonPlan,
  difficulty: 'easy' | 'medium' | 'hard',
  count: number,
  random: Random = Math.random,
): Question[] {
  const allowed = plan.formats.filter(
    (entry) =>
      !entry.from || difficulty === 'hard' || (difficulty === 'medium' && entry.from === 'medium'),
  );
  const formats = allowed.length ? allowed : plan.formats;
  const order = shuffle(random, formats);
  const round: Question[] = [];
  const seen = new Set<string>();
  for (let attempt = 0; round.length < count && attempt < count * 60; attempt++) {
    const question = order[attempt % order.length]!.make(random);
    if (!question || seen.has(question.text)) continue;
    seen.add(question.text);
    round.push(question);
  }
  return round;
}
