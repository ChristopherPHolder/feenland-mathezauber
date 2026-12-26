import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { startPlay } from './cog-game';
import { bubbleSide, cogLayout, FLAT, targetAt, targetsOf } from './cog-layout';
import { boardsOf, cogStages } from './cog-stages';

const SIZES = [
  [310, 180],
  [366, 400],
  [744, 540],
  [1000, 430],
  [480, 290],
  [330, 235],
] as const;
const BOARDS = cogStages.flatMap((stage) => [1, 2, 3].flatMap((seed) => boardsOf(stage, seeded(seed)))); // prettier-ignore

describe('the places on the table', () => {
  it.each(SIZES)('fit into %i × %i', (width, height) => {
    for (const board of BOARDS)
      // On a phone held sideways the time track is not in the scene.
      for (const timed of height < 300 ? [false] : [false, true]) {
        const at = cogLayout(width, height, board, { timed });
        for (const cog of board.cogs) {
          const place = at.place(cog);
          expect(place.x - at.unit * cog.size).toBeGreaterThanOrEqual(0);
          expect(place.x + at.unit * cog.size).toBeLessThanOrEqual(width);
          expect(place.y - at.unit * cog.size * FLAT).toBeGreaterThanOrEqual(at.top);
          expect(place.y + at.unit * cog.size * FLAT).toBeLessThanOrEqual(height);
        }
      }
  });

  it.each(SIZES)('no bubble hides a peg in %i × %i', (width, height) => {
    for (const board of BOARDS) {
      const at = cogLayout(width, height, board);
      const wishes = board.dancers.filter(
        ({ at, pace, times }) => (pace || times) && at >= board.cogs.length,
      );
      for (const { at: seat } of wishes) {
        const here = at.place(board.pegs[seat - board.cogs.length]!);
        const side = bubbleSide(at, board, seat);
        for (const peg of board.pegs) {
          const over = at.place(peg).x - here.x;
          // Beside it, or not at the bubble's height.
          const down = (at.place(peg).y - here.y) / at.unit;
          if (Math.abs(down + 1.2) < 0.8) expect(over * side).toBeLessThanOrEqual(at.unit * 0.95);
        }
      }
    }
  });

  it.each(SIZES)('a finger finds everything in %i × %i', (width, height) => {
    for (const board of BOARDS) {
      const at = cogLayout(width, height, board);
      const targets = targetsOf(board, startPlay(board));
      if (board.kind !== 'count') expect(targets.length).toBeGreaterThan(0);
      for (const target of targets) {
        const { x, y } = at.place(target);
        expect(targetAt(at, targets, x, y - at.unit * target.tall)).toBe(target);
      }
      expect(targetAt(at, targets, -500, -500)).toBeNull();
    }
  });
});
