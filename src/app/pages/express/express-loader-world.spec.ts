import { describe, expect, it } from 'vite-plus/test';
import { LAP_SECONDS, loopSpot, TRAIL } from './express-loader-world';

describe('express loader motion', () => {
  it('goes round once per lap and starts over', () => {
    expect(LAP_SECONDS).toBeGreaterThan(3);
    const start = loopSpot(0);
    const again = loopSpot(1);
    expect(again.x).toBeCloseTo(start.x);
    expect(again.z).toBeCloseTo(start.z);
    expect(loopSpot(0.5).z).toBeCloseTo(-start.z);
  });

  it('has every vehicle look the way it goes', () => {
    for (let share = 0; share < 1; share += 0.05) {
      const { x, z, turn } = loopSpot(share);
      const next = loopSpot(share + 0.001);
      const [dx, dz] = [next.x - x, next.z - z];
      const length = Math.hypot(dx, dz);
      // Built with its front towards -x, then turned about y.
      expect(-Math.cos(turn)).toBeCloseTo(dx / length, 1);
      expect(Math.sin(turn)).toBeCloseTo(dz / length, 1);
    }
  });

  it('draws the carriages behind the engine, close but never inside each other', () => {
    const gaps = TRAIL.slice(1).map((one, index) => one - TRAIL[index]!);
    for (const gap of gaps) expect(gap).toBeGreaterThan(0.06);
    for (let share = 0; share < 1; share += 0.1) {
      const spots = TRAIL.map((behind) => loopSpot(share - behind));
      spots.slice(1).forEach((spot, index) => {
        const before = spots[index]!;
        const apart = Math.hypot(spot.x - before.x, spot.z - before.z);
        expect(apart).toBeGreaterThan(0.35);
        expect(apart).toBeLessThan(1.6);
      });
    }
  });
});
