import { describe, expect, it } from 'vite-plus/test';
import { certainIn, clueOf, type Known, solveByLines, toneClueOf, waysOf } from './dig-lines';

const line = (text: string): readonly Known[] =>
  [...text].map((one) => (one === '#' ? 'stone' : one === '.' ? 'none' : 'sand'));
const says = (clue: readonly number[] | null, text: string) => {
  const known = line(text);
  const news = certainIn(clue, known);
  return [...text]
    .map((one, at) => {
      const found = news.find((it) => it.at === at);
      return found ? (found.is === 'stone' ? '#' : '.') : one;
    })
    .join('');
};

describe('the numbers beside the wall', () => {
  it('counts what lies side by side', () => {
    expect(clueOf([true, true, false, true])).toEqual([2, 1]);
    expect(clueOf([false, false])).toEqual([0]);
    expect(clueOf([true, true, true])).toEqual([3]);
  });

  it('finds every way the stones can lie', () => {
    expect(waysOf([3], line('?????'))).toHaveLength(3);
    expect(waysOf([1, 1], line('????'))).toHaveLength(3);
    expect(waysOf([2, 2], line('?????'))).toHaveLength(1);
    expect(waysOf([0], line('???'))).toHaveLength(1);
    expect(waysOf([2], line('#?.?'))).toHaveLength(1);
    expect(waysOf([1], line('#?#'))).toHaveLength(0);
  });

  it.each([
    [[5], '?????', '#####'],
    [[0], '????', '....'],
    // However it lies, the middle is always covered.
    [[4], '?????', '?###?'],
    [[3], '?????', '??#??'],
    [[2], '?????', '?????'],
    [[2, 1], '????', '##.#'],
    // One stone at the edge says where the rest is.
    [[3], '#????', '###..'],
    [[2], '?.???', '..?#?'],
    [[1, 1], '??#??', '?.#.?'],
    [null, '?#???', '?#???'],
  ] as const)('%j on %s means %s', (clue, before, after) => {
    expect(says(clue as readonly number[] | null, before)).toBe(after);
  });

  it('needs no gap between two colours', () => {
    expect(toneClueOf([1, 2, 2, 0, 2])).toEqual({ clue: [1, 2, 1], tones: [1, 2, 2] });
    expect(waysOf([2, 3], line('?????'), { tones: [1, 2] })).toEqual([[1, 1, 2, 2, 2]]);
    expect(waysOf([2, 2], line('?????'), { tones: [1, 1] })).toHaveLength(1);
    expect(waysOf([1, 1], line('???'), { tones: [1, 2] })).toHaveLength(3);
    // A stone whose colour is known fits only its own number.
    expect(waysOf([1, 1], ['sand', 'second', 'sand'], { tones: [1, 2] })).toEqual([[1, 2, 0]]);
    expect(certainIn([2, 3], line('?????'), { tones: [1, 2] }).map(({ tone }) => tone)).toEqual([
      1, 1, 2, 2, 2,
    ]);
  });

  it('lets the stones of a round number lie anywhere', () => {
    expect(waysOf([2], line('????'), { round: true })).toHaveLength(6);
    expect(waysOf([2], line('#??#'), { round: true })).toHaveLength(1);
    expect(certainIn([4], line('?????'), { round: true })).toEqual([]);
    expect(certainIn([4], line('?.???'), { round: true })).toHaveLength(4);
  });

  it('reads a row of a mirror wall from both ends', () => {
    expect(waysOf([1, 1], line('?????'), { mirror: true })).toHaveLength(2);
    expect(waysOf([3], line('?????'), { mirror: true })).toHaveLength(1);
  });

  it('solves a wall by reading, and says so when it cannot', () => {
    const heart = solveByLines({
      rows: [[2, 2], [5], [5], [3], [1]],
      columns: [[3], [4], [4], [4], [3]],
    });
    expect(heart.solved).toBe(true);
    expect(solveByLines({ rows: [[1], [1]], columns: [[1], [1]] }).solved).toBe(false);
  });
});
