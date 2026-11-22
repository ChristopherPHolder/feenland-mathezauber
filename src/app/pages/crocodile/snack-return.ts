import type { Comparison, ComparisonQuestion } from './comparison';

/** At most this many missed snacks swim back in one round, so a hard round never drags on. */
export const MAX_RETURNS = 3;
/** A missed snack comes back after this many other snacks, while the child still remembers it. */
export const RETURN_GAP = 2;

/** The snacks of a round and which ones shine gold or came back, by position. */
export interface SnackLine {
  readonly questions: readonly ComparisonQuestion[];
  readonly golden: ReadonlySet<number>;
  readonly back: ReadonlySet<number>;
}

const flipped: Record<Comparison, Comparison> = { '<': '>', '>': '<', '=': '=' };

/**
 * The same comparison with its sides swapped, so the child has to look again instead of
 * remembering "it was the left one".
 */
export function mirror(question: ComparisonQuestion): ComparisonQuestion {
  return { left: question.right, right: question.left, answer: flipped[question.answer] };
}

/**
 * Puts a mirrored copy of the snack at `index` back into the line, `RETURN_GAP` snacks later but
 * always before the big fish, which stays last. A missed big fish has nothing after it, so it does
 * not come back. Golden and returning positions behind the new snack move along with it.
 */
export function returnSnack(line: SnackLine, index: number): SnackLine {
  const last = line.questions.length - 1;
  if (index >= last) return line;
  const at = Math.min(index + 1 + RETURN_GAP, last);
  const shift = (positions: ReadonlySet<number>) =>
    new Set([...positions].map((position) => (position >= at ? position + 1 : position)));
  return {
    questions: [
      ...line.questions.slice(0, at),
      mirror(line.questions[index]!),
      ...line.questions.slice(at),
    ],
    golden: shift(line.golden),
    back: new Set([...shift(line.back), at]),
  };
}
