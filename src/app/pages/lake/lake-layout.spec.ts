import { describe, expect, it } from 'vite-plus/test';
import { layoutFor, padBox, project, rivalSize } from './lake-layout';

const GRIDS = [
  { cols: 4, rows: 4 },
  { cols: 6, rows: 6 },
];
/** The lake's box on the screens it is made for. */
const BOXES: readonly (readonly [string, number, number])[] = [
  ['iPad upright', 744, 602],
  ['iPad on its side', 826, 664],
  ['a low iPad window', 670, 534],
  ['phone', 366, 434],
  ['small phone', 351, 290],
  ['phone on its side', 562, 260],
  ['small phone on its side', 385, 250],
];

describe('where everything lies on the lake', () => {
  it.each(BOXES)('%s: all pads and the rival are in the picture', (_, width, height) => {
    for (const grid of GRIDS) {
      const at = layoutFor(width, height, grid);
      for (let pad = 0; pad < grid.cols * grid.rows; pad++) {
        const box = padBox(at, pad, true);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.y).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
        expect(box.y + box.height).toBeLessThanOrEqual(height);
        expect(box.label.y).toBeGreaterThan(0);
      }
      const size = rivalSize(grid);
      const head = project(at, at.rival.x, 1.3 * size, at.rival.z - 0.3 * size);
      expect(head.y).toBeGreaterThanOrEqual(0);
      expect(head.x - 0.6 * size * at.scale).toBeGreaterThanOrEqual(0);
    }
  });

  it.each(BOXES)('%s: a finger finds its pad', (_, width, height) => {
    for (const grid of GRIDS) {
      const at = layoutFor(width, height, grid);
      const boxes = Array.from({ length: grid.cols * grid.rows }, (__, pad) => padBox(at, pad));
      for (const box of boxes) {
        expect(box.width).toBeGreaterThanOrEqual(30);
        expect(box.height).toBeGreaterThanOrEqual(25);
      }
      // No two pads lie on each other.
      const [first, right] = boxes;
      expect(first!.x + first!.width).toBeLessThan(right!.x + 0.5);
      expect(first!.y + first!.height).toBeLessThan(boxes[grid.cols]!.y + 0.5);
    }
  });

  it('puts the rival beside the pads where the box is wide and low', () => {
    expect(layoutFor(562, 260, GRIDS[1]!).rival.aside).toBe(true);
    expect(layoutFor(366, 434, GRIDS[0]!).rival.aside).toBe(false);
  });
});
