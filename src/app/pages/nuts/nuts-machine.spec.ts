import { describe, expect, it } from 'vite-plus/test';
import {
  columnOf,
  type Part,
  type Parts,
  placeAt,
  placesIn,
  reaches,
  rollAll,
  rollOne,
  rowOf,
  sharesOf,
} from './nuts-machine';

const board = (way: -1 | 1): Part => ({ id: 'board', way });
const tips = (way: -1 | 1): Part => ({ id: 'switch', way });
const cross: Part = { id: 'cross', way: 1 };
const [L, R] = [board(-1), board(1)];

describe('The machine in the oak', () => {
  it('numbers its places row by row', () => {
    expect([0, 1, 2, 3, 4, 5].map((n) => [rowOf(n), columnOf(n)])).toEqual([
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 0],
      [2, 1],
      [2, 2],
    ]);
    for (let place = 0; place < placesIn(6); place++)
      expect(placeAt(rowOf(place), columnOf(place))).toBe(place);
  });

  it('sends a nut from board to board', () => {
    const { roll } = rollOne(2, [R, L, L]);
    expect(roll.steps).toEqual([
      { place: 0, way: 1 },
      { place: 2, way: -1 },
    ]);
    expect(roll.lands).toBe(1);
  });

  it('lets a nut go on over a crossing the way it came', () => {
    expect(rollOne(2, [L, cross, cross]).roll.lands).toBe(0);
    expect(rollOne(2, [R, cross, cross]).roll.lands).toBe(2);
  });

  it('tips a switch with every nut, so that they go left and right in turn', () => {
    const parts: Parts = [tips(-1), L, R];
    const { rolls, parts: after } = rollAll(2, parts, 3);
    expect(rolls.map(({ lands }) => lands)).toEqual([0, 2, 0]);
    expect(after[0]).toEqual(tips(1));
    // The machine that was given stays as it is.
    expect(parts[0]).toEqual(tips(-1));
  });

  it('halves and halves again with a switch below a switch', () => {
    const { rolls } = rollAll(2, [tips(-1), tips(-1), tips(-1)], 8);
    expect(sharesOf(2, rolls)).toEqual([2, 4, 2]);
  });

  it('drops a nut where a part is missing', () => {
    const { roll } = rollOne(3, [L, null, L, L, L, L]);
    expect(roll).toEqual({
      steps: [
        { place: 0, way: -1 },
        { place: 1, way: null },
      ],
      lands: null,
    });
  });

  it('knows where a nut can still get to', () => {
    expect([0, 1, 2, 3].filter((at) => reaches(3, 0, at))).toEqual([0, 1, 2, 3]);
    expect([0, 1, 2, 3].filter((at) => reaches(3, 2, at))).toEqual([1, 2, 3]);
    expect([0, 1, 2, 3].filter((at) => reaches(3, 3, at))).toEqual([0, 1]);
  });
});
