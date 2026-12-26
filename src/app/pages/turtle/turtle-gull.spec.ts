import { describe, expect, it } from 'vite-plus/test';
import { flatGull, gullPlace, lifted, wayOfGull } from './turtle-gull-way';
import { layoutFor, project, RIM } from './turtle-layout';

const BOXES = [
  { name: 'phone', width: 390, height: 440 },
  { name: 'phone on its side', width: 510, height: 270 },
  { name: 'iPad', width: 768, height: 500 },
  { name: 'iPad on its side', width: 1024, height: 340 },
];
const steps = Array.from({ length: 201 }, (_, n) => n / 200);

describe('the gull over the sea', () => {
  for (const { name, width, height } of BOXES)
    it(`flies round the shell and never over its middle fields, on a ${name}`, () => {
      const at = layoutFor(width, height, { cols: 5, rows: 5 }, { timed: true });
      for (const gone of steps) {
        const { x, z } = gullPlace(at, gone);
        expect(Math.max(Math.abs(x), Math.abs(z))).toBeGreaterThan(2.1);
        const { bird } = flatGull(at, gone);
        expect(bird.y).toBeGreaterThan(0);
        expect(bird.y).toBeLessThan(height + 0.2 * at.scale);
        expect(bird.x).toBeGreaterThan(-0.6 * at.scale);
        expect(bird.x).toBeLessThan(width + 0.6 * at.scale);
      }
    });
  it('gets bigger and lower all the time, and ends in front of the shell', () => {
    const at = layoutFor(768, 500, { cols: 5, rows: 5 }, { timed: true });
    const way = steps.map((gone) => gullPlace(at, gone));
    way.slice(1).forEach(({ size, y }, n) => {
      expect(size).toBeGreaterThan(way[n]!.size);
      expect(y).toBeLessThan(way[n]!.y);
    });
    expect(way[0]!.size).toBeLessThan(way.at(-1)!.size * 0.6);
    expect(way.at(-1)!.z).toBeGreaterThan(2.5 + RIM);
    // Her beak points along the front of the shell then: that is where she swoops.
    expect(Math.cos(way.at(-1)!.turn) * wayOfGull(at)).toBeGreaterThan(0.3);
  });
  it('shows at the same point from every height', () => {
    const at = layoutFor(768, 500, { cols: 5, rows: 5 });
    for (const y of [0.8, 2, 3.6]) {
      const up = lifted(2.4, -3.1, y);
      const [high, low] = [project(at, up.x, up.y, up.z), project(at, 2.4, 0, -3.1)];
      expect(high.x).toBeCloseTo(low.x, 4);
      expect(high.y).toBeCloseTo(low.y, 4);
    }
  });
  it('never turns the long way round between two ticks without depth', () => {
    const at = layoutFor(390, 440, { cols: 4, rows: 4 }, { timed: true });
    const turns = steps.map((gone) => flatGull(at, gone).degrees);
    turns.slice(1).forEach((turn, n) => expect(Math.abs(turn - turns[n]!)).toBeLessThan(40));
  });
});
