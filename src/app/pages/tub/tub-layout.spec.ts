import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { frameOf, targetsOf } from './tub-frame';
import { choose, drop, startPlay } from './tub-game';
import {
  cellsHigh,
  cellsOf,
  cellsWide,
  CUBE,
  GLASS,
  pack,
  targetAt,
  tubLayout,
} from './tub-layout';
import { boardsOf, tubStages } from './tub-stages';

const SIZES = [
  [310, 200],
  [366, 400],
  [744, 540],
  [1000, 430],
  [480, 290],
  [330, 235],
] as const;
const BOARDS = tubStages.flatMap((stage) => [1, 2, 3].flatMap((seed) => boardsOf(stage, seeded(seed)))); // prettier-ignore

describe('the places in the bathroom', () => {
  it.each(SIZES)('fit into %i × %i', (width, height) => {
    for (const board of BOARDS)
      // On a phone held sideways the time track is not in the scene.
      for (const timed of height < 300 ? [false] : [false, true]) {
        const at = tubLayout(width, height, board, { timed });
        const inside = (x: number, y: number) => {
          const place = at.place({ x, y });
          expect(place.x).toBeGreaterThanOrEqual(0);
          expect(place.x).toBeLessThanOrEqual(width);
          expect(place.y).toBeGreaterThanOrEqual(timed ? 50 : 0);
          expect(place.y).toBeLessThanOrEqual(height);
        };
        const tall = board.kind === 'rise' ? CUBE * 2 : 1.3;
        for (const { x, y } of at.rack) {
          inside(x - 0.55, y);
          inside(x + 0.55, y + tall);
        }
        if (board.kind === 'rise') {
          // The duck on the brim, its mother beside it, and the board under the glass.
          inside(at.glass, at.ledge + 1.1);
          inside(at.glass + GLASS / 2 + 1.6, at.ledge);
          inside(at.glass, -0.2);
        } else {
          inside(-at.half, at.floor);
          inside(at.half, at.floor);
        }
      }
  });

  it.each(SIZES)('a finger finds everything in %i × %i', (width, height) => {
    for (const board of BOARDS) {
      const at = tubLayout(width, height, board);
      let play = startPlay(board);
      if (board.kind === 'raft') play = choose(play, 0);
      if (board.kind === 'rise') play = drop(play, 0);
      const targets = targetsOf(play, at);
      expect(targets.length).toBeGreaterThan(1);
      for (const target of targets) {
        const { x, y } = at.place(target);
        expect(targetAt(at, targets, x, y)).toBe(target);
      }
      expect(targetAt(at, targets, -500, -500)).toBeNull();
    }
  });
});

describe('pieces in the glass', () => {
  it('lie on each other without a cube in the same place', () => {
    for (const board of BOARDS) {
      if (board.kind !== 'rise') continue;
      const pieces = [...board.start, ...board.pieces];
      const lies = pack(pieces);
      const taken = new Set<string>();
      pieces.forEach(({ cubes }, n) => {
        const { column, row, flip } = lies[n]!;
        for (const [x, up] of cellsOf(cubes, flip)) {
          expect(column + x).toBeLessThanOrEqual(1);
          const cell = `${column + x} ${row + up}`;
          expect(taken.has(cell)).toBe(false);
          taken.add(cell);
        }
        expect(cellsOf(cubes)).toHaveLength(cubes);
        expect(cellsWide(cubes) * cellsHigh(cubes)).toBeGreaterThanOrEqual(cubes);
      });
    }
  });

  it('stay under the water that carries the duck', () => {
    for (const board of BOARDS) {
      if (board.kind !== 'rise') continue;
      const frame = frameOf(startPlay(board), { number: 1 });
      expect(frame.start).toHaveLength(board.start.length);
      expect(tubLayout(0, 0, board).ledge).toBeGreaterThan(pack([...board.start, ...board.pieces.slice(0, board.take)]).reduce((top, { row }) => Math.max(top, row * CUBE), 0)); // prettier-ignore
    }
  });
});
