import { describe, expect, it } from 'vite-plus/test';
import { hillLayout, slotBox, tileSize } from './pasture-hill-layout';
import { TOTAL_STAGES } from './pasture-levels';

const SIZES = [
  [366, 585],
  [800, 270],
  [790, 960],
  [1148, 560],
] as const;

describe('the hillside', () => {
  it.each(SIZES)('has room for every meadow at %i by %i', (width, height) => {
    const at = hillLayout(width, height, TOTAL_STAGES);
    expect(at.slots).toHaveLength(TOTAL_STAGES);
    const boxes = at.slots.map((slot) => slotBox(at, slot));
    boxes.forEach((box, n) => {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(height + 4);
      // A place to tap, and never two under one finger.
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
      for (const other of boxes.slice(n + 1)) {
        const wide = Math.min(box.x + box.width, other.x + other.width) - Math.max(box.x, other.x);
        const high =
          Math.min(box.y + box.height, other.y + other.height) - Math.max(box.y, other.y);
        expect(wide > 1 && high > 1, `${n}`).toBe(false);
      }
    });
  });

  it('fits a big meadow and a small one into the same place', () => {
    for (const [cols, rows] of [
      [6, 5],
      [1, 5],
      [6, 1],
      [2, 2],
    ]) {
      const size = tileSize({ cols, rows });
      expect(cols * size).toBeLessThan(0.9);
      expect(rows * size).toBeLessThan(0.9);
    }
  });
});
