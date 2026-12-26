import { describe, expect, it } from 'vite-plus/test';
import { BANKS, bankUp, bankWave, driftsAt, MOST_DRIFTS } from './snow-drifts';
import { BESIDE, snowLayout } from './snow-layout';

const top = (gone: number) =>
  Math.max(...BANKS.flatMap((bank) => [-1, 0, 1].map((x) => bankWave(bank, x) + bankUp(gone))));

describe('the snow that piles up', () => {
  it('lies under the ground without a clock and climbs all the time', () => {
    for (let x = -14; x <= 14; x += 0.1)
      for (const bank of BANKS) expect(bankWave(bank, x) + bankUp(0)).toBeLessThan(0.0001);
    const seen = [0.1, 0.3, 0.5, 0.7, 0.9, 1].map(top);
    seen.slice(1).forEach((one, n) => expect(one).toBeGreaterThan(seen[n]!));
  });

  for (const [name, width, height] of [
    ['a phone', 390, 560],
    ['a tablet', 820, 700],
    ['a phone on its side', 520, 300],
  ] as const)
    it(`never covers the field and its numbers on ${name}`, () => {
      const grid = { columns: 5, rows: 5, points: false };
      const at = snowLayout(width, height, grid, { timed: true });
      expect(driftsAt(at, grid, 0)).toEqual([]);
      const drifts = driftsAt(at, grid, 1, 2);
      expect(drifts.length).toBeGreaterThan(4);
      expect(drifts.length).toBeLessThanOrEqual(MOST_DRIFTS);
      for (const { x, y, wide, high } of drifts)
        if (y > 0) expect(x < 0 ? x + wide < -BESIDE : x - wide > grid.columns).toBe(true);
        else expect(y + high).toBeLessThan(at.lane + 0.3);
    });
});
