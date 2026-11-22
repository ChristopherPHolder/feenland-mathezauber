import type { RaceQuestion } from './race-questions';
/** A sum the child missed, waiting to come back later in the same race. */
export interface MissedSum {
  readonly text: string;
  readonly answer: number;
  /** The question count at which it comes back. */
  readonly due: number;
  /** How often it has come back already before this time. */
  readonly returns: number;
}
/** Two other sums go by before a missed one comes back, so it is recall, not a repeat. */
export const RETURN_GAP = 2;
/** A sum that keeps being missed comes back at most this often, then the race moves on. */
export const MAX_RETURNS = 2;
/**
 * Remembers a missed sum so it comes back after a couple of others. `asked` counts the questions
 * shown so far, the missed one included. Pass the sum's own entry when it was missed again on
 * its return: it goes round once more until it has come back `MAX_RETURNS` times.
 */
export function missSum(
  queue: readonly MissedSum[],
  sum: Pick<RaceQuestion, 'text' | 'answer'>,
  asked: number,
  back?: MissedSum,
): readonly MissedSum[] {
  const returns = back ? back.returns + 1 : 0;
  if (returns >= MAX_RETURNS || queue.some((missed) => missed.text === sum.text)) return queue;
  return [...queue, { text: sum.text, answer: sum.answer, due: asked + RETURN_GAP + 1, returns }];
}
/** The missed sum due for question number `asked`, if any, and the queue without it. */
export function takeDue(
  queue: readonly MissedSum[],
  asked: number,
): { readonly sum?: MissedSum; readonly queue: readonly MissedSum[] } {
  const sum = queue.find((missed) => missed.due <= asked);
  return sum ? { sum, queue: queue.filter((missed) => missed !== sum) } : { queue };
}
