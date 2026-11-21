import { describe, expect, it } from 'vite-plus/test';
import { TRIP_SECONDS, tripPhase } from './mine-loader-world';

describe('mine loader motion', () => {
  it('fades the cart in at the left, rolls it across, and fades it out at the right', () => {
    expect(tripPhase(0)).toMatchObject({ trip: 0, along: 0, shown: 0 });
    expect(tripPhase(TRIP_SECONDS * 0.5).along).toBeCloseTo(0.5);
    expect(tripPhase(TRIP_SECONDS * 0.5).shown).toBe(1);
    expect(tripPhase(TRIP_SECONDS * 0.97).along).toBeGreaterThan(0.95);
    expect(tripPhase(TRIP_SECONDS * 0.97).shown).toBeLessThan(0.5);
  });

  it('loops on the same beat', () => {
    const later = tripPhase(TRIP_SECONDS * 2.5);
    expect(later.trip).toBe(2);
    expect(later.along).toBeCloseTo(tripPhase(TRIP_SECONDS * 0.5).along);
  });
});
