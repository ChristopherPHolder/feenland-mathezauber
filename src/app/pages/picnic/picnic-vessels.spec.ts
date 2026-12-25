import { describe, expect, it } from 'vite-plus/test';
import { frac } from './fractions';
import { trackInset } from './picnic-view';
import { answerPlace, flatVessel, vesselView, written } from './picnic-vessels';

const BOXES = [
  [300, 190],
  [300, 260],
  [370, 560],
  [560, 260],
  [768, 780],
];

describe('the jug and the clock', () => {
  it('writes the litre and the hours inside the picture, below the time track', () => {
    for (const [width, height] of BOXES)
      for (const vessel of ['litre', 'hour'] as const) {
        const view = vesselView(vessel, width, height, true);
        for (const { x, y, size, text } of written(view, vessel)) {
          const name = `${text} in ${width}x${height}`;
          expect(x, name).toBeGreaterThan(size);
          expect(x, name).toBeLessThan(width - size);
          expect(y, name).toBeGreaterThan(trackInset(width, height));
          expect(y, name).toBeLessThan(height - size / 2);
        }
      }
  });

  it('puts the quarters where a clock has them', () => {
    const [twelve, three, six, nine] = written(vesselView('hour', 600, 600, false), 'hour');
    expect(twelve.y).toBeLessThan(three.y);
    expect(six.y).toBeGreaterThan(three.y);
    expect(three.x).toBeGreaterThan(nine.x);
    expect(three.y).toBeCloseTo(nine.y);
  });

  it('sets the answer beside the line the juice reaches', () => {
    const view = vesselView('litre', 600, 600, false);
    const [half, more] = [frac(1, 2), frac(3, 4)].map((f) => answerPlace(view, 'litre', f));
    expect(more.y).toBeLessThan(half.y);
    expect(more.y).toBeGreaterThan(written(view, 'litre')[0].y);
  });

  it('keeps the flat drawing in the scene', () => {
    for (const [width, height] of BOXES) {
      const box = flatVessel(width, height, true);
      expect(box.top).toBeGreaterThanOrEqual(trackInset(width, height));
      expect(box.top + box.height).toBeLessThanOrEqual(height);
      expect(box.width).toBeGreaterThan(80);
    }
  });
});
