import { describe, expect, it } from 'vite-plus/test';
import { candlePlace, lightReach } from './cog-candles';

describe('the candles beside the machine', () => {
  it('stand behind the table on a phone and beside it with room, never on it', () => {
    const phone = candlePlace({ width: 366, unit: 48, wide: 6, deep: 9 });
    expect(phone.z).toBeLessThan(-4.5);
    const tablet = candlePlace({ width: 1000, unit: 60, wide: 8, deep: 5 });
    expect(tablet.x - tablet.radius * 2).toBeGreaterThan(4.7);
    expect(tablet.x + tablet.radius).toBeLessThan(1000 / 60 / 2);
    expect(tablet.radius).toBeGreaterThan(phone.radius);
  });

  it('light less and less of the floor', () => {
    for (let gone = 0.1; gone <= 1; gone += 0.1)
      expect(lightReach(gone, 0.5, 12)).toBeLessThan(lightReach(gone - 0.1, 0.5, 12));
    expect(lightReach(0, 0.5, 12)).toBe(12);
    expect(lightReach(1, 0.5, 12)).toBe(0);
  });
});
