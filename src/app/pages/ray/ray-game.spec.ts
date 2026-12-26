import { describe, expect, it } from 'vite-plus/test';
import { frameOf, lightSeconds, SPEED } from './ray-frame';
import {
  canOpen,
  guess,
  hallSeconds,
  helpFor,
  isClean,
  lightOf,
  mirrorsLeft,
  mostShown,
  openShutter,
  parseRayPace,
  startPlay,
  starsFor,
  tapStand,
  turnMirror,
} from './ray-game';
import type { Board } from './ray-optics';

/** Light comes in at the bottom left; a mirror at (2, 2) sends it up to the animal, or down. */
const HALL: Board = {
  kind: 'turn',
  cols: 4,
  rows: 3,
  suns: [{ x: 0, y: 2, way: 0 }],
  mirrors: [{ x: 2, y: 2, tilt: '\\', half: false }],
  pillars: [],
  glasses: [],
  crystals: [{ x: 1, y: 2 }],
  statues: [{ x: 2, y: 0, animal: 1, tint: null }],
  bats: [],
  stands: [],
  hand: 0,
  open: false,
};
const GUESS: Board = {
  ...HALL,
  kind: 'guess',
  mirrors: [{ x: 2, y: 2, tilt: '/', half: false }],
  statues: [...HALL.statues, { x: 0, y: 0, animal: 2, tint: null }],
};
const SET: Board = {
  ...HALL,
  kind: 'set',
  mirrors: [],
  stands: [
    { x: 2, y: 2 },
    { x: 3, y: 0 },
  ],
  hand: 1,
};

describe('turning the mirrors', () => {
  it('shows nothing before the shutter opens, and then whether it is right', () => {
    const play = turnMirror(startPlay(HALL), 0);
    expect(play).toMatchObject({ open: false, solved: false, tilts: ['/'] });
    expect(frameOf(play, { number: 1 })).toMatchObject({ legs: [], wakeAt: [null] });
    const lit = openShutter(play);
    expect(lit).toMatchObject({ open: true, solved: true, misses: 0 });
    expect(frameOf(lit, { number: 1 })).toMatchObject({ wakeAt: [5], shineAt: [2], calls: null });
    expect(openShutter(lit)).toBe(lit);
    expect(turnMirror(lit, 0)).toBe(lit);
  });

  it('leaves the light on after a miss, and then every turn shows at once', () => {
    const missed = openShutter(startPlay(HALL));
    expect(missed).toMatchObject({ open: true, solved: false, misses: 1 });
    expect(canOpen(missed)).toBe(false);
    expect(turnMirror(missed, 0)).toMatchObject({ solved: true, misses: 1 });
    expect(turnMirror(missed, 5)).toBe(missed);
  });

  it('is live from the start in an open hall', () => {
    const play = startPlay({ ...HALL, open: true });
    expect(canOpen(play)).toBe(false);
    expect(turnMirror(play, 0)).toMatchObject({ solved: true, misses: 0 });
  });
});

describe('putting mirrors up', () => {
  it('goes from one lean to the other and away again, with no more than there are', () => {
    let play = startPlay(SET);
    expect(mirrorsLeft(play)).toBe(1);
    play = tapStand(play, 1);
    expect(play.put).toEqual([null, '/']);
    expect(mirrorsLeft(play)).toBe(0);
    expect(tapStand(play, 0)).toBe(play);
    play = tapStand(play, 1);
    expect(play.put).toEqual([null, '\\']);
    play = tapStand(play, 1);
    expect(play.put).toEqual([null, null]);
    expect(openShutter(tapStand(play, 0)).solved).toBe(true);
  });
});

describe('saying who wakes up', () => {
  it('lets the light in for the right animal only', () => {
    const wrong = guess(startPlay(GUESS), 1);
    expect(wrong).toMatchObject({ open: false, solved: false, misses: 1, wrong: [1] });
    expect(guess(wrong, 1)).toBe(wrong);
    expect(guess(wrong, 0)).toMatchObject({ open: true, solved: true, misses: 1 });
    expect(turnMirror(wrong, 0)).toBe(wrong);
    expect(openShutter(wrong)).toBe(wrong);
  });
});

describe('help', () => {
  it('shows one more piece of the way, but never who wakes up', () => {
    let play = startPlay(GUESS);
    const legs = lightOf(play).legs.length;
    for (let n = 0; n < 5; n++) play = helpFor(play);
    expect(play.shown).toBe(mostShown(play));
    expect(play.shown).toBeLessThan(legs);
    expect(frameOf(play, { number: 1 }).wakeAt).toEqual([null, null]);
  });

  it('shows where the light left the way it is on now', () => {
    const missed = openShutter(startPlay(HALL));
    expect(frameOf(missed, { number: 1 }).lost).toBeNull();
    expect(frameOf(helpFor(missed), { number: 1 }).lost).toMatchObject({ x: 2, y: 2 });
    expect(turnMirror(helpFor(missed), 0).shown).toBe(0);
  });
});

describe('stars and time', () => {
  it('counts what was right at once and without help', () => {
    const missed = openShutter(startPlay(HALL));
    expect(isClean(startPlay(HALL), false)).toBe(true);
    expect(isClean(startPlay(HALL), true)).toBe(false);
    expect(isClean(missed, false)).toBe(false);
    expect(starsFor([true, true, true, false])).toBe(3);
    expect(starsFor([true, false])).toBe(2);
    expect(starsFor([true, false, false])).toBe(1);
  });

  it('gives more time for more to think about, and none without a clock', () => {
    expect(hallSeconds('off', HALL)).toBe(0);
    expect(hallSeconds('relaxed', HALL)).toBeGreaterThan(hallSeconds('normal', HALL));
    expect(hallSeconds('normal', HALL)).toBeGreaterThan(hallSeconds('fast', HALL));
    const more = { ...HALL, mirrors: [0, 1, 2, 3].map((y) => ({ ...HALL.mirrors[0]!, y })) };
    expect(hallSeconds('normal', more)).toBeGreaterThan(hallSeconds('normal', HALL));
    expect(parseRayPace('fast')).toBe('fast');
    expect(parseRayPace('warp')).toBe('off');
    expect(lightSeconds(lightOf(startPlay(HALL)).legs)).toBeCloseTo(4 / SPEED);
  });
});
