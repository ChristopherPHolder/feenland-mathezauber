import { describe, expect, it } from 'vite-plus/test';
import {
  fillSquare,
  fits,
  isFull,
  MIDDLE,
  squareOf,
  squareSteps,
  wrongSides,
} from './express-squares';

const _ = null;

describe('the puzzle squares', () => {
  it('puts the sum of two neighbours on each side', () => {
    // 3 5
    // 1 4: top 8, right 9, bottom 5, left 4
    expect(squareOf([3, 5, 1, 4])).toEqual([3, 5, 1, 4, 8, 9, 5, 4]);
  });

  it('knows a wrong side, and does not call an empty one wrong', () => {
    expect(wrongSides([3, 5, 1, 4, 8, 9, 5, 4])).toEqual([]);
    expect(wrongSides([3, 5, 1, 4, 7, 9, 5, 4])).toEqual([4]);
    expect(wrongSides([3, 5, _, 4, 8, 9, 5, 4])).toEqual([]);
    expect(isFull([3, 5, _, 4, 8, 9, 5, 4])).toBe(false);
    expect(fits([3, 5, 1, 4, 8, 9, 5, 4])).toBe(true);
    expect(fits([3, 5, 1, 4, 8, 9, 5, 5])).toBe(false);
  });

  it('finds every way to fill the crates, with 0 as good as any other number', () => {
    const ways = fillSquare([_, _, _, _, 4, 5, 6, 5]);
    expect(ways.map((one) => one.slice(0, 4))).toEqual([
      [0, 4, 5, 1],
      [1, 3, 4, 2],
      [2, 2, 3, 3],
      [3, 1, 2, 4],
      [4, 0, 1, 5],
    ]);
    for (const way of ways) expect(fits(way)).toBe(true);
    // The sums across must match, or there is no way at all.
    expect(fillSquare([_, _, _, _, 4, 5, 6, 6])).toEqual([]);
  });

  it('can have a fifth sign in the middle, and then only one answer', () => {
    const square = squareOf([2, 3, 4, 1], true);
    expect(square).toEqual([2, 3, 4, 1, 5, 4, 5, 6, 3]);
    expect(fillSquare([_, _, _, _, 5, 4, 5, 6, 3])).toEqual([square]);
    // The four sides fit, the middle does not.
    expect(wrongSides([1, 4, 5, 0, 5, 4, 5, 6, 3])).toEqual([MIDDLE]);
    expect(isFull([1, 4, 5, 0, 5, 4, 5, 6, _])).toBe(false);
  });

  it('goes from side to side, and takes away where a crate is missing', () => {
    expect(squareSteps([3, 5, 1, 4, _, _, _, _]).every(({ minus }) => !minus)).toBe(true);
    const steps = squareSteps([3, _, _, 4, 8, _, 5, _]);
    expect(steps).toHaveLength(4);
    expect(steps.filter(({ minus }) => minus).map(({ field }) => field)).toEqual([1, 2]);
    // Nothing but signs: there is no first step, the child has to try.
    expect(squareSteps([_, _, _, _, 4, 5, 6, 5])).toEqual([]);
  });
});
