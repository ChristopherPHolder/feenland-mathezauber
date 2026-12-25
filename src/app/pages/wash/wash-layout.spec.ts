import { describe, expect, it } from 'vite-plus/test';
import {
  cloudAt,
  layoutFor,
  lineAt,
  lineBox,
  lineUnder,
  partyAt,
  pegAt,
  placeAt,
  project,
  signAt,
  SOCK_HIGH,
  sockBox,
  sockUnder,
  spiderAt,
  trackInset,
} from './wash-layout';
import { MOST } from './wash-lines';

const BOXES = [
  { name: 'phone', width: 390, height: 440 },
  { name: 'small phone', width: 320, height: 250 },
  { name: 'phone on its side', width: 545, height: 320 },
  { name: 'smallest on its side', width: 350, height: 250 },
  { name: 'iPad', width: 768, height: 590 },
  { name: 'iPad on its side', width: 1024, height: 450 },
];
const COUNTS = [2, 3, 4, 5, 6];

describe('where everything hangs on the screen', () => {
  for (const { name, width, height } of BOXES)
    it(`shows every line, its socks, the sign and Wilma on a ${name}`, () => {
      for (const count of COUNTS)
        for (const timed of [false, true]) {
          const at = layoutFor(width, height, count, { timed });
          const points = [spiderAt(at), signAt(at)];
          for (let line = 0; line < count; line++) {
            const { left, right, y } = lineAt(at, line);
            points.push({ x: left, y }, { x: right, y });
            for (const n of [0, MOST - 1]) {
              const peg = pegAt(at, line, n, MOST);
              expect(peg.x - 0.5).toBeGreaterThan(left);
              expect(peg.x + 0.5).toBeLessThan(right);
              points.push({ x: peg.x, y: peg.y - SOCK_HIGH });
            }
          }
          for (const { x, y } of points) {
            const point = project(at, x, y);
            const where = `${count} lines, ${x} ${y}`;
            expect(point.x, where).toBeGreaterThan(0);
            expect(point.x, where).toBeLessThan(width);
            expect(point.y, where).toBeGreaterThan(timed ? trackInset(height) - 1 : 0);
            expect(point.y, where).toBeLessThan(height);
          }
        }
    });

  it('takes two columns only where that makes the socks bigger', () => {
    expect(layoutFor(390, 440, 5).cols).toBe(1);
    expect(layoutFor(1024, 450, 5).cols).toBe(2);
    expect(layoutFor(1024, 450, 2).cols).toBe(1);
  });

  it('finds the place under a pixel, and the sock under a finger', () => {
    for (const count of COUNTS) {
      const at = layoutFor(545, 320, count, { timed: true });
      for (let line = 0; line < count; line++)
        for (let n = 0; n < 5; n++) {
          const box = sockBox(at, line, n, 5);
          const place = placeAt(at, box.x + box.width / 2, box.y + box.height / 2);
          expect(lineUnder(at, place)).toBe(line);
          expect(sockUnder(at, line, 5, place)).toBe(n);
          // The button of a line holds those of its socks.
          const whole = lineBox(at, line);
          expect(box.x).toBeGreaterThanOrEqual(whole.x);
          expect(box.x + box.width).toBeLessThanOrEqual(whole.x + whole.width);
        }
      expect(lineUnder(at, { x: 0, y: at.top + 3 })).toBe(null);
      expect(sockUnder(at, 0, 1, { x: lineAt(at, 0).left, y: 0 })).toBe(null);
    }
  });

  it('gives every sock enough room for a finger', () => {
    for (const { width, height } of BOXES)
      for (const count of COUNTS) {
        const box = sockBox(layoutFor(width, height, count, { timed: true }), 0, 0, MOST);
        expect(box.height, `${width} × ${height}, ${count} lines`).toBeGreaterThan(24);
      }
  });

  it('lets the cloud come from outside to over the lines', () => {
    const at = layoutFor(390, 440, 3);
    expect(project(at, cloudAt(at, 0).x, 0).x).toBeLessThan(0);
    expect(cloudAt(at, 1).x).toBeCloseTo(0, 0);
    expect(cloudAt(at, 0.6).x).toBeGreaterThan(cloudAt(at, 0.3).x);
    expect(partyAt(at).size).toBeGreaterThan(2);
  });
});
