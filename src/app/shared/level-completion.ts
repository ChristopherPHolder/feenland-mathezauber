import { inject, Signal, signal } from '@angular/core';
import { PlayHistory } from '../core/accounts/play-history';
import { CompletionService } from '../core/completion';

/** How a finished round went: the stars it earned, its answers and whether it masters the level. */
export interface RoundOutcome {
  readonly stars: number;
  readonly mastered: boolean;
  /** Tasks right on the first try. */
  readonly correct: number;
  /** Tasks that needed another try: each counts once, however many wrong taps it took. */
  readonly mistakes: number;
}

/**
 * The right and wrong tasks of a round from its first tries. `total` leaves out the tasks that
 * came back for another go where the round's stars leave them out too.
 */
export function roundCounts(
  firstTries: number,
  total: number,
): Pick<RoundOutcome, 'correct' | 'mistakes'> {
  return { correct: firstTries, mistakes: Math.max(0, total - firstTries) };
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
  /**
   * Adds the round to the play history only: a round that finishes no level, such as a castle
   * wave or a lost duel, is practice too.
   */
  recordPlay(): void;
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
 *   ...roundCounts(this.round().firstTries, ROUND_LENGTH),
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

  const recordPlay = () => {
    const { stars, correct, mistakes } = outcome();
    const endedAt = Date.now();
    history.record({ levelId: levelId(), stars, startedAt, endedAt, correct, mistakes });
    startedAt = endedAt;
  };
  const record = () => {
    const { stars, mastered } = outcome();
    const saved = completion.finish({ levelId: levelId(), completed: true, mastered, stars });
    saveFailed.set(!saved);
    recordPlay();
    return saved;
  };

  return {
    saveFailed: saveFailed.asReadonly(),
    record,
    recordPlay,
    reset: () => {
      saveFailed.set(false);
      startedAt = Date.now();
    },
  };
}
