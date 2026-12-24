import { TestBed } from '@angular/core/testing';
import { type FinishedRound, PlayHistory } from '../core/accounts/play-history';
import { CompletionService } from '../core/completion';
import { LevelResult } from '../core/results';
import { levelCompletion, roundCounts, RoundOutcome } from './level-completion';

describe('levelCompletion', () => {
  let finish: ReturnType<typeof vi.fn<(result: LevelResult) => boolean>>;
  let recorded: LevelResult | null;
  let rounds: FinishedRound[];

  beforeEach(() => {
    recorded = null;
    rounds = [];
    finish = vi.fn((result: LevelResult) => {
      recorded = result;
      return true;
    });
    TestBed.configureTestingModule({
      providers: [
        { provide: CompletionService, useValue: { finish, result: () => recorded } },
        {
          provide: PlayHistory,
          useValue: { record: (round: FinishedRound) => rounds.push(round) },
        },
      ],
    });
  });

  const create = (
    outcome: RoundOutcome = { stars: 2, mastered: false, correct: 5, mistakes: 3 },
    id = 'clock-3',
  ) =>
    TestBed.runInInjectionContext(() =>
      levelCompletion(
        () => id,
        () => outcome,
      ),
    );

  it('records the round with the live outcome', () => {
    const completion = create({ stars: 3, mastered: true, correct: 8, mistakes: 0 });
    expect(completion.record()).toBe(true);
    expect(finish).toHaveBeenCalledWith({
      levelId: 'clock-3',
      completed: true,
      mastered: true,
      stars: 3,
    });
    expect(completion.saveFailed()).toBe(false);
  });

  it('flags a result that could not be saved', () => {
    finish.mockReturnValue(false);
    const completion = create();
    expect(completion.record()).toBe(false);
    expect(completion.saveFailed()).toBe(true);
    completion.reset();
    expect(completion.saveFailed()).toBe(false);
  });

  it('gives the play history each round with its own start time', () => {
    const completion = create({ stars: 2, mastered: false, correct: 8, mistakes: 1 });
    completion.record();
    completion.reset();
    completion.record();
    expect(rounds).toHaveLength(2);
    expect(rounds[0]).toEqual(
      expect.objectContaining({ levelId: 'clock-3', stars: 2, correct: 8, mistakes: 1 }),
    );
    for (const round of rounds) expect(round.endedAt).toBeGreaterThanOrEqual(round.startedAt);
    expect(rounds[1]!.startedAt).toBeGreaterThanOrEqual(rounds[0]!.endedAt);
  });

  it('adds practice that finishes no level to the history only', () => {
    const completion = create({ stars: 0, mastered: false, correct: 4, mistakes: 5 });
    completion.recordPlay();
    expect(finish).not.toHaveBeenCalled();
    expect(rounds).toEqual([
      expect.objectContaining({ levelId: 'clock-3', stars: 0, correct: 4, mistakes: 5 }),
    ]);
  });
});

describe('roundCounts', () => {
  it('counts every task once: right on the first try, or missed', () => {
    expect(roundCounts(5, 8)).toEqual({ correct: 5, mistakes: 3 });
    expect(roundCounts(8, 8)).toEqual({ correct: 8, mistakes: 0 });
    expect(roundCounts(0, 0)).toEqual({ correct: 0, mistakes: 0 });
  });
});
