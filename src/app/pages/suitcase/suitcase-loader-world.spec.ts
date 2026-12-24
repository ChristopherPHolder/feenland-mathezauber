import { describe, expect, it } from 'vite-plus/test';
import { HOP_SECONDS, LOOP_SECONDS, packState, SHUT_SECONDS } from './suitcase-loader-world';

describe('the loading scene', () => {
  it('packs four things, claps the lid shut on them and starts over', () => {
    expect(packState(0).flown).toEqual([0, 0, 0, 0]);
    expect(packState(HOP_SECONDS).flown[0]).toBe(1);
    expect(packState(HOP_SECONDS).flown[1]).toBe(0);
    const shut = LOOP_SECONDS - SHUT_SECONDS + 0.5;
    expect(packState(shut)).toMatchObject({ open: false, flown: [1, 1, 1, 1], back: 0 });
    expect(packState(LOOP_SECONDS - 0.01)).toMatchObject({ open: true, back: 1 });
    expect(packState(LOOP_SECONDS + 0.1).flown[0]).toBeCloseTo(packState(0.1).flown[0]);
  });

  it('never opens the lid to show the things while it is meant to be shut', () => {
    for (let t = 0; t < LOOP_SECONDS; t += 0.05) {
      const { open, flown } = packState(t);
      if (!open) expect(flown.every((one) => one === 1)).toBe(true);
    }
  });
});
