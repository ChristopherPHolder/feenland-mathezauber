import { describe, expect, it } from 'vite-plus/test';
import { ROUND_SECONDS, roundAt } from './paint-loader-world';

describe('the loading scene of Wet Paint!', () => {
  it('paints one round, and washes the next one', () => {
    expect(roundAt(0)).toEqual({ share: 0, washes: false });
    expect(roundAt(ROUND_SECONDS / 2)).toEqual({ share: 0.5, washes: false });
    expect(roundAt(ROUND_SECONDS * 1.25)).toEqual({ share: 0.25, washes: true });
    expect(roundAt(ROUND_SECONDS * 2).washes).toBe(false);
  });
});
