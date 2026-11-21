import { describe, expect, it } from 'vite-plus/test';
import { LIGHT_SECONDS, paneLight } from './glass-loader-world';

describe('glass loader motion', () => {
  it('lights the panes one after another', () => {
    const at = LIGHT_SECONDS * 0.2;
    expect(paneLight(at, 0)).toBe(1);
    expect(paneLight(at, 8)).toBe(0);
    expect(paneLight(LIGHT_SECONDS * 0.85, 8)).toBe(1);
  });

  it('dims and starts over', () => {
    expect(paneLight(LIGHT_SECONDS * 0.99, 0)).toBeLessThan(0.2);
    expect(paneLight(LIGHT_SECONDS * 1.01, 0)).toBe(0);
  });
});
