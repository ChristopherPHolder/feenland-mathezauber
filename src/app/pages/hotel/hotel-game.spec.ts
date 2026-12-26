import { describe, expect, it } from 'vite-plus/test';
import {
  hasMoved,
  helpFor,
  isClean,
  letterSeconds,
  parseHotelPace,
  pick,
  put,
  ring,
  starsFor,
  startPlay,
  thingsAt,
} from './hotel-game';
import type { Letter } from './hotel-wishes';

/** The red ball goes on the bed, but not the blue one; nothing may lie on the shelf. */
const LETTER: Letter = {
  room: { floor: ['bed', 'table', 'chest'] },
  guest: 1,
  lines: [
    { t: 'notThis', thing: { kind: 'ball', color: 'red' }, other: { kind: 'ball', color: 'blue' }, claim: { rel: 'on', piece: 'bed' } }, // prettier-ignore
    { t: 'empty', rel: 'on', piece: 'shelf' },
    { t: 'chat', n: 0 },
  ],
  things: [{ kind: 'ball', color: 'red' }, { kind: 'ball', color: 'blue' }, { kind: 'hat' }, { kind: 'key' }, { kind: 'cake' }], // prettier-ignore
  start: { 'red ball': null, 'blue ball': null, hat: 'on shelf', key: null, cake: null },
};
const start = startPlay(LETTER);

describe('the rules of The Ghost Hotel', () => {
  it('picks one thing up at a time', () => {
    const one = pick(start, 'hat');
    expect(one.picked).toBe('hat');
    expect(pick(one, 'key').picked).toBe('key');
    expect(pick(one, 'hat').picked).toBeNull();
    expect(pick(start, 'teddy')).toBe(start);
  });

  it('puts things into the room and back, never more than three in one place', () => {
    let play = put(start, 'red ball', 'on bed');
    play = put(play, 'key', 'on bed');
    play = put(play, 'cake', 'on bed');
    expect(thingsAt(LETTER, play.where, 'on bed')).toEqual(['red ball', 'key', 'cake']);
    expect(put(play, 'hat', 'on bed')).toBe(play);
    expect(put(play, 'key', null).where['key']).toBeNull();
    expect(hasMoved(start)).toBe(false);
    expect(hasMoved(play)).toBe(true);
  });

  it('is right when every line is, and nothing else has been brought', () => {
    let play = put(start, 'red ball', 'on bed');
    let looked = ring(play);
    expect(looked.result).toBe('wrong');
    expect(looked.play.marks).toEqual([true, false, true]);
    // What lay on the shelf may go anywhere.
    play = put(looked.play, 'hat', null);
    expect(play.marks).toEqual([true, null, true]);
    expect(isClean(play)).toBe(false);
    play = put(play, 'cake', 'in chest');
    looked = ring(play);
    expect(looked.result).toBe('wrong');
    expect(looked.play.extras).toEqual(['cake']);
    expect(looked.play.marks).toEqual([true, true, true]);
    looked = ring(put(looked.play, 'cake', null));
    expect(looked.play).toMatchObject({ solved: true, misses: 2, extras: [] });
    expect(ring(looked.play).result).toBe('none');
    expect(put(looked.play, 'cake', 'on bed')).toBe(looked.play);
  });

  it('sees the wrong one of two', () => {
    const { play } = ring(put(put(start, 'blue ball', 'on bed'), 'hat', 'under bed'));
    expect(play.marks[0]).toBe(false);
    expect(play.extras).toEqual(['blue ball']);
  });

  it('counts stars by what was right at once and without help', () => {
    expect(isClean(start)).toBe(true);
    expect(isClean(helpFor(start))).toBe(false);
    expect(starsFor([true, true, true, true])).toBe(3);
    expect(starsFor([true, true, true, false])).toBe(3);
    expect(starsFor([true, true, false, false])).toBe(2);
    expect(starsFor([false, false, true, false])).toBe(1);
  });

  it('gives a long letter more time than a short one', () => {
    const short = { ...LETTER, lines: LETTER.lines.slice(0, 1) };
    for (const pace of ['relaxed', 'normal', 'fast'] as const)
      expect(letterSeconds(pace, LETTER)).toBeGreaterThan(letterSeconds(pace, short));
    expect(letterSeconds('relaxed', LETTER)).toBeGreaterThan(letterSeconds('fast', LETTER));
    expect(letterSeconds('off', LETTER)).toBe(0);
    expect(parseHotelPace('fast')).toBe('fast');
    expect(parseHotelPace('quick')).toBe('off');
  });
});
