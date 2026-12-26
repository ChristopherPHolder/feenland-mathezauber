import { describe, expect, it } from 'vite-plus/test';
import {
  birdCells,
  blockersOf,
  cellsOf,
  crawlerOf,
  flipped,
  isBird,
  isDone,
  leaverOf,
  moved,
  placeOf,
  readLeaf,
  roomOf,
  settled,
  solve,
  wantsOut,
} from './jam-leaf';
import { jamLevels } from './jam-cards';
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

describe('the ladybird, the strawberry and the two friends', () => {
  it('lets the ladybird crawl every way, round corners, but not through others', () => {
    const small = readLeaf('AA.a/xb.a/.b../ccc.');
    const bird = crawlerOf(small, 'x')!;
    expect(placeOf(small, bird)).toBe(4);
    expect(birdCells(small, bird)).toEqual([4, 8]);
    const open = moved(small, 'c', 1);
    expect(birdCells(open, bird)).toEqual([4, 8, 12]);
    const there = crawlerOf(moved(open, 'x', 12), 'x')!;
    expect([there.lane, there.at]).toEqual([3, 0]);
  });

  it('keeps Rosa on the leaf until she has had her strawberry', () => {
    const hungry = readLeaf('...../.AA../...../.....*');
    expect(hungry.berry).toBe(true);
    expect(leaverOf(hungry)).toBe(undefined);
    expect(solve(hungry)).toEqual([{ id: 'A', to: 0 }]);
    const fed = moved(hungry, 'A', 0);
    expect(fed.berry).toBe(false);
    expect(leaverOf(fed)?.id).toBe('A');
    // First whoever lies between her and the strawberry is in the way.
    expect(blockersOf(readLeaf('b..a./bAAa./...../.....*'))).toEqual(['b']);
  });

  it('moves the two friends together, only as far as both can go', () => {
    const tied = readLeaf('AAst./..st./...../...a./...a.');
    const [s, t] = ['s', 't'].map((id) => crawlerOf(tied, id)!);
    expect(roomOf(tied, s!)).toEqual([0, 1]);
    expect(roomOf(tied, t!)).toEqual([0, 1]);
    const down = moved(tied, 't', 1);
    expect(['s', 't'].map((id) => crawlerOf(down, id)!.at)).toEqual([1, 1]);
    expect(leaverOf(down)?.id).toBe('A');
    expect(solve(tied)).toEqual([{ id: 's', to: 1 }]);
  });
});

describe('the leaves of the levels', () => {
  it('are twenty levels, each named by its number', () => {
    expect(jamStages.map(({ stage }) => stage).sort((a, b) => a - b)).toEqual(
      Array.from({ length: 20 }, (_, n) => n + 1),
    );
    expect(jamStage('jam-3')?.stage).toBe(3);
    for (const id of [null, undefined, 'jam-0', 'jam-21', 'turtle-1'])
      expect(jamStage(id)).toBe(undefined);
  });

  it('get harder from level to level', () => {
    const sum = (moves: readonly number[]) => moves.reduce((a, b) => a + b, 0) / moves.length;
    // A new idea (dew, Benno) starts a little easier than the topic before it ended.
    const topics = [...new Set(jamLevels.map(({ group }) => group))].map((topic) =>
      jamLevels.filter(({ group }) => group === topic),
    );
    expect(topics).toHaveLength(7);
    for (const topic of topics)
      topic.reduce((least, { id }) => {
        const now = sum(jamStage(id)!.moves);
        expect(now, id).toBeGreaterThan(least);
        return now;
      }, 0);
    for (const { moves } of jamStages) expect([...moves].sort((a, b) => a - b)).toEqual(moves);
  });

  it.each(jamStages.map((stage) => [stage.stage, stage] as const))(
    'level %i: every leaf takes as many moves as it says',
    (level, { moves, jams, duo, dew, bird, berry, friends }) => {
      for (const best of new Set(moves)) {
        const plans = jams[best]!;
        // Enough for a round that does not repeat itself, and for another one after it.
        expect(plans.length).toBeGreaterThan(moves.filter((one) => one === best).length * 2);
        expect(new Set(plans).size).toBe(plans.length);
        for (const plan of plans) {
          const start = readLeaf(plan);
          expect(start.crawlers.filter(wantsOut).length, plan).toBe(duo ? 2 : 1);
          if (dew) expect(start.drops.length, plan).toBeGreaterThan(0);
          expect(start.berry, plan).toBe(!!berry);
          const way = solve(start)!;
          expect(way.length, plan).toBe(best);
          // What a level is about is needed on every shortest way the lamp shows.
          expect(start.crawlers.some(isBird), plan).toBe(!!bird);
          if (bird) expect(way.map(({ id }) => id)).toContain('x');
          expect(crawlerOf(start, 't') !== undefined, plan).toBe(!!friends);
          if (friends) expect(way.map(({ id }) => id)).toContain('s');
          if (berry) expect(way.findIndex(({ id }) => id === 'A')).toBeGreaterThan(0);
          // Letters that touch in one line would read as one long caterpillar.
          const giants = start.crawlers.filter(({ length }) => length === 4);
          expect(giants, plan).toHaveLength(level === 16 ? 1 : 0);
          for (const one of start.crawlers.filter((one) => !isBird(one)))
            expect([2, 3, 4], plan).toContain(one.length);
        }
      }
    },
  );
});
