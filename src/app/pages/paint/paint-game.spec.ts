import { describe, expect, it } from 'vite-plus/test';
import {
  again,
  back,
  canGoBack,
  chooseStreet,
  helpFor,
  isClean,
  paint,
  type PaintPlay,
  parsePaintPace,
  picksStart,
  picksStreet,
  standAt,
  startPlay,
  starsFor,
  townSeconds,
  turnTo,
  whiteAt,
} from './paint-game';
import { openStreets, paintLeft, solve, startOf, type Town } from './paint-net';

const town = (streets: readonly (readonly [number, number])[], more: Partial<Town> = {}): Town => ({
  cols: 3,
  rows: 2,
  corners: Array.from({ length: 6 }, (_, n) => ({ x: n % 3, y: Math.floor(n / 3) })),
  streets: streets.map(([a, b]) => ({ a, b })),
  starts: [0],
  tank: null,
  shops: [],
  choice: null,
  lake: false,
  ...more,
});
/** A square, and a street that leads out of it. */
const SQUARE = town([[0, 1], [1, 4], [4, 3], [3, 0], [1, 2]], { starts: [1] }); // prettier-ignore
const go = (play: PaintPlay, ...streets: number[]) =>
  streets.reduce((now, street) => paint(now, street).play, play);

describe('the rules of Wet Paint!', () => {
  it('paints street by street, and never the same one twice', () => {
    const one = paint(startPlay(SQUARE), 0);
    expect(one.result).toBe('on');
    expect(one.play.at).toEqual([0]);
    expect(paint(one.play, 0)).toEqual({ play: one.play, result: 'none' });
    expect(paint(one.play, 4).result).toBe('none');
    const last = paint(go(one.play, 3, 2, 1), 4);
    expect(last.result).toBe('done');
    expect(isClean(last.play)).toBe(true);
  });

  it('is stuck at the end of the wrong street, and goes back', () => {
    const { play, result } = paint(startPlay(SQUARE), 4);
    expect(result).toBe('stuck');
    expect(paint(play, 0).result).toBe('none');
    const before = back(play);
    expect(before).toMatchObject({ stuck: false, at: [1], trail: [], stucks: 1 });
    expect(isClean(go(before, 0, 3, 2, 1, 4))).toBe(false);
    expect(canGoBack(before)).toBe(false);
    expect(again(go(startPlay(SQUARE), 0, 3))).toEqual(startPlay(SQUARE));
  });

  it('goes back for free as long as nobody was stuck', () => {
    const turned = back(go(startPlay(SQUARE), 0));
    expect(isClean(go(turned, 1, 2, 3, 0, 4))).toBe(true);
  });

  it('lets the child choose the first corner, and choose again', () => {
    const play = startPlay({ ...SQUARE, starts: [null] });
    expect(picksStart(play)).toBe(true);
    expect(openStreets(play, 0)).toEqual([]);
    const stands = standAt(play, 3);
    expect(stands.at).toEqual([3]);
    expect(standAt(stands, 1)).toBe(stands);
    expect(back(go(stands, 3))).toMatchObject({ at: [3], trail: [] });
    expect(back(stands).at).toEqual([null]);
  });

  it('drives only the way the arrow points', () => {
    const streets = SQUARE.streets.map((street, n) => (n ? street : { ...street, oneWay: true }));
    const play = startPlay({ ...SQUARE, streets });
    expect(openStreets(play, 0)).toEqual([1, 4]);
    expect(openStreets(go(play, 1, 2, 3), 0)).toEqual([0]);
  });

  it('runs out of paint, and fills up at the shop', () => {
    const plan = { ...SQUARE, tank: 3, shops: [0] };
    const wrong = go(startPlay(plan), 0, 3, 2, 1);
    expect(paintLeft(wrong, 0)).toBe(0);
    expect(wrong.stuck).toBe(true);
    const right = go(startPlay(plan), 1, 2, 3);
    expect(paintLeft(right, 0)).toBe(3);
    expect(go(right, 0, 4).solved).toBe(true);
  });

  it('takes the truck that can do it', () => {
    const play = startPlay(town([[0, 1], [3, 4], [4, 5]], { starts: [0, 3] })); // prettier-ignore
    const second = paint(play, 1).play;
    expect(second).toMatchObject({ turn: 1, at: [0, 4] });
    expect(turnTo(second, 0).turn).toBe(0);
    expect(turnTo(second, 5)).toBe(second);
    // The first one has nothing left to do, but nobody is stuck yet.
    expect(paint(second, 0).result).toBe('on');
    expect(go(second, 0, 2).solved).toBe(true);
    expect(back(go(second, 0))).toMatchObject({ turn: 0, at: [0, 4] });
  });

  it('builds one street or closes one, and takes it back again', () => {
    const plan = town([[0, 1], [1, 4], [4, 3], [3, 0], [1, 2]], { starts: [1], choice: { kind: 'build', streets: [3, 4] } }); // prettier-ignore
    const play = startPlay(plan);
    expect(picksStreet(play)).toBe(true);
    expect(paint(play, 0).result).toBe('none');
    expect(chooseStreet(play, 0)).toBe(play);
    const built = chooseStreet(play, 3);
    expect(go(built, 0, 3, 2, 1).solved).toBe(true);
    expect(back(built).chosen).toBeNull();
    const closed = chooseStreet(startPlay({ ...plan, choice: { kind: 'close', streets: [3, 4] } }), 4); // prettier-ignore
    expect(openStreets(closed, 0)).toEqual([0, 1]);
  });

  it('counts the white streets for whoever asks, and that costs the clean run', () => {
    const play = helpFor(startPlay(SQUARE));
    expect(whiteAt(play)).toEqual([2, 3, 1, 2, 2, 0]);
    expect(whiteAt(go(play, 0))).toEqual([1, 2, 1, 2, 2, 0]);
    expect(isClean(play)).toBe(false);
  });

  it('finds a way where there is one', () => {
    expect(solve(startOf(SQUARE))!.trail).toHaveLength(5);
    expect(solve(startOf({ ...SQUARE, starts: [4] }))).toBeNull();
  });

  it('gives stars for the towns that went well, and time for the size of a town', () => {
    expect(starsFor([true, true, true, false])).toBe(3);
    expect(starsFor([true, true, false, false])).toBe(2);
    expect(starsFor([false, false, false, true])).toBe(1);
    expect(townSeconds('off', SQUARE)).toBe(0);
    expect(townSeconds('fast', SQUARE)).toBeLessThan(townSeconds('normal', SQUARE));
    expect(townSeconds('normal', SQUARE)).toBeLessThan(townSeconds('relaxed', SQUARE));
    expect(parsePaintPace('fast')).toBe('fast');
    expect(parsePaintPace('x')).toBe('off');
  });
});
