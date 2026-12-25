import { describe, expect, it } from 'vite-plus/test';
import { layTable as lay, onPlate, planTable, TABLE_PLATE, tableBoxes } from './picnic-table';
import { trackInset } from './picnic-view';

/** Scenes from the smallest phone to a big iPad, upright and sideways. */
const BOXES = [
  [300, 190],
  [300, 260],
  [355, 330],
  [370, 560],
  [420, 300],
  [560, 260],
  [640, 620],
  [768, 780],
  [780, 700],
];
const layTable = (count: number, width: number, height: number, timed: boolean) =>
  lay(count, planTable(count, width, height), width, height, timed);
const COUNTS = [2, 3, 4, 5, 6, 8, 10];

describe('the plates and the basket while berries are shared', () => {
  it('shows every plate, its friend and the basket, below the time track', () => {
    for (const [width, height] of BOXES)
      for (const count of COUNTS) {
        const { plates, basket } = tableBoxes(layTable(count, width, height, true));
        expect(plates).toHaveLength(count);
        for (const box of [...plates, basket]) {
          const name = `${count} plates in ${width}x${height}`;
          expect(box.left, name).toBeGreaterThanOrEqual(0);
          expect(box.left + box.width, name).toBeLessThanOrEqual(width);
          expect(box.top, name).toBeGreaterThan(trackInset(width, height));
          expect(box.top + box.height, name).toBeLessThanOrEqual(height);
        }
      }
  });

  it('keeps the plates and the basket apart', () => {
    for (const [width, height] of BOXES)
      for (const count of COUNTS) {
        const { plates, basket } = layTable(count, width, height, false);
        const apart = (a: { x: number; z: number }, b: { x: number; z: number }) =>
          Math.hypot(a.x - b.x, a.z - b.z);
        plates.forEach((plate, index) => {
          for (const other of plates.slice(index + 1))
            expect(apart(plate, other)).toBeGreaterThan(TABLE_PLATE * 2.1);
          expect(apart(plate, basket)).toBeGreaterThan(TABLE_PLATE + 0.6);
        });
      }
  });

  it('leaves the plates where they are when the card grows', () => {
    const plan = planTable(4, 768, 700);
    const [low, tall] = [lay(4, plan, 768, 420, true), lay(4, plan, 768, 700, true)];
    expect(low.plates).toEqual(tall.plates);
    expect(tableBoxes(low).plates[0].width).toBeLessThan(tableBoxes(tall).plates[0].width);
  });

  it('makes the plates big enough to count on, even ten on a phone', () => {
    const size = (count: number, width: number, height: number) =>
      tableBoxes(layTable(count, width, height, true)).plates[0].width;
    expect(size(4, 768, 780)).toBeGreaterThan(170);
    expect(size(10, 370, 560)).toBeGreaterThan(60);
  });

  it('keeps every berry on its plate, clear of the others', () => {
    for (let count = 1; count <= 30; count++) {
      const spots = Array.from({ length: count }, (_, index) => onPlate(index, count));
      for (const { x, y } of spots) expect(Math.hypot(x, y)).toBeLessThan(0.82);
      const gaps = spots.flatMap((a, i) =>
        spots.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y)),
      );
      if (gaps.length) expect(Math.min(...gaps)).toBeGreaterThan(0.2);
    }
  });
});
