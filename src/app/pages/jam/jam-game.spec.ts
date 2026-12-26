import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  birdAfter,
  birdStep,
  crawl,
  goalFor,
  isFree,
  JAM_PACES,
  lampOn,
  movesOf,
  nudge,
  openRound,
  parseJamPace,
  snailSeconds,
  starsFor,
  startOf,
  undone,
  WAYS,
} from './jam-game';
import { birdCells, crawlerOf, readLeaf, solve } from './jam-leaf';
import { jamStages } from './jam-stages';

const leaf = readLeaf('..b.a/AAb.a/..b../...../...cc');

describe('a round of Caterpillar Jam', () => {
  it('draws different leaves, easy ones first', () => {
    for (const stage of jamStages)
      for (let seed = 1; seed < 6; seed++) {
        const round = openRound(stage, seeded(seed));
        expect(round.map(({ best }) => best)).toEqual(stage.moves);
        expect(new Set(round.map((task) => JSON.stringify(task.leaf))).size).toBe(round.length);
        for (const { best, goal } of round) expect(goal).toBeGreaterThan(best);
      }
  });

  it('leaves room for a try or two in the goal', () => {
    expect([1, 2, 3, 6, 13].map(goalFor)).toEqual([2, 4, 6, 10, 21]);
  });

  it('counts one move however far somebody crawls', () => {
    let play = startOf(leaf);
    play = crawl(play, 'b', 1)!;
    expect(movesOf(play)).toBe(1);
    play = crawl(play, 'b', 2)!;
    expect(movesOf(play)).toBe(1);
    play = crawl(play, 'a', 1)!;
    expect(movesOf(play)).toBe(2);
    // Back to where that move began is no move at all.
    play = crawl(play, 'a', 0)!;
    expect(movesOf(play)).toBe(1);
  });

  it('counts as the shortest way does, also when somebody leaves in between', () => {
    for (const { duo, berry, bird, friends, jams } of jamStages)
      for (const [best, plans] of Object.entries(duo || berry || bird || friends ? jams : {}))
        for (const plan of plans) {
          const start = readLeaf(plan);
          const end = solve(start)!.reduce(
            (play, { id, to }) => crawl(play, id, to)!,
            startOf(start),
          );
          expect(isFree(end), plan).toBe(true);
          expect(movesOf(end), plan).toBe(Number(best));
        }
  });

  it('follows a finger with the ladybird, but never through somebody', () => {
    const plan = readLeaf('.x.../.aa../...../...../.....');
    const free = birdCells(plan, crawlerOf(plan, 'x')!);
    // Straight down is somebody: she waits above. To the side and down she comes along.
    expect(birdAfter(plan, free, 1, [1, 2])).toBe(1);
    expect(birdAfter(plan, free, 1, [0, 0])).toBe(0);
    expect(birdAfter(plan, free, 0, [0, 3])).toBe(15);
    const play = startOf(readLeaf('AA.b./.x.b./...../...../.....'));
    expect(WAYS.map((way) => birdStep(play, way))).toEqual([7, 11, 5, null]);
    expect(lampOn(readLeaf('AAst./..st./...../...../.....'), true)).toEqual(['s', 't']);
  });

  it('lets nobody crawl through others', () => {
    const play = startOf(leaf);
    expect(crawl(play, 'A', 1)).toBe(null);
    expect(crawl(play, 'b', 3)).toBe(null);
    expect(crawl(play, 'b', 0)).toBe(null);
    expect(crawl(play, 'x', 0)).toBe(null);
  });

  it('takes moves back one by one, and to the start', () => {
    const start = startOf(leaf);
    const once = crawl(start, 'b', 2)!;
    const twice = crawl(once, 'a', 1)!;
    expect(undone(twice)).toBe(once);
    expect(undone(undone(twice))).toBe(start);
    expect(undone(start)).toBe(start);
  });

  it('sends Rosa off by herself as soon as her way is free', () => {
    let play = startOf(leaf);
    play = crawl(play, 'b', 2)!;
    expect(isFree(play)).toBe(false);
    play = crawl(play, 'a', 2)!;
    expect(isFree(play)).toBe(true);
    expect(play.out).toEqual(['A']);
    expect(movesOf(play)).toBe(2);
  });

  it('a tap crawls one cell that way, or back from the end', () => {
    const play = startOf(leaf);
    expect(nudge(play, 'b', 1)).toBe(1);
    expect(nudge(play, 'b', -1)).toBe(1);
    expect(nudge(play, 'A', 1)).toBe(null);
  });

  it('the lamp shows who is in the way, then who moves first, never where to', () => {
    expect(lampOn(leaf, false)).toEqual(['b', 'a']);
    const strong = lampOn(leaf, true);
    expect(strong).toHaveLength(1);
    const first = solve(leaf)![0]!;
    expect(strong[0]).toBe(first.id);
    expect(crawlerOf(leaf, strong[0]!)).toBeTruthy();
  });

  it('gives stars for leaves within their goal', () => {
    expect(starsFor([true, true, true])).toBe(3);
    expect(starsFor([true, false, true])).toBe(2);
    expect(starsFor([true, false, true, true])).toBe(3);
    expect(starsFor([true, false, false, true])).toBe(2);
    expect(starsFor([false, false, true])).toBe(1);
  });

  it('gives longer jams more time, and quicker paces less', () => {
    const [off, ...paces] = JAM_PACES.map(({ id }) => id);
    expect(snailSeconds(off!, 5)).toBe(0);
    for (const pace of paces) expect(snailSeconds(pace, 6)).toBeGreaterThan(snailSeconds(pace, 2));
    const seconds = paces.map((pace) => snailSeconds(pace, 5));
    expect([...seconds].sort((a, b) => b - a)).toEqual(seconds);
    expect(parseJamPace('fast')).toBe('fast');
    expect(parseJamPace('gull')).toBe('off');
  });
});
