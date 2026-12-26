import { describe, expect, it } from 'vite-plus/test';
import type { Gate } from './maze-board';
import { cellBox, gateAt, layoutFor, project } from './maze-layout';
import { lightRadius, onFloor, sleepersFor, sleepOf } from './maze-sleep';

const gates: Gate[] = ([1, -1] as const).flatMap((way) => [
  { lie: 'row', line: 1, way },
  { lie: 'col', line: 1, way },
]);
const SCREENS = [[390, 640], [768, 700], [700, 610], [560, 330], [390, 500]] as const; // prettier-ignore

describe('the library that falls asleep', () => {
  it('finds room for some books on every screen, clear of the floor and the arrows', () => {
    for (const [w, h] of SCREENS)
      for (const size of [3, 5]) {
        const at = layoutFor(w, h, size, { timed: true });
        const books = sleepersFor(at, gates, true);
        expect(books.length, `${w}x${h} ${size}`).toBeGreaterThanOrEqual(4);
        const from = cellBox(at, 0);
        const to = cellBox(at, size * size - 1);
        for (const { x, y, size: s } of books) {
          const inside = x + s / 2 > from.x && x - s / 2 < to.x + to.width && y > from.y && y - s < to.y + to.height; // prettier-ignore
          expect(inside).toBe(false);
          for (const gate of gates) {
            const { x: gx, y: gy, size: gs } = gateAt(at, gate);
            expect(Math.abs(gx - x) >= (s + gs) / 2 || gy - gs / 2 >= y || gy + gs / 2 <= y - s).toBe(true); // prettier-ignore
          }
        }
      }
  });

  it('puts one book after the other to sleep', () => {
    const asleep = (gone: number) => Array.from({ length: 10 }, (_, n) => sleepOf(gone, n, 10)).reduce((sum, one) => sum + one, 0); // prettier-ignore
    expect(asleep(0)).toBe(0);
    expect(asleep(1)).toBeCloseTo(10);
    expect(asleep(0.5)).toBeGreaterThan(3.5);
    expect(asleep(0.5)).toBeLessThan(6.5);
    expect(sleepOf(0.3, 0, 10)).toBeGreaterThan(sleepOf(0.3, 9, 10));
  });

  it('finds the place on the floor under a pixel', () => {
    const at = layoutFor(390, 640, 3);
    const { x, z } = onFloor(at, 40, 560, -0.24);
    const seen = project(at, x, -0.24, z);
    expect(seen.x).toBeCloseTo(40, 0);
    expect(seen.y).toBeCloseTo(560, 0);
  });

  it('never takes the light off the floor of pieces', () => {
    const at = layoutFor(700, 610, 5);
    expect(lightRadius(at, 0)).toBeGreaterThan(Math.hypot(350, 305));
    expect(lightRadius(at, 0.5)).toBeGreaterThan(lightRadius(at, 0.9));
    expect(lightRadius(at, 1)).toBeGreaterThan(at.scale * 2.5 * 1.3);
  });
});
