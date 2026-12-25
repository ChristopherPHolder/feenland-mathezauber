import { describe, expect, it } from 'vite-plus/test';
import {
  bottleButton,
  type Button,
  flatButton,
  LIFT,
  POT_Z,
  potionView,
  projectPotion,
  SHELF_Z,
  spotX,
  trackInset,
} from './potion-view';

/** The box of the scene on the windows that children play in. */
const BOXES = [
  ['a phone', 374, 480],
  ['a small phone', 304, 200],
  ['the smallest phone', 304, 130],
  ['a phone on its side', 400, 270],
  ['a small phone on its side', 300, 250],
  ['an iPad', 744, 560],
  ['an iPad on its side', 550, 560],
  ['a desk', 700, 700],
] as const;
const COUNTS = [1, 2, 3, 4, 5];

describe('the bottles on the shelf', () => {
  for (const [name, width, height] of BOXES)
    for (const timed of [false, true])
      it(`can be tapped on ${name}${timed ? ' under the time track' : ''}`, () => {
        const view = potionView(width, height, timed);
        const buttons = (at: (n: number, count: number) => Button) =>
          COUNTS.map((count) => Array.from({ length: count }, (_, n) => at(n, count)));
        const rows = [
          ...buttons((n, count) => bottleButton(view, n, count)),
          ...buttons((n, count) => flatButton(width, height, timed, n, count)),
        ];
        for (const row of rows)
          row.forEach(({ x, y, w, h }, n) => {
            expect(x - w / 2).toBeGreaterThanOrEqual(-2);
            expect(x + w / 2).toBeLessThanOrEqual(width + 2);
            expect(y + h / 2).toBeLessThanOrEqual(height + 6);
            // Two bottles never share a tap.
            const next = row[n + 1];
            if (next) expect(x + w / 2).toBeLessThanOrEqual(next.x - next.w / 2);
            expect(h).toBeGreaterThanOrEqual(44);
            if (height > 240) expect(w).toBeGreaterThanOrEqual(38);
          });
      });

  it('leaves the number over the cauldron free of the time track', () => {
    for (const [, width, height] of BOXES)
      expect(
        projectPotion(potionView(width, height, true), { x: 0, y: 3.4, z: POT_Z }).y,
      ).toBeGreaterThan(trackInset(width, height) - 6);
  });
  it('has the number of a picked bottle still under the same button', () => {
    const view = potionView(374, 480, false);
    const { x, y, h } = bottleButton(view, 1, 3);
    const tag = projectPotion(view, { x: spotX(1, 3), y: 1.05 + LIFT, z: SHELF_Z + 0.7 });
    expect(tag.x).toBeCloseTo(x);
    expect(Math.abs(tag.y - y)).toBeLessThan(h / 2);
  });
});
