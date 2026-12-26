import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  adviceFor,
  clockSeconds,
  dig,
  type DigPlay,
  flag,
  isDone,
  isRead,
  parseDigPace,
  starsFor,
  startPlay,
  storm,
} from './dig-game';
import { cluesOf, pictureOf } from './dig-pictures';
import { type DigTask, digStage, digStages, openRound } from './dig-stages';

const taskOf = (id: Parameters<typeof pictureOf>[0]): DigTask => ({
  picture: pictureOf(id),
  clues: cluesOf(pictureOf(id)),
  found: [],
});
/** Does what the map says until the wall is free. */
function mapSolves(start: DigPlay): DigPlay {
  let play = start;
  for (let n = 0; n < 200 && !isDone(play); n++) {
    const advice = adviceFor(play, true);
    if (advice?.kind !== 'square') throw new Error(`Stuck after ${n}`);
    play = advice.is === 'stone' ? dig(play, advice.square) : flag(play, advice.square);
  }
  return play;
}

describe('brushing the wall free', () => {
  // .rr. / rrrr / .tt. / .tt.
  const start = startPlay(taskOf('mushroom'));

  it('finds a stone, or nothing', () => {
    expect(start.squares.every((square) => square === 'sand')).toBe(true);
    expect(dig(start, 1)).toMatchObject({ order: [1], slips: 0 });
    const slip = dig(start, 0);
    expect(slip.squares[0]).toBe('bare');
    expect(slip.slips).toBe(1);
    expect(dig(slip, 0)).toBe(slip);
  });

  it('sweeps the rest of a line away once all of its stones are found', () => {
    const play = dig(dig(start, 1), 2);
    expect(play.squares.slice(0, 4)).toEqual(['bare', 'stone', 'stone', 'bare']);
    expect(isRead(play, { way: 'row', n: 0 })).toBe(true);
    expect(isRead(play, { way: 'row', n: 1 })).toBe(false);
    expect(play.slips).toBe(0);
  });

  it('keeps the brush off a flag, and takes it down', () => {
    const flagged = flag(start, 0);
    expect(flagged.squares[0]).toBe('flag');
    expect(dig(flagged, 0)).toMatchObject({ slips: 0, squares: start.squares });
    expect(flag(flagged, 0).squares[0]).toBe('sand');
    const found = dig(start, 1);
    expect(flag(found, 1)).toBe(found);
  });

  it('a storm covers the last stones again, and what was ruled out stays', () => {
    let play = [1, 2, 4, 5, 6].reduce(dig, start);
    play = storm(play);
    expect(play.order).toEqual([1, 2]);
    expect(play.squares[4]).toBe('sand');
    expect(play.squares[0]).toBe('bare');
    expect(storm(start)).toBe(start);
    const done = mapSolves(play);
    expect(storm(done)).toBe(done);
  });
});

describe('the special walls', () => {
  const wall = (stage: number) => openRound(digStage(`dig-${stage}`)!, seeded(4)).at(-1)!;

  it('begins with the stones that lie free, and no storm covers them', () => {
    const start = startPlay(wall(18));
    const { found } = start.task;
    expect(found.length).toBeGreaterThan(0);
    for (const n of found) expect(start.squares[n]).toBe('stone');
    expect(start.order).toEqual([]);
    expect(storm(start)).toBe(start);
    const next = adviceFor(start, true);
    if (next?.kind !== 'square') throw new Error('No advice');
    expect(storm(dig(start, next.square)).squares[next.square]).toBe('sand');
    expect(found.every((n) => storm(start).squares[n] === 'stone')).toBe(true);
  });

  it('does on the other half of a mirror wall what happens on this one', () => {
    const start = startPlay(wall(19));
    const { squares } = start.task.picture;
    const { width } = start.task.picture;
    const other = (n: number) => n - (n % width) + width - 1 - (n % width);
    const stone = squares.findIndex((glaze) => glaze);
    const bare = squares.findIndex((glaze) => !glaze);
    const found = dig(start, stone);
    expect([found.squares[stone], found.squares[other(stone)]]).toEqual(['stone', 'stone']);
    expect(storm(found).squares[other(stone)]).toBe('sand');
    // Two squares, but only one slip.
    const slip = dig(start, bare);
    expect([slip.squares[bare], slip.squares[other(bare)]]).toEqual(['bare', 'bare']);
    expect(slip.slips).toBe(1);
    expect(flag(start, bare).squares[other(bare)]).toBe('flag');
    expect(flag(flag(start, bare), other(bare)).squares).toEqual(start.squares);
  });
});

describe('the old map', () => {
  it('shows the easiest line first, and a square only when asked again', () => {
    const start = startPlay(taskOf('mushroom'));
    expect(adviceFor(start, false)).toEqual({ kind: 'line', line: { way: 'row', n: 1 } });
    expect(adviceFor(start, true)).toMatchObject({ kind: 'square', square: 4, is: 'stone' });
  });

  it('finds a flag on a stone before anything else', () => {
    const play = flag(startPlay(taskOf('mushroom')), 5);
    expect(adviceFor(play, true)).toEqual({ kind: 'wrong', square: 5 });
  });

  it.each(digStages.map(({ stage }) => stage))('level %i: leads to the end', (stage) => {
    for (let seed = 1; seed <= 6; seed++)
      for (const task of openRound(digStage(`dig-${stage}`)!, seeded(seed * 5 + stage))) {
        const done = mapSolves(startPlay(task));
        expect(done.slips).toBe(0);
        // It also finds the way on after a storm.
        const half = done.order.slice(0, 4).reduce(dig, startPlay(task));
        expect(isDone(mapSolves(storm(half)))).toBe(true);
      }
  });
});

describe('stars and time', () => {
  it('gives stars for the walls read alone', () => {
    expect(starsFor([true, true, true])).toBe(3);
    expect(starsFor([true, false])).toBe(2);
    expect(starsFor([true, false, false])).toBe(1);
  });
  it('gives more time to a bigger wall, and to a gentler pace', () => {
    const small = taskOf('mushroom');
    const big = taskOf('meerkat');
    expect(clockSeconds('off', big)).toBe(0);
    expect(clockSeconds('fast', small)).toBeLessThan(clockSeconds('normal', small));
    expect(clockSeconds('normal', small)).toBeLessThan(clockSeconds('normal', big));
    expect(parseDigPace('quick')).toBe('off');
    expect(parseDigPace('fast')).toBe('fast');
  });
});
