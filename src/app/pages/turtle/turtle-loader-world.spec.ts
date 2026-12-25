import { describe, expect, it } from 'vite-plus/test';
import { ringAt } from './turtle-loader-world';

describe('the loading scene of Turtle Land', () => {
  it('lets the rings run out over the water and fade before they start again', () => {
    expect(ringAt(0).shows).toBeCloseTo(0);
    expect(ringAt(1).shows).toBeCloseTo(0);
    let last = ringAt(0).size;
    for (let share = 0.1; share <= 1; share += 0.1) {
      const { size, shows } = ringAt(share);
      expect(size).toBeGreaterThan(last);
      expect(shows).toBeLessThanOrEqual(0.5);
      last = size;
    }
    expect(last).toBeLessThan(1.5);
  });
});
