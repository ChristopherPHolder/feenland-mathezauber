import { describe, expect, it } from 'vite-plus/test';
import { candleSpot, lightReach, nightLight } from './volt-candle';
import { voltLayout } from './volt-layout';

const SCREENS = [[390, 500], [768, 640], [700, 610], [560, 300], [320, 330]] as const; // prettier-ignore

describe('the candle beside the house', () => {
  it('stands in the picture, big enough to see and clear of the rooms', () => {
    for (const [width, height] of SCREENS)
      for (const rooms of [1, 2, 4] as const) {
        const at = voltLayout(width, height, { rooms, timed: true });
        const { x, y, radius, tall } = candleSpot(at, rooms);
        const name = `${width}x${height} ${rooms}`;
        expect(x - radius, name).toBeGreaterThanOrEqual(0);
        expect(x + radius, name).toBeLessThan(at.left + 4 * at.scale + 4);
        expect(radius, name).toBeGreaterThanOrEqual(9);
        expect(tall, name).toBeGreaterThan(90);
        expect(y, name).toBeLessThanOrEqual(height);
      }
  });

  it('lights less and less, and nothing when it is out', () => {
    for (let gone = 0.1; gone < 1.01; gone += 0.1) {
      expect(lightReach(gone)).toBeLessThan(lightReach(gone - 0.1));
      expect(nightLight(gone)).toBeLessThan(nightLight(gone - 0.1));
    }
    expect(lightReach(1)).toBe(0);
    expect(nightLight(0)).toBe(1);
  });
});
