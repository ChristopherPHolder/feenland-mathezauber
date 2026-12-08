import { describe, expect, it } from 'vite-plus/test';
import { BEAT_SECONDS, hopPhase, LAP_SECONDS } from './garden-loader-world';

describe('garden loader motion', () => {
  it('pops Momo in on the first stone and sends her on one stone per beat', () => {
    expect(hopPhase(0)).toMatchObject({ lap: 0, stone: 0, shown: 0, flipped: false });
    expect(hopPhase(BEAT_SECONDS * 0.5)).toMatchObject({ stone: 0, shown: 1 });
    expect(hopPhase(BEAT_SECONDS * 1.5).stone).toBe(1);
    expect(hopPhase(BEAT_SECONDS * 2.5).stone).toBe(2);
  });

  it('never sends her past the last stone', () => {
    for (let t = 0; t < LAP_SECONDS * 3; t += 0.05) {
      const { stone, shown } = hopPhase(t);
      expect(stone).toBeGreaterThanOrEqual(0);
      expect(stone).toBeLessThanOrEqual(2);
      expect(shown).toBeGreaterThanOrEqual(0);
      expect(shown).toBeLessThanOrEqual(1);
    }
  });

  it('flips on the last stone once she has landed, then pops out', () => {
    expect(hopPhase(BEAT_SECONDS * 2 + 0.1).flipped).toBe(false);
    expect(hopPhase(LAP_SECONDS - 0.5)).toMatchObject({ stone: 2, flipped: true, shown: 1 });
    expect(hopPhase(LAP_SECONDS - 0.05).shown).toBeLessThan(0.5);
  });

  it('loops on the same beat', () => {
    const later = hopPhase(LAP_SECONDS * 2 + BEAT_SECONDS * 1.5);
    expect(later.lap).toBe(2);
    expect(later.stone).toBe(hopPhase(BEAT_SECONDS * 1.5).stone);
  });
});
