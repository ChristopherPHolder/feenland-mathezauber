import { describe, expect, it } from 'vite-plus/test';
import { cometLane, cometPlace } from './planets-comet-way';
import { skyLayout, trackInset } from './planets-layout';

const BOXES = [
  { name: 'phone', width: 390, height: 500 },
  { name: 'small phone', width: 320, height: 300 },
  { name: 'phone on its side', width: 520, height: 250 },
  { name: 'iPad', width: 768, height: 560 },
  { name: 'iPad on its side', width: 1024, height: 410 },
];
const steps = Array.from({ length: 101 }, (_, n) => n / 100);

describe('the comet on its way', () => {
  for (const { name, width, height } of BOXES)
    for (const count of [4, 6, 8])
      it(`never touches one of ${count} places on a ${name}`, () => {
        const task = { kind: 'sky', seats: Array(count).fill(null), rings: [] } as const;
        const lane = cometLane(task, width, height);
        const { spots } = skyLayout(width, height, count, { timed: true });
        for (const gone of steps) {
          const { x, y, r } = cometPlace(lane, gone);
          expect(x).toBeLessThan(width);
          expect(y - r).toBeGreaterThan(trackInset(height));
          for (const spot of spots)
            expect(Math.hypot(spot.x - x, spot.y - y)).toBeGreaterThan(spot.r + r * 0.8);
        }
      });
  for (const { name, width, height } of BOXES)
    it(`flies towards the Sun on a ${name}, so its tail points away from it`, () => {
      const task = { kind: 'sky', seats: Array(6).fill(null), rings: [] } as const;
      const lane = cometLane(task, width, height);
      const { sun } = skyLayout(width, height, 6, { timed: true });
      const away = steps.map((gone) => {
        const { x, y } = cometPlace(lane, gone);
        return Math.hypot(sun.x - x, sun.y - y);
      });
      away.slice(1).forEach((far, n) => expect(far).toBeLessThan(away[n]!));
      for (const gone of steps) {
        const { x, y, turn } = cometPlace(lane, gone);
        const toSun = Math.atan2(y - sun.y, sun.x - x);
        expect(Math.cos(turn - toSun)).toBeGreaterThan(0.6);
      }
    });
  it('grows all the time, from a small light in the upper right corner', () => {
    const task = { kind: 'sizes', seats: [], rings: ['mars', 'earth', 'saturn'] } as const;
    const way = steps.map((gone) => cometPlace(cometLane(task, 390, 500), gone));
    way.slice(1).forEach(({ r }, n) => expect(r).toBeGreaterThan(way[n]!.r));
    expect(way[0]!.r).toBeLessThan(way.at(-1)!.r / 3);
    expect(way[0]!.x).toBeGreaterThan(330);
    expect(way[0]!.y).toBeLessThan(trackInset(500) + 60);
    expect(way.at(-1)!.x).toBeLessThan(200);
  });
});
