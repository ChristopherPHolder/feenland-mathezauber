import { describe, expect, it } from 'vite-plus/test';
import { hopKind, hopLine, hopsDone, hopSize, openTargets, tapHop } from './clock-hops';
import { at } from './clock-time';

describe('building the hops on the time line', () => {
  it('counts on: to the full hour, whole hours, then the rest', () => {
    const line = hopLine(at(3, 40), at(5, 15));
    expect(line.stops).toEqual([at(3, 40), at(4), at(5), at(5, 15)]);
    expect(line.targets).toEqual([at(4), at(5), at(5, 15)]);
    expect([0, 1, 2].map((index) => hopSize(line, index))).toEqual([20, 60, 15]);
    expect([0, 1, 2].map((index) => hopKind(line, index))).toEqual(['count', 'hour', 'count']);
  });

  it('counts back from now: to the full hour, whole hours, then back to the start', () => {
    const line = hopLine(at(5, 40), at(7, 15), 'back');
    expect(line.from).toBe(at(7, 15));
    expect(line.stops).toEqual([at(7, 15), at(7), at(6), at(5, 40)]);
    expect(line.targets).toEqual([at(5, 40), at(6), at(7)]);
    expect([0, 1, 2].map((index) => hopSize(line, index))).toEqual([15, 60, 20]);
  });

  it('crosses noon on the 24-hour clock', () => {
    const line = hopLine(at(11, 40), at(13, 5));
    expect(line.stops).toEqual([at(11, 40), at(12), at(13), at(13, 5)]);
  });

  it('tells the rule for a hop that skips the full hour or more than one hour', () => {
    const line = hopLine(at(3, 40), at(5, 15));
    expect(tapHop(line, 0, at(4))).toBe('right');
    expect(tapHop(line, 0, at(5))).toBe('fullHour');
    expect(tapHop(line, 0, at(5, 15))).toBe('fullHour');
    expect(tapHop(line, 1, at(5, 15))).toBe('hourByHour');
    expect(tapHop(line, 1, at(4))).toBe('behind');
    expect(tapHop(line, 1, at(5))).toBe('right');
  });

  it('offers only the stops ahead, and never just one until the last hop', () => {
    const line = hopLine(at(3, 40), at(4, 15));
    expect(openTargets(line, 0)).toEqual([at(4), at(4, 15)]);
    expect(openTargets(line, 1)).toEqual([at(4, 15)]);
    expect(openTargets(line, 2)).toEqual([]);
    const back = hopLine(at(3, 40), at(4, 15), 'back');
    expect(openTargets(back, 0)).toEqual([at(3, 40), at(4)]);
    expect(openTargets(back, 1)).toEqual([at(3, 40)]);
  });

  it('is done once every hop is placed and sized', () => {
    const line = hopLine(at(3, 40), at(4, 15));
    expect(hopsDone(line, [{ to: at(4), size: 20 }])).toBe(false);
    expect(
      hopsDone(line, [
        { to: at(4), size: 20 },
        { to: at(4, 15), size: null },
      ]),
    ).toBe(false);
    expect(
      hopsDone(line, [
        { to: at(4), size: 20 },
        { to: at(4, 15), size: 15 },
      ]),
    ).toBe(true);
  });
});
