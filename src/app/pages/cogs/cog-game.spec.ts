import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { frameOf, roundTime, watchSeconds } from './cog-frame';
import {
  canRun,
  helpFor,
  holdCog,
  isClean,
  parseCogPace,
  rightOf,
  say,
  sendHamster,
  starsFor,
  startPlay,
  takeOut,
  tapPeg,
  tellers,
  toySeconds,
  whyNot,
} from './cog-game';
import { type Board, run } from './cog-gears';
import { boardsOf, cogStages } from './cog-stages';

/** The bear wants to go the other way round than the hamster: two small ones, or none in the middle. */
const SET: Board = {
  kind: 'set',
  ask: null,
  width: 10,
  height: 4,
  cogs: [
    { x: 2, y: 2, size: 2 },
    { x: 9, y: 2, size: 1 },
  ],
  pegs: [5, 6, 7].map((x) => ({ x, y: 2 })),
  tray: [1, 1, 2],
  belts: [],
  dancers: [{ at: 1, who: 0, way: -1, pace: null }],
  rounds: 0,
  choices: [],
  live: false,
};
const TAKE: Board = {
  ...SET,
  kind: 'take',
  cogs: [
    { x: 2, y: 3, size: 2 },
    { x: 5, y: 3, size: 1 },
    { x: 6.732, y: 2, size: 1 },
    { x: 6.732, y: 4, size: 1 },
    { x: 8.464, y: 1, size: 1 },
  ],
  pegs: [],
  tray: [],
  dancers: [{ at: 4, who: 2, way: null, pace: null }],
};
const EVERY = cogStages.flatMap((stage) => [1, 2, 3, 4].flatMap((seed) => boardsOf(stage, seeded(seed)))); // prettier-ignore

describe('putting cogs up', () => {
  it('puts the one in the hand on a peg, and takes it away again', () => {
    const start = startPlay(SET);
    expect(start).toMatchObject({ hold: 1, runs: false, put: [null, null, null] });
    const one = tapPeg(start, 0);
    expect(one).toMatchObject({ put: [1, null, null], hold: 1 });
    const two = tapPeg(one, 2);
    // No small one is left, so the hand takes the next kind.
    expect(two).toMatchObject({ put: [1, null, 1], hold: 2 });
    // Here is no room for the big one, and there is none of the small ones.
    expect(tapPeg(two, 1)).toBe(two);
    expect(holdCog(two, 1)).toBe(two);
    expect(tapPeg(two, 0)).toMatchObject({ put: [null, null, 1], hold: 1 });
  });

  it('is only solved when the hamster runs', () => {
    const ready = tapPeg(tapPeg(startPlay(SET), 0), 2);
    expect(ready.solved).toBe(false);
    expect(sendHamster(ready)).toMatchObject({ solved: true, runs: true, misses: 0 });
    expect(canRun(startPlay(SET))).toBe(false);
  });

  it('goes on running after a miss, so that every change shows', () => {
    const wrong = sendHamster(tapPeg(holdCog(startPlay(SET), 2), 1));
    expect(wrong).toMatchObject({ solved: false, runs: true, misses: 1 });
    expect(whyNot(wrong)).toEqual({ trouble: 'way', who: 0 });
    expect(canRun(wrong)).toBe(false);
    const empty = tapPeg(wrong, 1);
    expect(whyNot(empty)).toEqual({ trouble: 'still', who: 0 });
    const right = tapPeg(tapPeg(holdCog(empty, 1), 0), 2);
    expect(right).toMatchObject({ solved: true, misses: 1 });
    expect(tapPeg(right, 0)).toBe(right);
  });
});

describe('taking one out', () => {
  it('frees the ring, one cog at a time', () => {
    const start = startPlay(TAKE);
    expect(frameOf(start, { number: 1 })).toMatchObject({ calls: 'cogs' });
    expect(whyNot(start)).toEqual({ trouble: 'stuck', who: 2 });
    // Neither the hamster's own cog nor the one under the cat comes off.
    expect(takeOut(start, 0)).toBe(start);
    expect(takeOut(start, 4)).toBe(start);
    const wrong = sendHamster(takeOut(start, 2));
    expect(wrong).toMatchObject({ solved: false, out: 2, misses: 1 });
    expect(takeOut(wrong, 2).out).toBeNull();
    expect(takeOut(wrong, 3)).toMatchObject({ solved: true, out: 3 });
  });
});

describe('saying it before it runs', () => {
  it('lets the hamster run for the right answer only', () => {
    for (const board of EVERY) {
      if (board.kind !== 'pick' && board.kind !== 'count') continue;
      const right = rightOf(board);
      const all = board.kind === 'count' ? board.choices : board.dancers.map((_, n) => n);
      const wrong = all.find((one) => one !== right)!;
      const missed = say(startPlay(board), wrong);
      expect(missed).toMatchObject({ solved: false, runs: false, wrong: [wrong] });
      expect(say(missed, wrong)).toBe(missed);
      expect(say(missed, right)).toMatchObject({ solved: true, runs: true, misses: 1 });
    }
  });
});

describe('help', () => {
  it('never shows how anybody turns who is asked about', () => {
    let some = 0;
    for (const board of EVERY) {
      if (board.kind !== 'pick' || board.ask !== 'way') continue;
      let play = startPlay(board);
      for (let n = 0; n < 9; n++) play = helpFor(play);
      const { tells } = frameOf(play, { number: 1 });
      expect(tells[0]).toBe(1);
      for (const { at } of board.dancers) expect(tells[at]).toBeNull();
      some += tellers(play).length ? 1 : 0;
    }
    expect(some).toBeGreaterThan(20);
  });

  it('goes from cog to cog where something is to be put up', () => {
    let play = tapPeg(holdCog(startPlay(SET), 2), 1);
    expect(frameOf(play, { number: 1 }).tells).toEqual([1, null, null, null, null]);
    play = helpFor(play);
    expect(frameOf(play, { number: 1 }).tells).toEqual([1, null, null, -1, null]);
    play = helpFor(play);
    expect(frameOf(play, { number: 1 }).tells).toEqual([1, 1, null, -1, null]);
  });

  it('shows the teeth where it is about speed', () => {
    const board = EVERY.find(({ ask }) => ask === 'fast')!;
    expect(frameOf(startPlay(board), { number: 1 }).teeth).toBe(false);
    const helped = frameOf(helpFor(startPlay(board)), { number: 1 });
    expect(helped.teeth).toBe(true);
    expect(helped.tells.filter(Boolean)).toHaveLength(1);
    // Also where somebody wants to be fast, and does not mind which way.
    const pace = EVERY.find(({ kind, dancers }) => kind === 'set' && dancers[0]!.pace)!;
    expect(frameOf(helpFor(tapPeg(startPlay(pace), 0)), { number: 1 }).teeth).toBe(true);
  });
});

describe('stars and time', () => {
  it('counts what was right at once and without help', () => {
    const missed = sendHamster(tapPeg(startPlay(SET), 0));
    expect(isClean(startPlay(SET), false)).toBe(true);
    expect(isClean(startPlay(SET), true)).toBe(false);
    expect(isClean(missed, false)).toBe(false);
    expect(starsFor([true, true, true, false])).toBe(3);
    expect(starsFor([true, false])).toBe(2);
    expect(starsFor([true, false, false])).toBe(1);
  });

  it('gives more time for more to think about, and none without a clock', () => {
    expect(toySeconds('off', SET)).toBe(0);
    expect(toySeconds('relaxed', SET)).toBeGreaterThan(toySeconds('normal', SET));
    expect(toySeconds('normal', SET)).toBeGreaterThan(toySeconds('fast', SET));
    expect(toySeconds('normal', { ...SET, cogs: TAKE.cogs })).toBeGreaterThan(toySeconds('normal', SET)); // prettier-ignore
    expect(parseCogPace('fast')).toBe('fast');
    expect(parseCogPace('warp')).toBe('off');
  });

  it('never makes anybody wait long until all rounds are counted', () => {
    for (const board of EVERY) {
      expect(watchSeconds(board)).toBeLessThan(7);
      if (board.kind !== 'count') continue;
      expect(watchSeconds(board)).toBeGreaterThan(board.rounds * roundTime(board.rounds));
      expect(run(board.cogs).stuck).toBeNull();
    }
  });
});
