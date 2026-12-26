import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { BEHIND, foamAt, foamGone, foamHeap } from './tub-foam';
import { GLASS, tubLayout } from './tub-layout';
import { boardsOf, tubStages } from './tub-stages';

const BOARDS = tubStages.flatMap((stage) => boardsOf(stage, seeded(2)));
const SIZES = [
  [366, 400],
  [1000, 430],
  [480, 290],
] as const;

describe('the foam in the bath', () => {
  it.each(SIZES)('grows steadily and leaves the shelves and the glass clear (%i × %i)', (w, h) => {
    for (const board of BOARDS) {
      const at = tubLayout(w, h, board, { timed: true });
      const heap = foamHeap(at, board);
      const tops = [0.1, 0.5, 0.9, 1].map((gone) =>
        Math.max(...heap.map((ball) => foamAt(ball, gone).y)),
      );
      expect(tops).toEqual([...tops].sort((a, b) => a - b));
      expect(tops[2]! - tops[1]!).toBeGreaterThan(0.4);
      for (const ball of heap) {
        const { y, size } = foamAt(ball, 1);
        if (board.kind === 'rise') {
          // Nothing behind the lines on the glass.
          if (Math.abs(ball.x - at.glass) < GLASS / 2) expect(y + size).toBeLessThan(0.6);
          continue;
        }
        const shelf = at.shelves.find(({ from, to }) => ball.x > from && ball.x < to);
        if (shelf) expect(y).toBeLessThan(Math.min(...at.shelves.map((one) => one.y)) - 0.3);
      }
    }
  });

  it('is not there at the start', () => {
    const at = tubLayout(366, 400, BOARDS[0]!);
    for (const ball of foamHeap(at, BOARDS[0]!)) {
      expect(foamAt(ball, 0).size).toBe(0);
      expect(foamAt(ball, 0).y).toBeLessThanOrEqual(Math.max(0, BEHIND));
    }
  });

  it('goes when the round is done, and stays with the shark', () => {
    const play = { solved: false, late: false, mood: 'play' } as const;
    expect(foamGone(play, 0.4)).toBe(0.4);
    expect(foamGone({ ...play, late: true }, 0)).toBe(1);
    expect(foamGone({ ...play, solved: true }, 0.4)).toBe(0);
    expect(foamGone({ ...play, late: true, mood: 'glad' }, 1)).toBe(0);
  });
});
