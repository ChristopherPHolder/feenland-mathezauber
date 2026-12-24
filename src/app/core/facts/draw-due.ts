import { factKey } from './fact-key';

/** Every third question of a round may be a tricky fact coming back, so most stay new. */
export const COMEBACK_EVERY = 3;

/**
 * Draws a question whose fact is wanted, from a level's own draw. That way a fact only comes
 * back where the level would ask it anyway, in the level's own form and size. A level that does
 * not ask any of them gives up after `tries` and returns undefined.
 */
export function drawDue<T extends { readonly text: string }>(
  draw: () => T,
  wanted: ReadonlySet<string>,
  tries = 160,
): T | undefined {
  if (!wanted.size) return undefined;
  for (let n = 0; n < tries; n++) {
    const question = draw();
    if (wanted.has(factKey(question.text))) return question;
  }
  return undefined;
}
