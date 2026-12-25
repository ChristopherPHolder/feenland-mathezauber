import { describe, expect, it } from 'vite-plus/test';
import {
  blockersOf,
  cellsOf,
  crawlerOf,
  flipped,
  isDone,
  leaverOf,
  moved,
  readLeaf,
  roomOf,
  settled,
  solve,
  wantsOut,
} from './jam-leaf';
import { jamStage, jamStages } from './jam-stages';

const leaf = readLeaf('..b.a/AAb.a/..b../o..../...cc');
const one = (id: string) => crawlerOf(leaf, id)!;

describe('the rules of Caterpillar Jam', () => {
  it('reads a plan', () => {
    expect(leaf).toMatchObject({ cols: 5, rows: 5, drops: [15] });
    expect(one('A')).toEqual({ id: 'A', lie: 'across', length: 2, lane: 1, at: 0 });
    expect(one('b')).toEqual({ id: 'b', lie: 'upright', length: 3, lane: 2, at: 0 });
    expect(cellsOf(leaf, one('b'))).toEqual([2, 7, 12]);
  });

  it('lets everybody crawl in their own lane until somebody is in the way', () => {
    expect(roomOf(leaf, one('A'))).toEqual([0, 0]);
    expect(roomOf(leaf, one('a'))).toEqual([0, 2]);
    expect(roomOf(leaf, one('b'))).toEqual([0, 2]);
    expect(roomOf(leaf, one('c'))).toEqual([0, 3]);
    // A drop of dew stays where it is.
    const drop = readLeaf('AA.o./...../.....');
    expect(roomOf(drop, crawlerOf(drop, 'A')!)).toEqual([0, 1]);
  });

  it('knows who is in the way, and who can leave', () => {
    expect(blockersOf(leaf)).toEqual(['b', 'a']);
    expect(leaverOf(leaf)).toBe(undefined);
    const open = moved(moved(leaf, 'a', 2), 'b', 2);
    expect(leaverOf(open)?.id).toBe('A');
    expect(isDone(settled(open))).toBe(true);
  });

  it('lets Benno leave at the top, and Rosa through where he was', () => {
    const two = readLeaf('...../AA.B./...B./.....');
    // His way is free, and once he has left so is hers.
    expect(isDone(settled(two))).toBe(true);
    expect(blockersOf(readLeaf('...a./AA.a./...B./...B.'))).toEqual(['a']);
  });

  it('finds the shortest way', () => {
    const way = solve(leaf)!;
    expect(way).toHaveLength(2);
    const end = way.reduce((now, { id, to }) => settled(moved(now, id, to)), leaf);
    expect(isDone(end)).toBe(true);
    expect(solve(readLeaf('AA.a./...a./...a.'))).toBe(null);
  });

  it('turns a leaf upside down without making it easier', () => {
    expect(solve(flipped(leaf))).toHaveLength(2);
    expect(flipped(flipped(leaf))).toEqual(leaf);
  });
});

describe('the leaves of the levels', () => {
  it('are fourteen levels, each named by its number', () => {
    expect(jamStages.map(({ stage }) => stage)).toEqual(
      Array.from({ length: 14 }, (_, n) => n + 1),
    );
    expect(jamStage('jam-3')).toBe(jamStages[2]);
    for (const id of [null, undefined, 'jam-0', 'jam-15', 'turtle-1'])
      expect(jamStage(id)).toBe(undefined);
  });

  it('get harder from level to level', () => {
    const sum = (moves: readonly number[]) => moves.reduce((a, b) => a + b, 0) / moves.length;
    // A new idea (dew, Benno) starts a little easier than the topic before it ended.
    const topics = [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
      [10, 11, 12],
      [13, 14],
    ];
    for (const topic of topics)
      topic.reduce((least, stage) => {
        const now = sum(jamStages[stage - 1]!.moves);
        expect(now, `level ${stage}`).toBeGreaterThan(least);
        return now;
      }, 0);
    for (const { moves } of jamStages) expect([...moves].sort((a, b) => a - b)).toEqual(moves);
  });

  it.each(jamStages.map((stage) => [stage.stage, stage] as const))(
    'level %i: every leaf takes as many moves as it says',
    (_, { moves, jams, duo, dew }) => {
      for (const best of new Set(moves)) {
        const plans = jams[best]!;
        // Enough for a round that does not repeat itself, and for another one after it.
        expect(plans.length).toBeGreaterThan(moves.filter((one) => one === best).length * 2);
        expect(new Set(plans).size).toBe(plans.length);
        for (const plan of plans) {
          const start = readLeaf(plan);
          expect(start.crawlers.filter(wantsOut).length, plan).toBe(duo ? 2 : 1);
          if (dew) expect(start.drops.length, plan).toBeGreaterThan(0);
          // Letters that touch in one line would read as one long caterpillar.
          for (const { length } of start.crawlers) expect([2, 3], plan).toContain(length);
          expect(solve(start)?.length, plan).toBe(best);
        }
      }
    },
  );
});
