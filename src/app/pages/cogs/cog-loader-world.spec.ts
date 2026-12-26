import { describe, expect, it } from 'vite-plus/test';
import { PAIR, ROUND_SECONDS, turnedAt } from './cog-loader-world';

describe('the loading scene of The Music Box', () => {
  it('turns two cogs against each other, the small one twice as fast', () => {
    const turn = (cog: 0 | 1) => (turnedAt(cog, ROUND_SECONDS) - turnedAt(cog, 0)) / (Math.PI * 2);
    expect(turn(0)).toBeCloseTo(1);
    expect(turn(1)).toBeCloseTo(-2);
    expect(PAIR[1]!.x - PAIR[0]!.x).toBe(PAIR[0]!.size + PAIR[1]!.size);
  });
});
