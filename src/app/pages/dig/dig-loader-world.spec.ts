import { describe, expect, it } from 'vite-plus/test';
import { STONES, SWEEP_SECONDS, sweepAt } from './dig-loader-world';

describe('the loading scene of The Meerkat Dig', () => {
  it('frees one stone after the other, and shows all of them for a while', () => {
    let free = 0;
    for (let t = 0; t < SWEEP_SECONDS; t += 0.05) {
      const sand = sweepAt(t);
      expect(sand).toHaveLength(STONES);
      for (const share of sand) {
        expect(share).toBeGreaterThanOrEqual(0);
        expect(share).toBeLessThanOrEqual(1);
      }
      // The left ones are never behind the right ones.
      for (let n = 1; n < STONES; n++) expect(sand[n]).toBeGreaterThanOrEqual(sand[n - 1]!);
      if (sand.every((share) => !share)) free++;
    }
    expect(free * 0.05).toBeGreaterThan(SWEEP_SECONDS / 4);
    expect(sweepAt(1)).toEqual(sweepAt(1 + SWEEP_SECONDS));
  });
});
