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

/**
 * Whether a "tap one of these" halo may still ring a question's answer choices: only while none
 * has been tried. A wrong try greys, strikes or disables its choice, so a halo on the choices
 * left narrows with every slip until it rings the answer alone. Pass the choices tried so far:
 *
 * ```ts
 * protected readonly guide = computed(() => this.learning() && guideMayRingChoices(this.tried()));
 * ```
 */
export function guideMayRingChoices(tried: readonly unknown[]): boolean {
  return tried.length === 0;
}
