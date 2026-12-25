import { signal } from '@angular/core';

/** How many answers in a row light a spark, and what each lit spark adds to the time bonus. */
export const CHAIN_LENGTH = 3;
export const CHAIN_STEP = 5;

/**
 * Beating the clock again and again: every answer in time lights a spark on `ui-time-track`, and
 * every lit spark makes the next time bonus bigger (+15, +20, +25, +30). An answer after the time
 * ran out puts the sparks out; nothing already won is ever taken away. It counts within one round
 * only, and a round without a timer never sees it.
 */
export class TimeChain {
  private readonly links = signal(0);
  /** Sparks burning now, 0 to 3. */
  readonly lit = this.links.asReadonly();

  /** The time bonus as the track shows it, with what the sparks add to `base`. */
  prize(base: number) {
    return `+${base + this.extra()}`;
  }

  /** A turn is done: the extra points it earns. The spark it lights counts from the next one. */
  add(inTime: boolean): number {
    const extra = inTime ? this.extra() : 0;
    this.links.update((links) => (inTime ? Math.min(CHAIN_LENGTH, links + 1) : 0));
    return extra;
  }

  /** A new round starts without sparks. */
  reset() {
    this.links.set(0);
  }

  private extra() {
    return this.links() * CHAIN_STEP;
  }
}
