import { inject, Signal, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CompletionService } from '../core/completion';

/** How a finished round went: the stars it earned and whether that masters the level. */
export interface RoundOutcome {
  readonly stars: number;
  readonly mastered: boolean;
}

/**
 * The end of a game's round, the same in every game: record the level's result, show the
 * reward screen, and say so when the result could not be saved.
 */
export interface LevelCompletion {
  /** The last attempt to record the result failed; the reward screen waits for a retry. */
  readonly saveFailed: Signal<boolean>;
  /** Records the finished round. Returns false, and sets `saveFailed`, when it was not saved. */
  record(): boolean;
  /**
   * Opens the reward screen for this level. Records the round first unless this level's result
   * is already recorded; when that fails, stays put and sets `saveFailed`.
   */
  celebrate(): void;
  /** A new round starts: forget the last save failure. */
  reset(): void;
}

/**
 * Creates a game's level completion in an injection context. `outcome` is read when the round
 * is recorded, so it can derive from the game's live round state.
 *
 * ```ts
 * private readonly levelCompletion = levelCompletion(this.levelId, () => ({
 *   stars: this.stars(),
 *   mastered: isMastered(this.stage(), this.stars()),
 * }));
 * ```
 */
export function levelCompletion(
  levelId: () => string,
  outcome: () => RoundOutcome,
): LevelCompletion {
  const completion = inject(CompletionService);
  const router = inject(Router);
  const saveFailed = signal(false);

  const record = () => {
    const { stars, mastered } = outcome();
    const saved = completion.finish({ levelId: levelId(), completed: true, mastered, stars });
    saveFailed.set(!saved);
    return saved;
  };

  return {
    saveFailed: saveFailed.asReadonly(),
    record,
    celebrate() {
      if (completion.result()?.levelId === levelId() || record())
        void router.navigate(['/complete', levelId()]);
      else saveFailed.set(true);
    },
    reset: () => saveFailed.set(false),
  };
}
