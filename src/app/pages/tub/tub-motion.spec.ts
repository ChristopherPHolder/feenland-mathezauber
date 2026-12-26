import { describe, expect, it } from 'vite-plus/test';
import type { Board } from './tub-boards';
import { CLIMBS, frameOf, SETS_OFF, watchSeconds } from './tub-frame';
import { choose, drop, sit, startPlay, takeOut, type TubPlay } from './tub-game';
import { BANK, BEFORE, DECK, deckOf, LINE, tubLayout } from './tub-layout';
import { type Happens, LEAN, Tub } from './tub-motion';
import { STUFF } from './tub-stuff';
import { Surface } from './tub-water';

const HOP: Board = { kind: 'hop', wants: 'float', gaps: 2, things: ['plank', 'key', 'apple'] };
const RISE: Board = { kind: 'rise', goal: 3, start: [], take: 1, kilos: false, pieces: [{ cubes: 3, made: 'stone' }, { cubes: 4, made: 'gold' }] }; // prettier-ignore
const RAFT: Board = { kind: 'raft', seats: 2, aboard: [], crew: ['pig', 'hedgehog'], limit: 4 };

/** A bath that can be played with, sixty pictures a second. */
function bath(board: Board, calm = false) {
  const tub = new Tub();
  const at = tubLayout(1000, 600, board);
  const seen: Happens[] = [];
  const show = (play: TubPlay) =>
    tub.take(frameOf(play, { number: 1, mood: play.solved ? 'glad' : 'play' }), at, calm);
  const wait = (seconds: number) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      tub.step(1 / 60);
      seen.push(...tub.happened.splice(0));
    }
  };
  return { tub, at, seen, show, wait };
}

describe('what moves in the bath', () => {
  it('lets wood float, and metal go down to the floor', () => {
    const { tub, at, seen, show, wait } = bath(HOP);
    let play = startPlay(HOP);
    show(play);
    expect(tub.bodies.map(({ x, y }) => ({ x, y }))).toEqual(at.rack);
    show((play = drop(play, 0)));
    show((play = drop(play, 1)));
    wait(4);
    expect(tub.bodies[0]!.y).toBeCloseTo(-STUFF.plank.draft, 0);
    expect(tub.bodies[0]!.x).toBeCloseTo(at.gaps[0]!, 1);
    expect(tub.bodies[1]!.y).toBeCloseTo(at.floor);
    expect(seen.map(({ what }) => what)).toEqual(['splash', 'splash', 'thud']);
  });

  it('lets the mouse go across only when there is a way', () => {
    const { tub, at, show, wait } = bath(HOP);
    let play = startPlay(HOP);
    show((play = drop(play, 0)));
    wait(3);
    expect(tub.hero).toMatchObject({ x: -at.half + 0.7, y: BANK });
    show((play = drop(play, 2)));
    wait(SETS_OFF - 0.1);
    expect(tub.hero.x).toBe(-at.half + 0.7);
    wait(watchSeconds(HOP) - SETS_OFF + 0.1);
    expect(tub.hero.x).toBeCloseTo(at.half - 0.7);
    expect(tub.hero.mood).toBe('glad');
  });

  it('raises the water by one line for every cube, whatever it weighs', () => {
    const { tub, at, show, wait } = bath(RISE);
    show(startPlay(RISE));
    expect(tub.level).toBeCloseTo(BEFORE);
    show(drop(startPlay(RISE), 0));
    wait(watchSeconds(RISE) + 1);
    expect(tub.level).toBeCloseTo(BEFORE + 3 * LINE, 1);
    expect(tub.level).toBeCloseTo(at.ledge, 1);
    expect(tub.hero.x).toBeGreaterThan(at.glass + 1);
    expect(tub.hero.y).toBeGreaterThanOrEqual(at.ledge);
  });

  it('lets too much run over, and takes it out again', () => {
    const { tub, at, seen, show, wait } = bath(RISE);
    show(startPlay(RISE));
    show(drop(startPlay(RISE), 1));
    let most = 0;
    for (let n = 0; n < 30; n++) {
      wait(0.1);
      most = Math.max(most, tub.level);
    }
    expect(most).toBeGreaterThan(at.ledge);
    expect(seen.map(({ what }) => what)).toContain('wet');
    expect(tub.level).toBeCloseTo(BEFORE, 1);
    expect(tub.bodies[1]).toMatchObject({ phase: 'rest', ...at.rack[1] });
  });

  it('lets wood float in the glass, with half of it over the water', () => {
    const board: Board = { kind: 'rise', goal: 5, start: [], take: 2, kilos: false, pieces: [{ cubes: 4, made: 'wood' }, { cubes: 3, made: 'stone' }] }; // prettier-ignore
    const { tub, show, wait } = bath(board);
    show(startPlay(board));
    const one = drop(startPlay(board), 0);
    show(one);
    wait(4);
    expect(tub.level).toBeCloseTo(BEFORE + 2 * LINE, 1);
    expect(tub.bodies[0]!.y).toBeCloseTo(tub.level - 0.9, 0);
    // The duck sits on it.
    expect(tub.hero.y).toBeGreaterThan(tub.level + 0.7);
    show(drop(one, 1));
    wait(5);
    expect(tub.level).toBeCloseTo(BEFORE + 5 * LINE, 1);
    expect(tub.bodies[1]!.y).toBe(0);
    show(takeOut(one, 0));
    const calm = bath(board, true);
    calm.show(startPlay(board));
    calm.show(one);
    expect(calm.tub.level).toBeCloseTo(BEFORE + 2 * LINE);
    expect(calm.tub.bodies[0]!.y).toBeCloseTo(BEFORE + 2 * LINE - 0.9);
  });

  it('pushes the boat down by one line for every kilo, and lets go of what is too heavy', () => {
    const board: Board = { kind: 'load', goal: 7, start: [{ kilos: 1, look: 'chest' }], take: 2, cargo: [{ kilos: 2, look: 'crate' }, { kilos: 4, look: 'barrel' }, { kilos: 7, look: 'barrel' }] }; // prettier-ignore
    const { tub, at, seen, show, wait } = bath(board);
    show(startPlay(board));
    expect(tub.deck).toBeCloseTo(deckOf(1));
    const one = drop(startPlay(board), 0);
    show(one);
    wait(4);
    expect(tub.deck).toBeCloseTo(deckOf(3), 2);
    expect(tub.bodies[0]!.y).toBeCloseTo(tub.deck, 0);
    show(drop(one, 2));
    let low = 9;
    for (let n = 0; n < 20; n++) {
      wait(0.1);
      low = Math.min(low, tub.deck);
    }
    expect(low).toBeLessThan(deckOf(7));
    wait(3);
    expect(tub.deck).toBeCloseTo(deckOf(3), 2);
    expect(tub.bodies[2]).toMatchObject({ phase: 'rest', ...at.rack[2] });
    show(drop(one, 1));
    wait(3);
    expect(tub.deck).toBeCloseTo(deckOf(7), 2);
    expect(seen.some(({ what }) => what === 'splash')).toBe(true);
    const calm = bath(board, true);
    calm.show(startPlay(board));
    calm.show(one);
    expect(calm.tub.deck).toBeCloseTo(deckOf(3));
    expect(calm.tub.bodies[0]!.y).toBeCloseTo(deckOf(3));
  });

  it('moves one of them on the raft, and has everybody back on their places after a splash', () => {
    const board: Board = { kind: 'raft', seats: 3, aboard: [], crew: ['pig', 'hedgehog'], limit: 4, from: [-1, 1] }; // prettier-ignore
    const { tub, at, show, wait } = bath(board);
    expect(at.shelves).toHaveLength(0);
    show(startPlay(board));
    expect(tub.lean).toBeCloseTo(-2 * LEAN);
    show(sit(choose(startPlay(board), 0), -3));
    wait(6);
    expect(tub.bodies.map(({ goal }) => goal)).toEqual([{ at: 'seat', seat: -1 }, { at: 'seat', seat: 1 }]); // prettier-ignore
    expect(tub.lean).toBeCloseTo(-2 * LEAN, 1);
    show(sit(choose(startPlay(board), 1), 2));
    wait(4);
    expect(tub.lean).toBeCloseTo(0, 2);
  });

  it('leans the raft to the heavier side, and levels it again', () => {
    const { tub, show, wait } = bath(RAFT);
    let play = sit(startPlay(RAFT), 1);
    show(startPlay(RAFT));
    show(play);
    wait(4);
    expect(tub.lean).toBeCloseTo(4 * LEAN, 2);
    expect(tub.bodies[0]!.y).toBeLessThan(DECK);
    show((play = sit(play, -2)));
    wait(4);
    expect(tub.lean).toBeCloseTo(0, 2);
  });

  it('tips everybody into the water, and has them all back on the shelf', () => {
    const { tub, at, seen, show, wait } = bath(RAFT);
    show(startPlay(RAFT));
    show(sit(startPlay(RAFT), 2));
    let most = 0;
    for (let n = 0; n < 20; n++) {
      wait(0.1);
      most = Math.max(most, tub.lean);
    }
    expect(most).toBeGreaterThan(0.35);
    expect(seen.some(({ what }) => what === 'splash')).toBe(true);
    wait(CLIMBS);
    expect(tub.bodies[0]).toMatchObject({ phase: 'rest', ...at.rack[0] });
    expect(tub.lean).toBeCloseTo(0, 1);
  });

  it('is there at once when nothing should move', () => {
    const { tub, at, show } = bath(HOP, true);
    show(startPlay(HOP));
    show(drop(startPlay(HOP), 1));
    expect(tub.bodies[1]!.y).toBe(at.floor);
    show(drop(drop(startPlay(HOP), 0), 2));
    expect(tub.hero.x).toBeCloseTo(at.half - 0.7);
  });
});

describe('waves', () => {
  it('run along and come to rest, and no water is lost', () => {
    const water = new Surface(-3, 3);
    water.splash(0, 3);
    let far = 0;
    for (let n = 0; n < 60; n++) {
      water.step(1 / 60);
      far = Math.max(far, Math.abs(water.at(2.5, true)));
    }
    expect(far).toBeGreaterThan(0.02);
    for (let n = 0; n < 600; n++) water.step(1 / 60);
    expect(Math.max(...water.high.map(Math.abs))).toBeLessThan(0.02);
    expect(Math.abs(water.high.reduce((sum, one) => sum + one, 0))).toBeLessThan(0.05);
  });
});
