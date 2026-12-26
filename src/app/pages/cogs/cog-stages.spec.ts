import { seeded } from '../../core/random';
import { fillings, loose, MOST_HIGH, MOST_WIDE, perches, twists, works } from './cog-boards';
import {
  answerOf,
  type Board,
  distance,
  oneAxle,
  overlaps,
  roundsOf,
  run,
  spotsOf,
  touches,
} from './cog-gears';
import { rightOf } from './cog-game';
import { TOTAL_STAGES } from './cog-levels';
import { boardsOf, cogStage, cogStages } from './cog-stages';

const SEEDS = Array.from({ length: 30 }, (_, n) => n * 31 + 1);
const each = (kind: Board['kind']) =>
  cogStages.flatMap((stage) => SEEDS.flatMap((seed) => boardsOf(stage, seeded(seed)))).filter((board) => board.kind === kind); // prettier-ignore

describe('The machines', () => {
  it('has twenty levels with four to six machines each', () => {
    expect(cogStages).toHaveLength(TOTAL_STAGES);
    for (const { plans } of cogStages) {
      expect(plans.length).toBeGreaterThanOrEqual(4);
      expect(plans.length).toBeLessThanOrEqual(6);
    }
    expect(TOTAL_STAGES).toBe(20);
    expect(cogStages.at(-1)!.stage).toBe(14);
    expect(cogStage('cog-20')?.stage).toBe(20);
    expect(cogStage('cog-21')).toBeUndefined();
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
      if (!board.dancers.some(({ way, pace, times }) => way || pace || times)) continue;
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
      const still = ask === 'still' || ask === 'moves';
      expect(turns.every(Boolean)).toBe(!still);
      expect(new Set(dancers.map(({ who }) => who)).size).toBe(dancers.length);
      const speeds = dancers.map(({ at }) => Math.abs(turns[at]!));
      const best = speeds[answerOf(board)]!;
      if (still) {
        expect(speeds.filter((one) => !one === (ask === 'still'))).toHaveLength(1);
        // The gap is wide enough to be seen: nothing that does not turn is nearly touched.
        for (const [n, cog] of cogs.entries())
          for (const other of cogs.slice(0, n))
            expect(touches(cog, other) || distance(cog, other) > cog.size + other.size + 0.4).toBe(true); // prettier-ignore
      } else if (ask === 'way')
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
      const { turns } = run(board.cogs);
      const right = board.rounds * Math.abs(turns.at(-1)!);
      expect(roundsOf(board)).toBeCloseTo(right, 5);
      expect(board.choices).toContain(rightOf(board));
      expect(new Set(board.choices).size).toBe(4);
      expect(Math.min(...board.choices)).toBeGreaterThan(0);
    }
  });

  it('let the hamster start on the wrong cog, and at most half of the others are right', () => {
    for (const board of each('seat')) {
      const good = perches(board).filter((n) => works(board, [], null, n));
      expect(good).not.toContain(0);
      expect(good.length).toBeGreaterThan(0);
      expect(good.length * 2).toBeLessThanOrEqual(perches(board).length);
      expect(run(board.cogs, board.belts).turns.every(Boolean)).toBe(true);
    }
  });

  it('have belts of which every one has to lie one way', () => {
    for (const board of each('twist')) {
      expect(works(board, [])).toBe(false);
      expect(twists(board.belts).filter((belts) => works({ ...board, belts }, []))).toHaveLength(1);
      expect(board.dancers.every(({ way }) => way)).toBe(true);
    }
  });

  it('can bring a dancer round just so often, with only one size under its feet', () => {
    const some = each('set').filter(({ dancers }) => dancers[0]!.times);
    expect(some.length).toBeGreaterThan(100);
    for (const board of some) {
      const right = [...fillings(board)].filter((put) => works(board, put));
      expect(new Set(right.map((put) => put.at(-1))).size).toBe(1);
      const size = right[0]!.at(-1)!;
      expect((board.rounds * board.cogs[0]!.size) / size).toBe(board.dancers[0]!.times);
    }
  });

  it('with two floors ask for more than the size of a cog, and nobody stands under another cog', () => {
    const some = [...each('pick'), ...each('count')].filter(({ cogs }) => cogs.some(({ floor }) => floor)); // prettier-ignore
    expect(some.length).toBeGreaterThan(200);
    for (const board of some) {
      const { cogs, dancers, ask } = board;
      expect(cogs.filter((cog, n) => cogs.some((other, k) => k < n && oneAxle(cog, other)))).toHaveLength(1); // prettier-ignore
      for (const seat of [0, ...dancers.map(({ at }) => at)]) {
        const cog = cogs[seat]!;
        const over = cogs.filter((other) => other.floor && !cog.floor && distance(cog, other) < other.size + 0.5); // prettier-ignore
        expect(over).toHaveLength(0);
      }
      if (!ask) continue;
      const sizes = dancers.map(({ at }) => cogs[at]!.size);
      const right = sizes[answerOf(board)]!;
      expect(sizes.filter((one) => (ask === 'fast' ? one <= right : one >= right)).length).toBeGreaterThan(1); // prettier-ignore
    }
  });
});
