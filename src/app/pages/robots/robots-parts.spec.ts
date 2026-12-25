import { describe, expect, it } from 'vite-plus/test';
import {
  extentOf,
  flipped,
  hasTwoSides,
  outlineOf,
  PARTS,
  poseCells,
  posesOf,
  sameCells,
  sizeOf,
  STRAIGHT,
  turned,
} from './robots-parts';

describe('the parts of a robot', () => {
  it('are sixteen different shapes of two to five squares, each in one piece', () => {
    expect(PARTS).toHaveLength(16);
    for (const part of PARTS) {
      expect(sizeOf(part)).toBeGreaterThanOrEqual(2);
      expect(sizeOf(part)).toBeLessThanOrEqual(5);
      const cells = poseCells(part, STRAIGHT);
      const seen = [cells[0]!];
      for (const [x, y] of seen)
        for (const cell of cells)
          if (Math.abs(cell[0] - x) + Math.abs(cell[1] - y) === 1 && !seen.includes(cell))
            seen.push(cell);
      expect(seen, part).toHaveLength(cells.length);
      // No other part is the same shape, however it is turned.
      for (const other of PARTS)
        if (other !== part)
          for (const pose of posesOf(other, STRAIGHT, 'flip'))
            expect(sameCells(poseCells(other, pose), cells), `${part} ${other}`).toBe(false);
    }
  });

  it('come back to where they were after four turns, and after two flips', () => {
    for (const part of PARTS)
      for (const mirror of [false, true]) {
        let pose = { turn: 1, mirror };
        const before = poseCells(part, pose);
        expect(sameCells(poseCells(part, flipped(flipped(pose))), before)).toBe(true);
        for (let n = 0; n < 4; n++) {
          const { width, height } = extentOf(poseCells(part, pose));
          pose = turned(pose);
          expect(extentOf(poseCells(part, pose))).toEqual({ width: height, height: width });
        }
        expect(sameCells(poseCells(part, pose), before)).toBe(true);
      }
  });

  it('always turn to the right, also when they lie on their back', () => {
    // The foot of the L: at the lower left, then at the upper left.
    const foot = [
      [0, 0],
      [1, 0],
      [2, 0],
      [0, 1],
    ];
    expect(poseCells('crank', STRAIGHT)).toEqual(foot);
    expect(poseCells('crank', turned(STRAIGHT))).toEqual([
      [0, 0],
      [1, 0],
      [1, 1],
      [1, 2],
    ]);
    // Seen from behind the foot is on the right; a turn to the right takes it to the lower left.
    expect(poseCells('crank', turned(flipped(STRAIGHT)))).toEqual([
      [1, 0],
      [1, 1],
      [0, 2],
      [1, 2],
    ]);
  });

  it('know which of them have two sides', () => {
    expect(PARTS.filter(hasTwoSides)).toEqual(['crank', 'cable', 'motor', 'lever', 'chain', 'key']);
    expect(posesOf('battery', STRAIGHT, 'flip')).toHaveLength(1);
    expect(posesOf('lever', STRAIGHT, 'flip')).toHaveLength(8);
    expect(posesOf('lever', STRAIGHT, 'still')).toEqual([STRAIGHT]);
  });

  it('have an outline with a corner for every bend', () => {
    const corners = (path: string) => path.split('Q').length - 1;
    expect(corners(outlineOf(poseCells('battery', STRAIGHT)))).toBe(4);
    expect(corners(outlineOf(poseCells('magnet', STRAIGHT)))).toBe(8);
    expect(corners(outlineOf(poseCells('stairs', STRAIGHT)))).toBe(10);
    // A hole in the middle is a second loop.
    const ring = [0, 1, 2].flatMap((y) =>
      [0, 1, 2].flatMap((x) => (x === 1 && y === 1 ? [] : [[x, y] as const])),
    );
    expect(outlineOf(ring).split('M')).toHaveLength(3);
    expect(outlineOf([[0, 0]], 0.1, 0)).toBe(
      'M0.1 0.1Q0.1 0.1 0.1 0.1L0.9 0.1Q0.9 0.1 0.9 0.1L0.9 0.9Q0.9 0.9 0.9 0.9L0.1 0.9Q0.1 0.9 0.1 0.9Z',
    );
  });
});
