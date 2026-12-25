import { describe, expect, it } from 'vite-plus/test';
import { DIG_SECONDS, digAt } from './snow-loader-world';

describe('the loading scene of Snow Dogs', () => {
  it('digs, and shows for a while what was found', () => {
    let seen = 0;
    for (let t = 0; t < DIG_SECONDS; t += 0.05) {
      const { digs, out } = digAt(t);
      expect(out).toBeGreaterThanOrEqual(0);
      expect(out).toBeLessThan(1.2);
      if (digs) expect(out).toBe(0);
      if (out > 0.9) seen++;
    }
    expect(seen * 0.05).toBeGreaterThan(DIG_SECONDS / 3);
    expect(digAt(1)).toEqual(digAt(1 + DIG_SECONDS));
  });
});
