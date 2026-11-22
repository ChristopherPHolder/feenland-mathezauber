import type { Question } from '../../core/practice';

/** How many gems a question offers. */
export const CHOICES = 5;

const PRODUCT = /^(\d+) × (\d+) = □$/;

/**
 * The five gems for one question, smallest first, always holding the answer.
 *
 * A product (7 × 8 = □) offers the facts a child mixes it up with: a jump or two more or fewer
 * in either row (49, 63, 42, 70, 48, 64, 40, 72) and the sum of the two numbers (15), so only
 * knowing the fact picks the right gem, and the answer can sit anywhere among them. Every other
 * question offers five numbers in a row around the answer, with the answer anywhere among them. No gem is below 0 or above `limit`, the top of the stage's range,
 * unless the answer itself is.
 */
export function spellChoices(
  question: Question,
  limit: number,
  random: () => number = Math.random,
): readonly number[] {
  const { answer } = question;
  const product = PRODUCT.exec(question.text.trim());
  if (product) {
    const a = Number(product[1]),
      b = Number(product[2]);
    const related = shuffle(
      [
        ...new Set([
          a * (b - 1),
          a * (b + 1),
          (a - 1) * b,
          (a + 1) * b,
          a * (b - 2),
          a * (b + 2),
          (a - 2) * b,
          (a + 2) * b,
          a + b,
        ]),
      ].filter((value) => value >= 0 && value <= Math.max(limit, answer) && value !== answer),
      random,
    ).slice(0, CHOICES - 1);
    // Small facts (1 × 2) have too few neighbours: fill up with numbers next to the answer.
    for (let step = 1; related.length < CHOICES - 1; step++)
      for (const value of [answer + step, answer - step])
        if (
          value >= 0 &&
          value <= Math.max(limit, answer) &&
          related.length < CHOICES - 1 &&
          !related.includes(value)
        )
          related.push(value);
    return [answer, ...related].sort((x, y) => x - y);
  }
  // Sharing and missing factors never ask for more than a row's length, so their gems stay near
  // the small numbers instead of reaching up to the stage's whole range.
  const top = Math.max(answer, isFactor(question.text) ? 12 : limit);
  const lowest = Math.max(0, answer + CHOICES - 1 - top);
  const highest = Math.min(CHOICES - 1, answer);
  const before =
    lowest > highest ? highest : lowest + Math.floor(random() * (highest - lowest + 1));
  return Array.from({ length: CHOICES }, (_, index) => answer - before + index);
}

/** 42 ÷ 6 = □, □ × 6 = 42 and 3 × □ = 12 ask for a factor, which is never more than ten. */
function isFactor(text: string): boolean {
  return text.includes('÷') || (text.includes('×') && !text.trim().endsWith('□'));
}

/** Shuffles `items` in place and returns them. */
export function shuffle<T>(items: T[], random: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}
