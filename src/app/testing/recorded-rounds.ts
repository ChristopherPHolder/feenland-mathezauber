import { vi } from 'vite-plus/test';
import { type FinishedRound, PlayHistory } from '../core/accounts/play-history';

/**
 * What a game hands to the play history, without the times: call it before the game is created,
 * then finish a round and compare. The rounds still go on to the real history.
 */
export function recordedRounds(): () => Omit<FinishedRound, 'startedAt' | 'endedAt'>[] {
  const record = vi.spyOn(PlayHistory.prototype, 'record');
  return () =>
    record.mock.calls.map(([{ levelId, stars, correct, mistakes }]) => ({
      levelId,
      stars,
      correct,
      mistakes,
    }));
}
