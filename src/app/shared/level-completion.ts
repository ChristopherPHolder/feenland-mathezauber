import { inject, Signal, signal } from '@angular/core';
import { PlayHistory } from '../core/accounts/play-history';
import { CompletionService } from '../core/completion';

/** How a finished round went: the stars it earned and whether that masters the level. */
export interface RoundOutcome {
  readonly stars: number;
  readonly mastered: boolean;
  /** Answers right and wrong this round, for a linked player's play history, when the game counts them. */
  readonly correct?: number;
  readonly mistakes?: number;
}

/**
 * The end of a game's round, the same in every game: record the level's result and say so when
 * it could not be saved. The finish card then shows the winnings with `app-level-winnings`.
 */
export interface LevelCompletion {
  /** The last attempt to record the result failed. */
  readonly saveFailed: Signal<boolean>;
  /** Records the finished round. Returns false, and sets `saveFailed`, when it was not saved. */
  record(): boolean;
  /** A new round starts: forget the last save failure and start the round's clock. */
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
  const history = inject(PlayHistory);
  const saveFailed = signal(false);
  let startedAt = Date.now();

  const record = () => {
    const { stars, mastered, correct, mistakes } = outcome();
    const id = levelId();
    const saved = completion.finish({ levelId: id, completed: true, mastered, stars });
    saveFailed.set(!saved);
    // A linked player's play history (docs/architecture/accounts.md); guests keep none.
    const endedAt = Date.now();
    history.record({ levelId: id, stars, startedAt, endedAt, correct, mistakes });
    startedAt = endedAt;
    return saved;
  };

  return {
    saveFailed: saveFailed.asReadonly(),
    record,
    reset: () => {
      saveFailed.set(false);
      startedAt = Date.now();
    },
  };
}
