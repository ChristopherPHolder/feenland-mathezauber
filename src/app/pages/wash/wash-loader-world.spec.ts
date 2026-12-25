import { describe, expect, it } from 'vite-plus/test';
import { RUN_SECONDS, runAt } from './wash-loader-world';

describe('the loading scene of Washing Day', () => {
  it('lets Wilma run from post to post and back, again and again', () => {
    expect(runAt(0)).toEqual({ at: -1, way: 1 });
    expect(runAt(RUN_SECONDS / 2).at).toBeCloseTo(0);
    expect(runAt(RUN_SECONDS * 1.5)).toMatchObject({ way: -1 });
    for (let t = 0; t < RUN_SECONDS * 4; t += 0.05) {
      const { at } = runAt(t);
      expect(Math.abs(at)).toBeLessThanOrEqual(1);
      // She never jumps.
      expect(Math.abs(runAt(t + 0.05).at - at)).toBeLessThan(0.1);
      expect(runAt(t + RUN_SECONDS * 2).at).toBeCloseTo(at);
    }
  });
});
