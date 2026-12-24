import { describe, expect, it } from 'vite-plus/test';
import { grabbedHand } from './clock-dial';
import { DIAL, dialBox, dialPlace, LINE_FOOT } from './clock-frame';

describe('where the clock face sits', () => {
  // Boards measured in play: a phone with iPhone insets (set and typing turns), both iPads,
  // a phone on its side.
  const boards = [
    [366, 397],
    [366, 190],
    [796, 778],
    [648, 665],
    [420, 300],
  ] as const;

  it('leaves room for the whole roof above the face', () => {
    for (const [width, height] of boards) {
      const { radius, cy } = dialPlace(width, height);
      expect(radius).toBeGreaterThan(0);
      expect(cy * height - DIAL.roof * radius).toBeGreaterThanOrEqual(5.9);
      expect(cy).toBeLessThanOrEqual(DIAL.lowest);
    }
  });

  it('keeps the face as big as before where the roof already fits', () => {
    const { radius, cy } = dialPlace(1000, 2000);
    expect(radius).toBe(DIAL.maxShare * 1000);
    expect(cy).toBeGreaterThanOrEqual(DIAL.cy);
    const box = dialBox(1000, 2000);
    expect(box.left + box.size / 2).toBe(500);
    expect(box.top + box.size / 2).toBeCloseTo(cy * 2000);
  });
});

describe('the clock face above a time line', () => {
  it('keeps the whole face and its rim in view above the line on an upright phone', () => {
    const [width, height] = [366, 397];
    const { radius, cy } = dialPlace(width, height, LINE_FOOT);
    const free = height - LINE_FOOT;
    expect(cy * height + radius * 1.16).toBeLessThanOrEqual(free);
    expect(cy * height - radius * 1.16).toBeGreaterThanOrEqual(0);
    // Moving in on the face makes its numbers bigger, never smaller.
    expect(radius).toBeGreaterThan(dialPlace(width, height).radius);
  });

  it('leaves the tower alone where the line covers nothing, or needs all the room', () => {
    expect(dialPlace(648, 665, 20)).toEqual(dialPlace(648, 665));
    expect(dialPlace(366, 150, LINE_FOOT)).toEqual(dialPlace(366, 150));
  });
});

describe('grabbing a hand', () => {
  const noon = { hour: 0, minute: 0 };

  it('gives the outer ring to the long hand and the inner ring to the short one', () => {
    expect(grabbedHand({ x: 0, y: -85 }, noon)).toBe('minute');
    expect(grabbedHand({ x: 0, y: -38 }, noon)).toBe('hour');
  });

  it('takes the hand the touch points along inside the inner ring', () => {
    // 3:30: the short hand between 3 and 4, the long hand on the 6.
    const halfPastThree = { hour: 105, minute: 180 };
    expect(grabbedHand({ x: 0, y: 40 }, halfPastThree)).toBe('minute');
    expect(grabbedHand({ x: 38, y: 10 }, halfPastThree)).toBe('hour');
  });
});
