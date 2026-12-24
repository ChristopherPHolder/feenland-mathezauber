import { describe, expect, it } from 'vite-plus/test';
import { roundMarkAt, stripMarkAt, strokeCuts } from './picnic-knife';

/** A point on a round board at `mark` (of 12, clockwise from the top), `reach` radii out. */
const at = (mark: number, reach: number) => {
  const angle = (mark / 12) * Math.PI * 2;
  const r = (reach * 50) / 124;
  return { x: 0.5 + Math.sin(angle) * r, y: 0.5 - Math.cos(angle) * r };
};
/** A point along a bar at mark `m`. */
const along = (m: number, y = 0.5) => ({ x: (4 + (112 * m) / 12) / 120, y });

describe('picnic knife', () => {
  it('finds the mark nearest a point on a pie', () => {
    expect(roundMarkAt(at(3, 1))).toEqual({ mark: 3, reach: expect.closeTo(1) });
    expect(roundMarkAt(at(9, 0.8)).mark).toBe(9);
    expect(roundMarkAt(at(11.6, 1)).mark).toBe(0);
    expect(roundMarkAt(at(4.4, 1)).mark).toBe(4);
  });

  it('finds the mark nearest a point along a bar, never the ends', () => {
    expect(stripMarkAt(along(6))).toBe(6);
    expect(stripMarkAt(along(2.4))).toBe(2);
    expect(stripMarkAt({ x: 0, y: 0.5 })).toBe(1);
    expect(stripMarkAt({ x: 1, y: 0.5 })).toBe(11);
  });

  it('cuts a pie where a stroke from the middle reaches the rim', () => {
    expect(strokeCuts(true, [at(3, 0.1), at(3, 0.5), at(3, 1)])).toEqual([3]);
  });

  it('cuts a pie where a stroke from the rim came in, when it ends in the middle', () => {
    expect(strokeCuts(true, [at(4, 1), at(4, 0.5), at(4, 0.1)])).toEqual([4]);
  });

  it('cuts both ends of a swipe right across a pie', () => {
    expect(
      strokeCuts(true, [at(3, 1), at(3, 0.2), at(9, 0.2), at(9, 1)]).sort((a, b) => a - b),
    ).toEqual([3, 9]);
  });

  it('never cuts the top, which is always cut', () => {
    expect(strokeCuts(true, [at(0, 1), at(0, 0.1), at(6, 1)])).toEqual([6]);
  });

  it('follows the knife round the rim and cuts where it stops', () => {
    expect(strokeCuts(true, [at(2, 1), at(3, 1), at(5, 1)])).toEqual([5]);
  });

  it('cuts nothing when the stroke stays in the middle', () => {
    expect(strokeCuts(true, [at(2, 0.1), at(5, 0.2)])).toEqual([]);
    expect(strokeCuts(true, [])).toEqual([]);
  });

  it('finds sixteen marks when there are eighths to cut', () => {
    const eighth = (mark: number, reach: number) => at((mark * 12) / 16, reach);
    expect(strokeCuts(true, [eighth(2, 0.1), eighth(2, 1)], 16)).toEqual([2]);
    expect(
      strokeCuts(true, [eighth(6, 1), eighth(6, 0.1), eighth(14, 1)], 16).sort((a, b) => a - b),
    ).toEqual([6, 14]);
  });

  it('cuts a bar where the stroke ends, down across it or along it', () => {
    expect(strokeCuts(false, [along(4, 0), along(4, 1)])).toEqual([4]);
    expect(strokeCuts(false, [along(1), along(5), along(8)])).toEqual([8]);
  });
});
