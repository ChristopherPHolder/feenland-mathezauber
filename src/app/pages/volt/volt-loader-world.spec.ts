import { describe, expect, it } from 'vite-plus/test';
import { BULBS, shineAt } from './volt-loader-world';

describe('the loading scene of The Dark Doll’s House', () => {
  it('lights one bulb after the other, and begins again in the dark', () => {
    for (const bulb of [0, 1, 2]) {
      expect(shineAt(bulb, 0)).toBe(0);
      expect(shineAt(bulb, 0.85)).toBe(1);
      expect(shineAt(bulb, 1)).toBe(0);
      expect(shineAt(bulb, BULBS[bulb]! - 0.01)).toBe(0);
    }
    expect(shineAt(0, 0.4)).toBe(1);
    expect(shineAt(1, 0.4)).toBe(0);
  });
});
