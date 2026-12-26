import { describe, expect, it } from 'vite-plus/test';
import type { HopBoard, LoadBoard, RaftBoard, RiseBoard } from './tub-boards';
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

describe('salt, wood and a boat', () => {
  it('an egg is a stepping stone in salty water only', () => {
    const plain: HopBoard = { kind: 'hop', wants: 'float', gaps: 1, things: ['egg', 'cork'] };
    expect(drop(startPlay(plain), 0)).toMatchObject({ misses: 1, landed: [] });
    expect(drop(startPlay({ ...plain, salt: true }), 0)).toMatchObject({ misses: 0, solved: true });
  });
  it('four wooden cubes lift the water by two lines', () => {
    const wooden: RiseBoard = { ...glass, goal: 4, pieces: [{ cubes: 4, made: 'wood' }, { cubes: 2, made: 'gold' }] }; // prettier-ignore
    const play = drop(startPlay(wooden), 0);
    expect(levelOf(play)).toBe(2);
    expect(drop(play, 1).solved).toBe(true);
  });
  it('the boat counts kilos: too many come back, and too few can be taken off', () => {
    const boat: LoadBoard = { kind: 'load', goal: 7, start: [], take: 2, cargo: [{ kilos: 1, look: 'crate' }, { kilos: 3, look: 'chest' }, { kilos: 4, look: 'barrel' }, { kilos: 5, look: 'barrel' }] }; // prettier-ignore
    const three = drop(startPlay(boat), 1);
    expect(levelOf(three)).toBe(3);
    expect(drop(three, 2)).toMatchObject({ solved: true, misses: 0 });
    expect(drop(three, 3)).toMatchObject({ inside: [1], misses: 1, last: { what: 'over' } });
    const low = drop(three, 0);
    expect(low).toMatchObject({ solved: false, misses: 1, last: { what: 'low' } });
    expect(takeOut(low, 0).inside).toEqual([1]);
    expect(roundSeconds('normal', boat)).toBeGreaterThanOrEqual(20);
  });
});

describe('somebody has to be found', () => {
  const one: RaftBoard = { ...raft, aboard: [{ who: 'pig', seat: -1 }], crew: ['mouse', 'hedgehog', 'cat', 'pig'], take: 1, wet: [-3, -2, 1, 3] }; // prettier-ignore
  it('goes to the only free place at once, and the next one takes its place', () => {
    const start = startPlay(one);
    expect(start.hold).toBeNull();
    const light = choose(start, 0);
    expect(light).toMatchObject({ seats: [2, null, null, null], misses: 1, solved: false });
    expect(sit({ ...start, hold: 1 }, 1)).toMatchObject({ seats: [null, null, null, null] });
    expect(choose(light, 1)).toMatchObject({ seats: [null, 2, null, null], solved: true });
  });
  it('two places: who comes too many sends the last one back', () => {
    const two: RaftBoard = { ...one, aboard: [{ who: 'pig', seat: -1 }], take: 2, wet: [-3, -2, 3] }; // prettier-ignore
    const first = sit(choose(startPlay(two), 0), 1);
    expect(first).toMatchObject({ seats: [1, null, null, null], hold: null });
    const crooked = sit(choose(first, 3), 2);
    expect(crooked).toMatchObject({ misses: 1, last: { what: 'tips' } });
    const wrong = sit(choose(first, 2), 2);
    expect(wrong).toMatchObject({ misses: 1, last: { what: 'leans' } });
    expect(choose(wrong, 1)).toMatchObject({ seats: [1, null, null, null], hold: 1 });
  });
  it('one has to move: it stays until it is shown a place', () => {
    const all: RaftBoard = { ...raft, from: [-1, 1] };
    const start = startPlay(all);
    expect(start).toMatchObject({ seats: [-1, 1], hold: null });
    const held = choose(start, 1);
    expect(held).toMatchObject({ seats: [-1, 1], hold: 1 });
    expect(sit(held, 2)).toMatchObject({ seats: [-1, 2], solved: true, misses: 0 });
    expect(sit(held, 3)).toMatchObject({ seats: [-1, 3], solved: false, misses: 1, hold: null });
    expect(sit(choose(start, 0), -3)).toMatchObject({ seats: [-1, 1], last: { what: 'tips' } });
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
