import { describe, expect, it } from 'vite-plus/test';
import {
  CUT_SECONDS,
  CUTS,
  DROP_SECONDS,
  GNAW_SHARE,
  gnawState,
  LOOP_SECONDS,
} from './bridge-loader-world';

describe('bridge loader motion', () => {
  it('starts with a whole log and Benno gnawing at it', () => {
    const state = gnawState(CUT_SECONDS * GNAW_SHARE * 0.5);
    expect(state.cuts).toBe(0);
    expect(state.gnaw).toBeCloseTo(0.5, 9);
    expect(state.toss).toBe(1);
    expect(state.drop).toBe(1);
  });

  it('sends each piece flying once it is gnawed through', () => {
    for (let cut = 0; cut < CUTS; cut++) {
      const state = gnawState((cut + GNAW_SHARE + (1 - GNAW_SHARE) * 0.25) * CUT_SECONDS);
      expect(state.cuts).toBe(cut + 1);
      expect(state.gnaw).toBe(0);
      expect(state.toss).toBeCloseTo(0.25, 9);
    }
  });

  it('never gnaws while a piece is in the air', () => {
    for (let t = 0; t < LOOP_SECONDS; t += 0.013) {
      const state = gnawState(t);
      if (state.toss < 1) expect(state.gnaw).toBe(0);
      expect(state.cuts).toBeGreaterThanOrEqual(0);
      expect(state.cuts).toBeLessThanOrEqual(CUTS);
    }
  });

  it('drops a fresh log in after the last piece', () => {
    const state = gnawState(CUTS * CUT_SECONDS + DROP_SECONDS * 0.5);
    expect(state.cuts).toBe(0);
    expect(state.drop).toBeCloseTo(0.5, 9);
    expect(state.gnaw).toBe(0);
  });

  it('starts over when the loop is done', () => {
    const again = gnawState(LOOP_SECONDS + 0.01);
    expect(again.cuts).toBe(0);
    expect(again.gnaw).toBeCloseTo(gnawState(0.01).gnaw, 6);
    expect(again.drop).toBe(1);
    expect(gnawState(-0.5).cuts).toBe(0);
  });
});
