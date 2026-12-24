import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { Sequence } from './post-sequence';

describe('one thing after the other', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('does only what was asked for last', () => {
    const seen: string[] = [];
    const sequence = new Sequence();
    sequence.after(100, () => seen.push('first'));
    sequence.after(200, () => seen.push('second'));
    vi.advanceTimersByTime(1000);
    expect(seen).toEqual(['second']);
  });

  it('waits while it is held, and then takes the time that was left', () => {
    const then = vi.fn();
    const sequence = new Sequence();
    sequence.after(1000, then);
    vi.advanceTimersByTime(700);
    sequence.hold();
    vi.advanceTimersByTime(60_000);
    expect(then).not.toHaveBeenCalled();
    sequence.release();
    vi.advanceTimersByTime(299);
    expect(then).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(then).toHaveBeenCalledTimes(1);
  });

  it('takes a new thing while it is held, and can be told to stop or to hurry', () => {
    const then = vi.fn();
    const sequence = new Sequence();
    sequence.hold();
    sequence.after(50, then);
    vi.advanceTimersByTime(500);
    expect(then).not.toHaveBeenCalled();
    sequence.release();
    vi.advanceTimersByTime(50);
    expect(then).toHaveBeenCalledTimes(1);
    sequence.after(50, then);
    sequence.stop();
    vi.advanceTimersByTime(500);
    expect(then).toHaveBeenCalledTimes(1);
    sequence.after(5000, then);
    sequence.hurry();
    expect(then).toHaveBeenCalledTimes(2);
  });
});
