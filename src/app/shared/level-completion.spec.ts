import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { CompletionService } from '../core/completion';
import { LevelResult } from '../core/results';
import { levelCompletion, RoundOutcome } from './level-completion';

describe('levelCompletion', () => {
  let finish: ReturnType<typeof vi.fn<(result: LevelResult) => boolean>>;
  let recorded: LevelResult | null;
  let navigate: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    recorded = null;
    finish = vi.fn((result: LevelResult) => {
      recorded = result;
      return true;
    });
    navigate = vi.fn(() => Promise.resolve(true));
    TestBed.configureTestingModule({
      providers: [
        { provide: CompletionService, useValue: { finish, result: () => recorded } },
        { provide: Router, useValue: { navigate } },
      ],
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

  it('opens the reward screen without recording twice', () => {
    const completion = create();
    completion.record();
    completion.celebrate();
    expect(finish).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(['/complete', 'clock-3']);
  });

  it('retries a failed save before opening the reward screen', () => {
    finish.mockReturnValueOnce(false);
    const completion = create();
    completion.record();
    completion.celebrate();
    expect(finish).toHaveBeenCalledTimes(2);
    expect(completion.saveFailed()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/complete', 'clock-3']);
  });

  it('stays put when the result still cannot be saved', () => {
    finish.mockReturnValue(false);
    const completion = create();
    completion.celebrate();
    expect(navigate).not.toHaveBeenCalled();
    expect(completion.saveFailed()).toBe(true);
  });

  it('records again when the receipt belongs to another level', () => {
    recorded = { levelId: 'bakery-1', completed: true, mastered: true, stars: 3 };
    create().celebrate();
    expect(finish).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(['/complete', 'clock-3']);
  });
});
