import { describe, expect, it } from 'vite-plus/test';
import {
  MAP_SIZE,
  nearestSpot,
  pumpSpot,
  sizeLayout,
  skyLayout,
  type Spot,
  wideLayout,
} from './planets-layout';
import { type Body, EARTHS, PLANETS } from './planets-sky';

/** The scene on the screens the game is played on, from a small phone to a big tablet. */
const SCREENS = [
  [320, 250],
  [366, 330],
  [366, 460],
  [500, 300],
  [330, 230],
  [744, 560],
  [1000, 440],
  [1160, 600],
] as const;
const inside = ({ x, y, hit }: Spot, width: number, height: number) =>
  x - hit >= -2 && x + hit <= width + 2 && y - hit >= -2 && y + hit <= height + 2;

describe('planets-layout', () => {
  it.each(SCREENS)('keeps every planet on a screen of %i x %i, and none on another', (w, h) => {
    for (const count of [4, 6, 8])
      for (const timed of [false, true]) {
        const at = skyLayout(w, h, count, { timed });
        at.spots.forEach((spot, n) => {
          expect(inside(spot, w, h)).toBe(true);
          expect(spot.hit).toBeGreaterThanOrEqual(24);
          at.spots.slice(n + 1).forEach((other, m) => {
            const away = Math.hypot(spot.x - other.x, spot.y - other.y);
            const sizes = MAP_SIZE[PLANETS[n]!] + MAP_SIZE[PLANETS[n + 1 + m]!];
            expect(away).toBeGreaterThan(at.unit * sizes);
          });
        });
      }
  });

  it.each(SCREENS)('lets a finger on a pump be a finger on its planet on %i x %i', (w, h) => {
    const { spots, unit } = skyLayout(w, h, 8, { timed: true });
    PLANETS.forEach((planet, n) => {
      const pump = pumpSpot(spots[n]!, planet, unit);
      expect(Math.hypot(pump.x - spots[n]!.x, pump.y - spots[n]!.y)).toBeLessThan(
        spots[n]!.hit + unit * 0.1,
      );
      expect(pump.x - pump.r).toBeGreaterThan(-2);
      expect(pump.y + pump.r).toBeLessThan(h + 2);
      spots.forEach((other, m) => {
        if (m !== n)
          expect(Math.hypot(pump.x - other.x, pump.y - other.y)).toBeGreaterThan(
            unit * MAP_SIZE[PLANETS[m]!],
          );
      });
    });
  });

  it('goes further away from the Sun with every path, near and from afar', () => {
    const near = skyLayout(744, 560, 8);
    for (const at of [near, wideLayout(near)]) {
      const away = at.spots.map(({ x, y }) => Math.hypot(x - at.sun.x, y - at.sun.y));
      expect([...away].sort((a, b) => a - b)).toEqual(away);
      expect(away[0]).toBeGreaterThan(at.sun.r);
    }
  });

  it('shows the whole system from afar', () => {
    const far = wideLayout(skyLayout(366, 460, 8));
    expect(far.sun.x - far.paths.at(-1)!).toBeGreaterThan(0);
    expect(far.sun.x + far.paths.at(-1)!).toBeLessThan(366);
  });

  it.each(SCREENS)('lays rings that are true to scale on a screen of %i x %i', (w, h) => {
    const sets: readonly (readonly Body[])[] = [
      ['mercury', 'earth', 'jupiter'],
      ['earth', 'jupiter', 'sun'],
      ['mercury', 'mars', 'earth', 'neptune', 'jupiter'],
      ['mercury', 'mars', 'venus', 'earth', 'neptune', 'uranus', 'saturn', 'jupiter'],
    ];
    for (const rings of sets) {
      const { spots, earth, names } = sizeLayout(w, h, rings, { timed: true });
      spots.forEach((spot, n) => {
        expect(inside(spot, w, h)).toBe(true);
        expect(spot.r * 2).toBeCloseTo(EARTHS[rings[n]!] * earth, 5);
        expect(names[n]!.y).toBeLessThan(h);
        spots.slice(n + 1).forEach((other) => {
          const apart = Math.hypot(spot.x - other.x, spot.y - other.y);
          expect(apart).toBeGreaterThan(spot.hit + other.hit - 1);
        });
      });
      // The big ones are really big.
      expect(spots.at(-1)!.r).toBeGreaterThan(h * 0.13);
    }
  });

  it('finds the path under a planet that is let go', () => {
    const { spots } = skyLayout(744, 560, 8);
    expect(nearestSpot(spots, { x: spots[4]!.x + 10, y: spots[4]!.y - 12 })).toBe(4);
    expect(nearestSpot([spots[0]!], { x: 0, y: 0 })).toBeNull();
  });
});
