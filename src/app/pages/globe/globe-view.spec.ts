import { describe, expect, it } from 'vite-plus/test';
import { kmBetween } from './globe-geo';
import { drag, EUROPE_VIEW, globeLayout, holdView, placeUnder, show } from './globe-view';

const SIZES = [
  [366, 440],
  [740, 560],
  [420, 250],
] as const;

describe('the globe on the screen', () => {
  it('finds the place under a finger where it showed that place', () => {
    for (const [width, height] of SIZES)
      for (const zoom of ['world', 'europe'] as const) {
        const at = globeLayout(width, height, { zoom });
        const view = zoom === 'europe' ? EUROPE_VIEW : { lat: 25, lon: 170 };
        for (const place of [
          { lat: view.lat, lon: view.lon },
          { lat: view.lat + 12, lon: view.lon + 14 },
          { lat: view.lat - 10, lon: view.lon - 9 },
        ]) {
          const { x, y, front } = show(place, view, at);
          expect(front).toBeGreaterThan(0.5);
          expect(kmBetween(placeUnder(x, y, view, at)!, place)).toBeLessThan(1);
        }
      }
  });

  it('knows what is behind, and what is beside the globe', () => {
    const at = globeLayout(366, 440);
    expect(show({ lat: 0, lon: 180 }, { lat: 0, lon: 0 }, at).front).toBeLessThan(0);
    expect(placeUnder(2, 2, { lat: 0, lon: 0 }, at)).toBeNull();
  });

  it('keeps north on top and turns with the finger', () => {
    const at = globeLayout(366, 440);
    const view = { lat: 10, lon: 20 };
    const before = placeUnder(at.cx, at.cy, view, at)!;
    const { x, y } = show(before, drag(view, 30, 12, at, 'world'), at);
    expect(x - at.cx).toBeCloseTo(30, -1);
    expect(y - at.cy).toBeCloseTo(12, -1);
    expect(holdView({ lat: 120, lon: 190 }, 'world')).toEqual({ lat: 78, lon: -170 });
  });

  it('shows all of Europe close up, on every screen', () => {
    for (const [width, height] of SIZES) {
      const at = globeLayout(width, height, { zoom: 'europe', timed: true });
      // Lisbon, Reykjavik would be a turn away; Athens, Helsinki, Dublin.
      for (const [lat, lon] of [
        [38.7, -9.1],
        [38, 23.7],
        [60.2, 25],
        [53.3, -6.3],
      ] as const) {
        const { x, y } = show({ lat, lon }, EUROPE_VIEW, at);
        expect(x, `${lat} ${lon} in ${width}`).toBeGreaterThan(6);
        expect(x).toBeLessThan(width - 6);
        expect(y).toBeGreaterThan(at.cy - at.r);
        expect(y).toBeLessThan(height - 4);
      }
    }
  });
});
