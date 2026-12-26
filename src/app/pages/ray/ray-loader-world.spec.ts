import { describe, expect, it } from 'vite-plus/test';
import { ROUND_SECONDS, swingAt } from './ray-loader-world';

describe('the loading scene of The Sunbeam Palace', () => {
  it('turns the mirror, and then the light is on one side for a while', () => {
    expect(swingAt(0)).toEqual({ left: true, turned: 0 });
    expect(swingAt(ROUND_SECONDS / 4)).toEqual({ left: true, turned: 1 });
    expect(swingAt(ROUND_SECONDS / 2 + 0.01).turned).toBeLessThan(0.1);
    expect(swingAt(ROUND_SECONDS * 0.75)).toEqual({ left: false, turned: 1 });
    expect(swingAt(ROUND_SECONDS * 1.25).left).toBe(true);
  });
});
