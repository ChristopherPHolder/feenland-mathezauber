import { describe, expect, it } from 'vite-plus/test';
import type { HopBoard, RaftBoard, RiseBoard } from './tub-boards';
import { choose, drop, helpFor, isClean, leans, levelOf, roundSeconds, sit, starsFor, startPlay, takeOut } from './tub-game'; // prettier-ignore

const crossing: HopBoard = { kind: 'hop', wants: 'float', gaps: 2, things: ['nail', 'log', 'cork', 'rock'] }; // prettier-ignore
const glass: RiseBoard = {
  kind: 'rise',
  goal: 5,
  start: [],
  pieces: [{ cubes: 2, made: 'gold' }, { cubes: 3, made: 'stone' }, { cubes: 4, made: 'iron' }], // prettier-ignore
  take: 2,
  kilos: false,
};
const raft: RaftBoard = { kind: 'raft', seats: 3, aboard: [], crew: ['pig', 'hedgehog'], limit: 4 };

describe('the crossing', () => {
  it('fills the gaps from the left with what floats', () => {
    const play = drop(drop(startPlay(crossing), 1), 2);
    expect(play).toMatchObject({ landed: [1, 2], misses: 0, solved: true });
  });
  it('what sinks is lost, and the gap stays open', () => {
    const play = drop(startPlay(crossing), 0);
    expect(play).toMatchObject({ landed: [], lost: [{ thing: 0, gap: 0 }], misses: 1, solved: false }); // prettier-ignore
    expect(play.last).toMatchObject({ n: 1, what: 'lost', who: 0 });
    expect(drop(play, 0)).toBe(play);
  });
  it('the crab wants it the other way round', () => {
    const play = drop(drop(startPlay({ ...crossing, wants: 'sink' }), 0), 1);
    expect(play).toMatchObject({ landed: [0], lost: [{ thing: 1 }], misses: 1 });
  });
});

describe('the glass', () => {
  it('counts cubes, not kilos', () => {
    const play = drop(drop(startPlay(glass), 0), 1);
    expect(levelOf(play)).toBe(5);
    expect(play).toMatchObject({ solved: true, misses: 0 });
  });
  it('too much comes back, and costs', () => {
    const play = drop(drop(startPlay(glass), 0), 2);
    expect(play).toMatchObject({ inside: [0], misses: 1, solved: false, last: { what: 'over', who: 2 } }); // prettier-ignore
  });
  it('all in and still too low costs too, and a piece can be taken out again', () => {
    const low = drop(startPlay({ ...glass, take: 1 }), 0);
    expect(low).toMatchObject({ inside: [0], misses: 1, last: { what: 'low' } });
    expect(drop(low, 1)).toBe(low);
    expect(takeOut(low, 0)).toMatchObject({ inside: [], misses: 1 });
  });
});

describe('the raft', () => {
  it('takes one after the other and is done when it is level', () => {
    const first = sit(startPlay(raft), 1);
    expect(first).toMatchObject({ seats: [1, null], hold: 1, solved: false });
    expect(leans(first)).toBe(4);
    expect(sit(first, -2)).toMatchObject({ seats: [1, -2], hold: null, solved: true, misses: 0 });
  });
  it('tips when one side is too heavy, and everybody is back on the pier', () => {
    const play = sit(startPlay(raft), 2);
    expect(play).toMatchObject({ seats: [null, null], hold: 0, misses: 1 });
    expect(play.last).toMatchObject({ what: 'tips', riders: [2, null] });
  });
  it('all on board but crooked: somebody has to move', () => {
    const play = sit(sit(startPlay(raft), 1), -1);
    expect(play).toMatchObject({ solved: false, misses: 1, last: { what: 'leans' } });
    expect(sit(choose(play, 1), -2)).toMatchObject({ solved: true });
  });
  it('nobody sits where somebody is, and nobody else is held', () => {
    const play = sit(startPlay(raft), 1);
    expect(sit(play, 1)).toBe(play);
    expect(choose(startPlay(raft), 1).hold).toBe(1);
    expect(choose(play, 7)).toBe(play);
  });
});

describe('stars and time', () => {
  it('needs three quarters right at once for three stars', () => {
    expect(starsFor([true, true, true, true, false])).toBe(3);
    expect(starsFor([true, true, true, false, false])).toBe(2);
    expect(starsFor([true, false, false, false, false])).toBe(1);
  });
  it('help is not clean', () => {
    const play = startPlay(crossing);
    expect(isClean(play, false)).toBe(true);
    expect(isClean(play, true)).toBe(false);
    expect(helpFor(play).shown).toBe(true);
  });
  it('gives more time to longer rounds, and none without the clock', () => {
    expect(roundSeconds('off', crossing)).toBe(0);
    expect(roundSeconds('fast', crossing)).toBeLessThan(roundSeconds('relaxed', crossing));
    expect(roundSeconds('normal', raft)).toBeGreaterThanOrEqual(20);
  });
});
