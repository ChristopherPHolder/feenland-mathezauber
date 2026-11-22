import { saved } from './saved';

/**
 * Counts a game's finished turns on this device, so its controls keep showing what to tap
 * next until the first few turns are done. Without device storage it counts for this visit.
 * Each game passes its own storage key.
 */
export interface GuideCounter {
  /** Turns finished so far. */
  count(): number;
  /** Adds one finished turn and returns the new count. */
  add(): number;
}

/**
 * Creates a guide counter, read from device storage once. Call it in an injection context,
 * typically a component field:
 *
 * ```ts
 * private readonly guide = guideCounter(GUIDE_KEY);
 * ```
 */
export function guideCounter(key: string): GuideCounter {
  const turns = saved(key, (stored) => Number(stored) || 0, { format: 'text' });
  return {
    count: turns,
    add() {
      turns.update((count) => count + 1);
      return turns();
    },
  };
}
