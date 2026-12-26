import { seeded } from '../../core/random';
import { fillings, loose, MOST_HIGH, MOST_WIDE, works } from './cog-boards';
import { answerOf, type Board, distance, overlaps, roundsOf, run, spotsOf } from './cog-gears';
import { rightOf } from './cog-game';
import { TOTAL_STAGES } from './cog-levels';
import { boardsOf, cogStage, cogStages } from './cog-stages';

const SEEDS = Array.from({ length: 30 }, (_, n) => n * 31 + 1);
const each = (kind: Board['kind']) =>
  cogStages.flatMap((stage) => SEEDS.flatMap((seed) => boardsOf(stage, seeded(seed)))).filter((board) => board.kind === kind); // prettier-ignore

describe('The machines', () => {
  it('has fourteen levels with four to six machines each', () => {
    expect(cogStages).toHaveLength(TOTAL_STAGES);
    for (const { plans } of cogStages) {
      expect(plans.length).toBeGreaterThanOrEqual(4);
      expect(plans.length).toBeLessThanOrEqual(6);
    }
    expect(cogStage('cog-14')?.stage).toBe(14);
    expect(cogStage('cog-15')).toBeUndefined();
  });

  it('fit on the table, and no cog lies on another', () => {
    for (const stage of cogStages)
      for (const seed of SEEDS)
        for (const { cogs, pegs, width, height } of boardsOf(stage, seeded(seed))) {
          expect(width).toBeLessThanOrEqual(MOST_WIDE);
          expect(height).toBeLessThanOrEqual(MOST_HIGH);
          for (const { x, y, size } of cogs) {
            expect(x - size).toBeGreaterThan(-0.01);
            expect(y - size).toBeGreaterThan(-0.01);
            expect(x + size).toBeLessThan(width + 0.01);
            expect(y + size).toBeLessThan(height + 0.01);
          }
          expect(cogs.some((cog, n) => cogs.some((other, k) => k < n && overlaps(cog, other)))).toBe(false); // prettier-ignore
          expect(pegs.some((peg, n) => pegs.some((other, k) => k < n && distance(peg, other) < 0.9))).toBe(false); // prettier-ignore
        }
  });

  it('can be built from what lies ready, and never by just putting up anything', () => {
    for (const board of each('set')) {
      expect(works(board, board.pegs.map(() => null))).toBe(false); // prettier-ignore
      const all = [...fillings(board)];
      expect(all.some((put) => works(board, put))).toBe(true);
      expect(board.pegs.length).toBeLessThanOrEqual(8);
      if (!board.dancers.some(({ way, pace }) => way || pace)) continue;
      // Something else turns everybody as well, and somebody is not pleased.
      const tempting = all.filter((put) => {
        const { turns, stuck } = run(spotsOf(board, put), board.belts);
        return !stuck && board.dancers.every(({ at }) => turns[at]) && !works(board, put);
      });
      expect(tempting.length).toBeGreaterThan(0);
    }
  });

  it('ask for one dancer, and only one is right', () => {
    for (const board of each('pick')) {
      const { cogs, belts, dancers, ask } = board;
      const { turns, stuck } = run(cogs, belts);
      expect(stuck).toBeNull();
      expect(turns.every(Boolean)).toBe(true);
      expect(new Set(dancers.map(({ who }) => who)).size).toBe(dancers.length);
      const speeds = dancers.map(({ at }) => Math.abs(turns[at]!));
      const best = speeds[answerOf(board)]!;
      if (ask === 'way')
        expect(dancers.filter(({ at, way }) => Math.sign(turns[at]!) === way)).toHaveLength(1);
      else expect(speeds.filter((one) => Math.abs(one - best) < 0.01)).toHaveLength(1);
    }
  });

  it('are stuck until the right cog comes out, and most cogs are the wrong one', () => {
    for (const board of each('take')) {
      expect(run(board.cogs, board.belts).stuck).not.toBeNull();
      const good = loose(board).filter((n) => works(board, [], n));
      expect(good.length).toBeGreaterThan(0);
      expect(good.length).toBeLessThan(loose(board).length);
    }
  });

  it('ask for whole rounds, with the right number among four', () => {
    for (const board of each('count')) {
      const right = (board.rounds * board.cogs[0]!.size) / board.cogs.at(-1)!.size;
      expect(roundsOf(board)).toBe(right);
      expect(board.choices).toContain(rightOf(board));
      expect(new Set(board.choices).size).toBe(4);
      expect(Math.min(...board.choices)).toBeGreaterThan(0);
    }
  });
});
