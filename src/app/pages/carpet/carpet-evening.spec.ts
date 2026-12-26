import { describe, expect, it } from 'vite-plus/test';
import { cloudAt, eveningOf, goneOf, heavensAt, mix, skyAt } from './carpet-evening';
import type { Loom } from './carpet-frame';
import { layoutFor } from './carpet-layout';

describe('the evening over the city', () => {
  it('gets later with the candle, and is golden again when the carpet flies in time', () => {
    expect(goneOf({ candle: null, mood: 'idle' as never })).toBeNull();
    expect(goneOf({ candle: 0.25, mood: 'idle' as never })).toBe(0.75);
    expect(goneOf({ candle: 0.25, mood: 'happy' })).toBe(0);
    expect(goneOf({ candle: 0, mood: 'happy' })).toBe(1);
  });
  it('without a clock depends on the lights of the city alone', () => {
    expect(eveningOf(null, 0)).toBe(0);
    expect(eveningOf(null, 1)).toBe(1);
    expect(eveningOf(0, 0.8)).toBe(-1);
    expect(eveningOf(1, 0)).toBe(1);
  });
  it('mixes the colours from gold to violet', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(skyAt(0)[0]).toBe('#7b6cc9');
    expect(new Set([-1, -0.5, 0, 0.5, 1].map(cloudAt)).size).toBe(5);
  });
  it('lets the sun sink and the moon rise, on every screen', () => {
    const loom = { room: 13, knots: 3, across: 2, down: 1 } as unknown as Loom;
    for (const [width, height] of [
      [390, 480],
      [1024, 500],
      [768, 640],
      [500, 260],
    ] as const) {
      const at = layoutFor(width, height, loom, true);
      const sun = [0, 0.25, 0.5, 0.75, 1].map((gone) => heavensAt(at, gone).sun.y);
      for (let n = 1; n < sun.length; n++) expect(sun[n]).toBeGreaterThan(sun[n - 1]!);
      const { moon } = heavensAt(at, 1);
      expect(moon.y).toBeLessThan(heavensAt(at, 0.4).moon.y);
      expect(moon.y).toBeLessThan(at.beam);
    }
  });
});
