import { describe, expect, it } from 'vite-plus/test';
import { FLOOR, inside, toScreen, toSheet, trackInset, xrayLayout } from './xray-layout';

/** The box of the scene on the windows that children play in. */
const BOXES = [
  ['a phone', 366, 480],
  ['a small phone', 351, 330],
  ['the smallest phone', 296, 230],
  ['the smallest phone on its side', 300, 194],
  ['a phone on its side', 500, 300],
  ['an iPad on its side', 683, 560],
  ['an iPad', 744, 610],
  ['a desk', 860, 700],
] as const;

describe('where the patient stands', () => {
  for (const [name, width, height] of BOXES)
    for (const timed of [false, true])
      it(`fits on ${name}${timed ? ', under the time track' : ''}`, () => {
        const top = timed ? trackInset(height) : 0;
        const whole = xrayLayout(width, height, { near: false, timed });
        const [left, head] = toScreen(whole, [0, 0]);
        const [right, floor] = toScreen(whole, [120, FLOOR]);
        expect(left).toBeGreaterThanOrEqual(0);
        expect(right).toBeLessThanOrEqual(width);
        expect(head).toBeGreaterThanOrEqual(top);
        expect(floor).toBeLessThan(height);
        // The child comes closer, and is seen from its hair to its hip.
        const near = xrayLayout(width, height, { near: true, timed });
        expect(near.scale).toBeGreaterThan(whole.scale * 1.2);
        expect(toScreen(near, [60, 5])[1]).toBeGreaterThan(top);
        expect(toScreen(near, [60, 86])[1]).toBeLessThanOrEqual(height);
      });

  it('goes from the sheet to the screen and back', () => {
    const at = xrayLayout(366, 480, { near: false, timed: true });
    const [x, y] = toSheet(at, toScreen(at, [33, 71]));
    expect(x).toBeCloseTo(33);
    expect(y).toBeCloseTo(71);
  });
  it('keeps the light in the picture', () => {
    const at = xrayLayout(500, 300, { near: false, timed: false });
    for (const far of [
      [-900, -900],
      [900, 900],
    ] as const) {
      // prettier-ignore
      const [x, y] = toScreen(at, inside(at, far));
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(500);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(300);
    }
    expect(inside(at, [60, 60])).toEqual([60, 60]);
  });
});
