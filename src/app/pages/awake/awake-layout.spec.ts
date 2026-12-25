import { describe, expect, it } from 'vite-plus/test';
import { layoutFor, openingOf, project, trackInset, windowAt, windowBox } from './awake-layout';
import { awakeStages } from './awake-stages';

/** What the scene gets on a phone, a small phone on its side, a tablet and a wide window. */
const SIZES = [
  [390, 560],
  [320, 330],
  [370, 226],
  [532, 260],
  [768, 640],
  [1024, 440],
  [1180, 590],
] as const;
const houses = awakeStages.flatMap(({ searches }) =>
  searches.map(({ floors, cols, numbers }) => ({
    floors,
    cols,
    fixed: numbers === 'inOrder',
    plates: numbers !== 'none',
  })),
);

describe('where the windows are', () => {
  it.each(SIZES)('the whole house fits into %i × %i', (width, height) => {
    for (const house of houses)
      for (const timed of [false, true]) {
        const at = layoutFor(width, height, house, { timed });
        const name = `${house.floors}x${house.cols} ${timed}`;
        expect(at.cols * at.floors).toBe(house.floors * house.cols);
        if (house.fixed) expect([at.cols, at.floors]).toEqual([house.cols, house.floors]);
        const boxes = Array.from({ length: at.count }, (_, id) => windowBox(at, id));
        for (const box of boxes) {
          expect(box.x, name).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width, name).toBeLessThanOrEqual(width);
          expect(box.y, name).toBeGreaterThanOrEqual(timed ? trackInset(height) : 0);
          expect(box.y + box.height, name).toBeLessThanOrEqual(height);
        }
        // Neighbours never share a tap.
        const [a, b] = [boxes[0]!, boxes[1]!];
        expect(a.x + a.width, name).toBeLessThanOrEqual(b.x + 0.5);
        expect(boxes[at.cols]!.y + boxes[at.cols]!.height, name).toBeLessThanOrEqual(a.y + 0.5);
      }
  });

  it('is big enough for a finger on a phone, but for the street of a hundred', () => {
    for (const house of houses) {
      if (house.floors * house.cols > 20) continue;
      const { width, height } = windowBox(layoutFor(390, 500, house, { timed: true }), 0);
      expect(Math.min(width, height)).toBeGreaterThan(44);
    }
  });

  it('counts from the ground floor up and from left to right', () => {
    const at = layoutFor(390, 560, { floors: 4, cols: 5, fixed: true, plates: true });
    expect(windowAt(at, 1).x).toBeGreaterThan(windowAt(at, 0).x);
    expect(windowAt(at, 5).y).toBeGreaterThan(windowAt(at, 0).y);
    expect(project(at, 0, 1).y).toBeLessThan(project(at, 0, 0).y);
  });

  it('leaves the plate with the number its place under the window', () => {
    const at = layoutFor(390, 560, { floors: 3, cols: 4, fixed: false, plates: true });
    const { high, plate, y } = openingOf(at, true);
    expect(high / 2 - y + plate).toBeLessThan(at.floor / 2 + 0.05);
    expect(high).toBeGreaterThan(0.55);
  });
});
