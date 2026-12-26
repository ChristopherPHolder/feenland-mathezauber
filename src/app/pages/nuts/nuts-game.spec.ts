import { describe, expect, it } from 'vite-plus/test';
import {
  clockSeconds,
  freeMisses,
  helpFor,
  isFixed,
  letGo,
  parseNutPace,
  starsFor,
  startPlay,
  touch,
} from './nuts-game';
import type { Part } from './nuts-machine';
import { EMPTY_TRAY, type NutTask } from './nuts-stages';

const board = (way: -1 | 1): Part => ({ id: 'board', way });
const tips = (way: -1 | 1): Part => ({ id: 'switch', way });
const [L, R] = [board(-1), board(1)];
const base: NutTask = {
  kind: 'lead',
  rows: 2,
  parts: [null, L, R],
  tray: { ...EMPTY_TRAY, board: 1 },
  nuts: ['hazel'],
  gold: 0,
  want: 0,
  turns: 0,
  baskets: [null, null, 'hazel'],
  shares: [],
  stays: false,
};
const sort: NutTask = {
  ...base,
  kind: 'sort',
  nuts: ['hazel', 'walnut', 'hazel', 'walnut'],
  tray: { ...EMPTY_TRAY, board: 1, switch: 1 },
  baskets: ['hazel', null, 'walnut'],
};

describe('Building', () => {
  it('puts a part in, tips it, and takes it out again with the next tap', () => {
    const play = startPlay(base);
    const put = touch(play, 0, 'board');
    expect(put.change).toBe('put');
    expect(put.play.parts[0]).toEqual(L);
    expect(put.play.tray.board).toBe(0);
    const tip = touch(put.play, 0, null);
    expect(tip.change).toBe('tip');
    expect(tip.play.parts[0]).toEqual(R);
    const take = touch(tip.play, 0, null);
    expect(take.change).toBe('take');
    expect(take.play.parts[0]).toBeNull();
    expect(take.play.tray).toEqual(base.tray);
  });

  it('takes a crossing out at once, which has only one way to stand', () => {
    const play = startPlay({ ...base, tray: { ...EMPTY_TRAY, cross: 1 } });
    const put = touch(play, 0, 'cross').play;
    expect(touch(put, 0, null).change).toBe('take');
  });

  it('leaves alone what is screwed on, and needs something in the hand', () => {
    const play = startPlay(base);
    expect(isFixed(play, 1)).toBe(true);
    expect(touch(play, 1, 'board').change).toBe('none');
    expect(touch(play, 0, null).change).toBe('none');
    expect(touch(play, 0, 'switch').change).toBe('none');
  });
});

describe('Letting go', () => {
  it('a way for one nut works when it lands in the basket', () => {
    const play = startPlay(base);
    expect(letGo(play)).toMatchObject({ run: { good: false }, play: { misses: 1 } });
    const left = touch(play, 0, 'board').play;
    expect(letGo(left).run.good).toBe(false);
    const right = touch(left, 0, null).play;
    expect(letGo(right)).toMatchObject({ run: { good: true, until: 1 }, play: { misses: 0 } });
  });

  it('stops after the first nut that goes wrong, and the machine is as it was', () => {
    const wrong = touch(startPlay(sort), 0, 'board').play;
    const { run, play } = letGo(wrong);
    expect(run).toMatchObject({ good: false, each: [true, false, true, false], until: 2 });
    expect(play.parts).toEqual(wrong.parts);
    const good = letGo(touch(startPlay(sort), 0, 'switch').play);
    expect(good.run).toMatchObject({ good: true, until: 4 });
    expect(good.play.parts[0]).toEqual(tips(-1));
  });

  it('leaves the switches tipped where only the squirrel moves', () => {
    const task: NutTask = { ...base, kind: 'catch', parts: [tips(-1), L, R], tray: EMPTY_TRAY };
    const first = letGo({ ...startPlay(task), spot: 0 });
    expect(first.run.good).toBe(true);
    expect(first.play.parts[0]).toEqual(tips(1));
    expect(letGo(first.play).run.good).toBe(false);
    expect(letGo({ ...first.play, spot: 2 }).run.good).toBe(true);
  });

  it('counts what one place gets', () => {
    const task: NutTask = {
      ...base,
      kind: 'count',
      parts: [tips(-1), tips(-1), R],
      tray: EMPTY_TRAY,
      nuts: Array.from({ length: 8 }, () => 'hazel' as const),
      want: 4,
    };
    const good = [0, 1, 2].map((spot) => letGo({ ...startPlay(task), spot }).run.good);
    expect(good).toEqual([false, false, true]);
    expect(letGo(startPlay(task)).run.good).toBe(false);
  });

  it('says which nut is one too many for its basket', () => {
    const task: NutTask = {
      ...base,
      kind: 'share',
      nuts: ['hazel', 'hazel', 'hazel', 'hazel'],
      shares: [2, null, 2],
    };
    const { run } = letGo(touch(startPlay(task), 0, 'board').play);
    expect(run).toMatchObject({ good: false, each: [true, true, false, false], until: 3 });
  });
});

describe('The lantern', () => {
  it('shows the beginning of a way and never the last part', () => {
    const play = startPlay({
      ...base,
      kind: 'catch',
      rows: 3,
      parts: [L, R, L, R, L, R],
      tray: EMPTY_TRAY,
    });
    expect(helpFor(play, false).places).toEqual([0]);
    expect(helpFor(play, true).places).toEqual([0, 1]);
  });

  it('numbers how many nuts come by, and says the last row only when asked again', () => {
    const play = startPlay({
      ...base,
      kind: 'count',
      parts: [tips(-1), tips(-1), R],
      tray: EMPTY_TRAY,
      nuts: Array.from({ length: 8 }, () => 'hazel' as const),
      want: 4,
    });
    expect(helpFor(play, false).numbers).toEqual({ 0: 8 });
    expect(helpFor(play, true).numbers).toEqual({ 0: 8, 1: 4, 2: 4 });
  });

  it('points at the first place that is not right, and later at the basket, never at the part', () => {
    expect(helpFor(startPlay(base), false)).toMatchObject({ places: [0], nut: 0, basket: null });
    expect(helpFor(startPlay(base), true)).toMatchObject({ places: [0], basket: 2 });
    const good = touch(startPlay(sort), 0, 'switch').play;
    expect(helpFor(good, false).places).toEqual([]);
  });
});

describe('Stars, points and the wind', () => {
  it('gives stars for what was done alone', () => {
    expect(starsFor([true, true, true])).toBe(3);
    expect(starsFor([true, false])).toBe(2);
    expect(starsFor([false, false, true])).toBe(1);
  });
  it('lets a machine be tried out once, and an answer count the first time', () => {
    expect(freeMisses({ kind: 'share' })).toBe(1);
    expect(freeMisses({ kind: 'count' })).toBe(0);
  });
  it('has less time on a faster pace', () => {
    expect(['relaxed', 'normal', 'fast'].map((p) => clockSeconds(parseNutPace(p), 60))).toEqual([
      96, 60, 39,
    ]);
    expect(parseNutPace('storm')).toBe('off');
  });
});
