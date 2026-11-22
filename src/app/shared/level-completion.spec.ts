import { TestBed } from '@angular/core/testing';
import { CompletionService } from '../core/completion';
import { LevelResult } from '../core/results';
import { levelCompletion, RoundOutcome } from './level-completion';

describe('levelCompletion', () => {
  let finish: ReturnType<typeof vi.fn<(result: LevelResult) => boolean>>;
  let recorded: LevelResult | null;

  beforeEach(() => {
    recorded = null;
    finish = vi.fn((result: LevelResult) => {
      recorded = result;
      return true;
    });
    TestBed.configureTestingModule({
      providers: [{ provide: CompletionService, useValue: { finish, result: () => recorded } }],
    });
  });

  const create = (outcome: RoundOutcome = { stars: 2, mastered: false }, id = 'clock-3') =>
    TestBed.runInInjectionContext(() =>
      levelCompletion(
        () => id,
        () => outcome,
      ),
    );

  it('records the round with the live outcome', () => {
    const completion = create({ stars: 3, mastered: true });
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
});
