import { describe, expect, it } from 'vite-plus/test';
import { layoutFor, type Paper, type Rect, type Shape, trackInset } from './agent-layout';

const SHAPES: readonly Shape[] = [
  { places: 3, paper: 'none', count: 0 },
  { places: 6, paper: 'none', count: 0 },
  { places: 9, paper: 'none', count: 0 },
  { places: 5, paper: 'corners', count: 0 },
  { places: 5, paper: 'alphabet', count: 0 },
  { places: 6, paper: 'wheel', count: 0 },
  { places: 5, paper: 'known', count: 1 },
  { places: 8, paper: 'known', count: 2 },
];
/** The boxes the scene gets, from the smallest phones to a large tablet. */
const BOXES = [
  [304, 250],
  [320, 300],
  [366, 420],
  [375, 330],
  [748, 560],
  [640, 600],
  [980, 900],
  [500, 320],
  [560, 330],
  [330, 262],
  [610, 480], // prettier-ignore
] as const;
const inside = (one: Rect, width: number, height: number) =>
  one.x >= 0 && one.y >= 0 && one.x + one.w <= width + 0.5 && one.y + one.h <= height + 0.5;

describe('the places in the hide-out', () => {
  for (const [width, height] of BOXES)
    for (const shape of SHAPES)
      for (const timed of [false, true])
        it(`${width} x ${height}, ${shape.places} letters, ${shape.paper}${timed ? ', timed' : ''}`, () => {
          const at = layoutFor(width, height, shape, { timed });
          expect(inside(at.machine, width, height), 'machine').toBe(true);
          expect(inside(at.key, width, height), 'key').toBe(true);
          expect(inside(at.strip, width, height)).toBe(true);
          // Nothing lies on something else.
          const { machine, key } = at;
          expect(at.beside ? key.x >= machine.x + machine.w : key.y >= machine.y + machine.h).toBe(
            true,
          );
          expect(at.top).toBe(timed ? trackInset(width, height) : 0);
          // The chameleon has a place under the time track, and is not too small to be seen.
          expect(at.perch.y - at.perch.size).toBeGreaterThanOrEqual(at.top - 1);
          expect(at.perch.size).toBeGreaterThan(height < 300 ? 22 : 40);
          // Every letter can be hit with a finger: a place is more than twice as high as wide.
          expect(at.cell).toBeGreaterThan(height < 270 && timed ? 22 : 24);
          if (shape.paper !== 'none') expect(key.h).toBeGreaterThan(56);
        });
  it('leaves the wheel enough room to read its letters', () => {
    const wheel: Paper = 'wheel';
    for (const [width, height] of BOXES) {
      const { key } = layoutFor(width, height, { places: 6, paper: wheel, count: 0 });
      // A ring, or the two straight rulers one below the other.
      expect(Math.min(key.w, key.h) >= 190 || key.h >= 100).toBe(true);
    }
  });
});
