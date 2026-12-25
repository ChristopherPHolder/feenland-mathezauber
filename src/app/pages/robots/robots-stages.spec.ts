import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { sizeOf } from './robots-parts';
import { fillings, fullMask, optionsOf } from './robots-solver';
import { BELLIES, CROOKED_BELLIES, openRound, robotsStage, robotsStages } from './robots-stages';
import { TOTAL_STAGES } from './robots-levels';

describe('the levels of The Sleepy Robots', () => {
  it('has a stage for every level', () => {
    expect(robotsStages).toHaveLength(TOTAL_STAGES);
    expect(robotsStage('robots-3')?.stage).toBe(3);
    expect(robotsStage('robots-99')).toBeUndefined();
  });

  it('has bellies in one piece that fit on a phone', () => {
    for (const belly of [...BELLIES, ...CROOKED_BELLIES]) {
      const { cells, width, height } = belly;
      expect(width).toBeLessThanOrEqual(5);
      expect(height).toBeLessThanOrEqual(5);
      const has = (x: number, y: number) => cells.some(([cx, cy]) => cx === x && cy === y);
      const even = cells.every(([x, y]) => has(width - 1 - x, y));
      expect(even, cells.join(' ')).toBe(BELLIES.includes(belly));
      const seen = new Set([cells[0]!.join()]);
      for (const at of seen) {
        const [x, y] = at.split(',').map(Number) as [number, number];
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const)
          if (has(x + dx, y + dy)) seen.add(`${x + dx},${y + dy}`);
      }
      expect(seen.size).toBe(cells.length);
    }
  });

  it.each(robotsStages.map(({ stage }) => stage))(
    'level %i: every robot can be filled, and not in too many ways',
    (stage) => {
      const { robots } = robotsStages[stage - 1]!;
      for (let seed = 1; seed <= 30; seed++) {
        const round = openRound(robotsStages[stage - 1]!, seeded(seed * 31 + stage));
        expect(round.at(-1)!.robot).toBe(stage);
        expect(new Set(round.map(({ robot }) => robot)).size).toBe(round.length);
        for (const [n, { belly, pieces, freedom, spare }] of round.entries()) {
          const rules = robots[n]!;
          expect(rules.squares).toContain(belly.cells.length);
          expect(pieces).toHaveLength(rules.parts + spare);
          expect(new Set(pieces.map(({ part }) => part)).size).toBe(pieces.length);
          const most = rules.ways + 1;
          const ways = fillings(optionsOf(belly, pieces, freedom), fullMask(belly), { most });
          expect(ways.length).toBeGreaterThan(0);
          expect(ways.length).toBeLessThanOrEqual(rules.ways);
          // Nothing is over unless something is meant to be over.
          const squares = pieces.reduce((sum, { part }) => sum + sizeOf(part), 0);
          if (spare) expect(squares).toBeGreaterThan(belly.cells.length);
          else expect(squares).toBe(belly.cells.length);
          // Turning over is needed where the level is about it.
          if (freedom === 'flip' && !spare && rules.parts < 5)
            expect(
              fillings(optionsOf(belly, pieces, 'turn'), fullMask(belly), { most: 1 }),
            ).toEqual([]);
          if (freedom === 'turn' && !spare)
            expect(
              fillings(optionsOf(belly, pieces, 'still'), fullMask(belly), { most: 1 }),
            ).toEqual([]);
        }
      }
    },
  );
});
