import { describe, expect, it } from 'vite-plus/test';
import { LOOP_SECONDS, PEEP_SECONDS, PEEPERS, peepState } from './theatre-loader-world';

describe('theatre loader motion', () => {
  it('lets one puppet after the other look out', () => {
    PEEPERS.forEach((_, index) => {
      const middle = peepState((index + 0.5) * PEEP_SECONDS);
      expect(middle.who).toBe(index);
      expect(middle.out).toBe(1);
    });
  });

  it('changes puppets only behind the closed curtain', () => {
    let before = peepState(0);
    for (let t = 0.01; t < LOOP_SECONDS * 2; t += 0.01) {
      const now = peepState(t);
      if (now.who !== before.who) expect(before.out).toBeLessThan(0.05);
      expect(now.out).toBeGreaterThanOrEqual(0);
      expect(now.out).toBeLessThanOrEqual(1);
      expect(Math.abs(now.out - before.out)).toBeLessThan(0.06);
      before = now;
    }
  });

  it('looks to both sides, and starts over', () => {
    const looks = new Set(
      Array.from({ length: 200 }, (_, n) => peepState((n / 200) * PEEP_SECONDS).look),
    );
    expect([...looks].sort((x, y) => x - y)).toEqual([-1, 0, 1]);
    expect(peepState(LOOP_SECONDS + 0.4)).toEqual(peepState(0.4));
    expect(peepState(-0.1).who).toBe(PEEPERS.length - 1);
  });
});
