import { describe, expect, it } from 'vite-plus/test';
import { swims, WAVE_SECONDS } from './tub-loader-world';

describe('the loading scene of The Bathtub Harbour', () => {
  it('rides up and down on the waves, and leans with them', () => {
    const highs = Array.from({ length: 40 }, (_, n) => swims(0, (n / 40) * WAVE_SECONDS).y);
    expect(Math.max(...highs)).toBeGreaterThan(0.15);
    expect(Math.min(...highs)).toBeLessThan(-0.15);
    expect(swims(1.2, 0.7).y).toBeCloseTo(swims(1.2, 0.7 + WAVE_SECONDS).y);
    // On the slope it leans the way the water does.
    const { turn } = swims(0.5, 0.4);
    expect(Math.sign(turn)).toBe(Math.sign(swims(0.8, 0.4).y - swims(0.2, 0.4).y));
  });
});
