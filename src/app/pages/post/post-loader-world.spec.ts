import { describe, expect, it } from 'vite-plus/test';
import { LAP_SECONDS, lapState, POST_SECONDS } from './post-loader-world';

describe('post loader motion', () => {
  it('flies round once per lap and starts over', () => {
    expect(lapState(0)).toEqual({ angle: 0, posted: 0 });
    expect(lapState(LAP_SECONDS / 2).angle).toBeCloseTo(Math.PI);
    expect(lapState(LAP_SECONDS + 0.4).angle).toBeCloseTo(lapState(0.4).angle);
    expect(lapState(-0.1).angle).toBeCloseTo(lapState(LAP_SECONDS - 0.1).angle);
  });

  it('posts a letter in front of the box, and has it posted long before the lap ends', () => {
    let before = lapState(0);
    for (let t = 0.01; t < LAP_SECONDS; t += 0.01) {
      const now = lapState(t);
      expect(now.angle).toBeGreaterThan(before.angle);
      expect(now.posted).toBeGreaterThanOrEqual(before.posted);
      before = now;
    }
    expect(lapState(POST_SECONDS).posted).toBe(1);
    expect(POST_SECONDS).toBeLessThan(LAP_SECONDS / 2);
  });
});
