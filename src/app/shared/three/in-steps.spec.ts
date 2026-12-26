import { atOnce, inSteps } from './in-steps';

function* counting(log: number[], until: number): Generator<void, string> {
  for (let n = 1; n <= until; n++) {
    log.push(n);
    yield;
  }
  return 'done';
}

describe('inSteps', () => {
  it('pauses whenever a step has taken long enough, and finishes the work', async () => {
    let clock = 0;
    const log: number[] = [];
    // Each look at the clock costs 3 ms: a pause after the third piece of work.
    const work = inSteps(
      counting(log, 7),
      () => true,
      () => (clock += 3),
    );
    expect(log).toEqual([1, 2, 3]);
    expect(await work).toBe('done');
    expect(log).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('does short work in one go', () => {
    const log: number[] = [];
    void inSteps(
      counting(log, 5),
      () => true,
      () => 0,
    );
    expect(log).toHaveLength(5);
  });

  it('stops when nobody wants the result any more', async () => {
    let clock = 0;
    const log: number[] = [];
    const work = inSteps(
      counting(log, 50),
      () => false,
      () => (clock += 10),
    );
    expect(await work).toBeUndefined();
    expect(log).toEqual([1]);
  });

  it('can do the same work at once', () => {
    const log: number[] = [];
    expect(atOnce(counting(log, 4))).toBe('done');
    expect(log).toEqual([1, 2, 3, 4]);
  });
});
