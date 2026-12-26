import { describe, expect, it } from 'vite-plus/test';
import {
  advance,
  answersOf,
  check,
  choices,
  choose,
  current,
  helpFor,
  isClean,
  mostSlots,
  MUSEUM_PACES,
  type MuseumPlay,
  parseMuseumPace,
  pick,
  starsFor,
  startPlay,
  stepSeconds,
  swap,
} from './museum-game';
import type { MuseumTask } from './museum-stages';
import { inOrder } from './museum-things';

const GAP: MuseumTask = { kind: 'gap', row: ['pyramid', 'train'], queue: ['castle', 'dino'], years: false }; // prettier-ignore
const WHOSE: MuseumTask = {
  kind: 'whose',
  people: ['stone', 'knight'],
  queue: ['shield', 'spear'],
};
const ODD: MuseumTask = { kind: 'odd', person: 'rome', things: ['wax', 'tv', 'arena', 'castle'], odd: ['tv', 'castle'] }; // prettier-ignore
const SORT: MuseumTask = { kind: 'sort', row: ['dino', 'train', 'castle', 'smartphone'] };

describe('the rules of The Time Museum', () => {
  it('puts one thing after the other into the row', () => {
    let play = startPlay(GAP);
    expect(current(play)).toBe('castle');
    expect(choices(play)).toBe(3);
    expect(mostSlots(GAP)).toBe(4);
    expect(answersOf(play)).toEqual([1]);
    play = choose(play, 1).play;
    expect(play).toMatchObject({ solved: true, put: 1, row: ['pyramid', 'castle', 'train'] });
    play = advance(play)!;
    expect(current(play)).toBe('dino');
    expect(play).toMatchObject({ solved: false, put: null });
    play = choose(play, 0).play;
    expect(inOrder(play.row)).toBe(true);
    expect(advance(play)).toBeNull();
    expect(isClean(play)).toBe(true);
  });

  it('ropes off a wrong gap, and does not count it twice', () => {
    const { play, result } = choose(startPlay(GAP), 0);
    expect(result).toBe('wrong');
    expect(play).toMatchObject({ struck: [0], misses: 1, solved: false, row: GAP.kind === 'gap' ? GAP.row : [] }); // prettier-ignore
    expect(choose(play, 0).result).toBe('none');
    expect(choose(play, 9).result).toBe('none');
    const right = choose(play, 1);
    expect(right.result).toBe('right');
    expect(isClean(right.play)).toBe(false);
    // The next thing begins afresh.
    expect(advance(right.play)).toMatchObject({ struck: [], misses: 0 });
  });

  it('gives a thing to the person of its time', () => {
    const play = choose(startPlay(WHOSE), 1).play;
    expect(play.given).toEqual([[], ['shield']]);
    expect(choose(advance(play)!, 0).play.given).toEqual([['spear'], ['shield']]);
  });

  it('knows the child who could see it first', () => {
    const play = startPlay({ kind: 'first', queue: ['tv'] });
    expect(choices(play)).toBe(5);
    expect(answersOf(play)).toEqual([2]);
    expect(choose(play, 1).result).toBe('wrong');
    expect(choose(play, 3).result).toBe('wrong');
    expect(choose(play, 2).result).toBe('right');
  });

  it('finds everything that was not there yet, in any order', () => {
    let play = startPlay(ODD);
    expect(choose(play, 0).result).toBe('wrong');
    play = choose(play, 3).play;
    expect(play.found).toEqual(['castle']);
    play = advance(play)!;
    expect(choose(play, 3).result).toBe('none');
    expect(answersOf(play)).toEqual([1]);
    play = choose(play, 1).play;
    expect(advance(play)).toBeNull();
  });

  it('swaps two things, and says with ropes what is right', () => {
    let play = startPlay(SORT);
    const looked = check(play);
    expect(looked.result).toBe('wrong');
    expect(looked.play.links).toEqual([true, false, true]);
    play = pick(looked.play, 1);
    expect(play.picked).toBe(1);
    // The same one again puts it down.
    expect(pick(play, 1)).toMatchObject({
      picked: null,
      row: SORT.kind === 'sort' ? SORT.row : [],
    });
    play = pick(play, 2);
    expect(play).toMatchObject({ picked: null, links: null });
    expect(check(play).result).toBe('right');
    expect(check(play).play.solved).toBe(true);
    expect(swap(check(play).play, 0, 1).row).toEqual(play.row);
    expect(choose(play, 1).result).toBe('none');
  });

  it('helps without ever giving the answer away', () => {
    for (const task of [GAP, WHOSE, ODD, { kind: 'first', queue: ['tv'] } as const]) {
      let play: MuseumPlay = startPlay(task);
      for (let n = 0; n < 8; n++) {
        play = helpFor(play);
        for (const answer of answersOf(play)) expect(play.struck).not.toContain(answer);
        // One wrong one always stays: there is still something to think about.
        expect(choices(play) - play.struck.length).toBeGreaterThan(answersOf(play).length);
      }
      expect(isClean(play)).toBe(false);
    }
    expect(helpFor(startPlay(SORT)).links).toEqual([true, false, true]);
  });

  it('gives a star for coming through, and three for thinking first', () => {
    expect(starsFor([true, true, true, false])).toBe(3);
    expect(starsFor([true, false])).toBe(2);
    expect(starsFor([true, false, false])).toBe(1);
  });

  it('has a night of every length', () => {
    expect(parseMuseumPace('fast')).toBe('fast');
    expect(parseMuseumPace('junk')).toBe('off');
    for (const task of [GAP, WHOSE, ODD, SORT]) {
      const [off, ...some] = MUSEUM_PACES.map(({ id }) => stepSeconds(id, startPlay(task)));
      expect(off).toBe(0);
      expect(some).toEqual([...some].sort((a, b) => b - a));
      expect(some.at(-1)).toBeGreaterThanOrEqual(10);
    }
  });
});
