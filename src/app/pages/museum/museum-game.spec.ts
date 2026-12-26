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

  it('calls one after the other, and the last one is left over', () => {
    let play = startPlay({ kind: 'parade', from: 'old', things: ['castle', 'smartphone', 'dino'] });
    expect(choose(play, 0).result).toBe('wrong');
    // Too early this time, but the next one in the row: it is not ruled out for long.
    play = choose(choose(play, 0).play, 2).play;
    expect(play).toMatchObject({ found: ['dino'], solved: true });
    play = advance(play)!;
    expect(play.struck).toEqual([]);
    expect(choose(play, 2).result).toBe('none');
    expect(answersOf(play)).toEqual([0]);
    play = choose(play, 0).play;
    expect(advance(play)).toBeNull();
    expect(answersOf(startPlay({ kind: 'parade', from: 'new', things: ['castle', 'smartphone', 'dino'] }))).toEqual([1]); // prettier-ignore
  });

  it('takes old things to new ones, finds to their layer and years to their piece of the rope', () => {
    const job = startPlay({
      kind: 'job',
      jobs: ['call', 'light', 'write'],
      queue: ['wax', 'lamp'],
    });
    expect(answersOf(job)).toEqual([2]);
    expect(choose(job, 2).play.given).toEqual([[], [], ['wax']]);
    const dig = startPlay({ kind: 'dig', layers: ['today', 'knight', 'stone'], leads: ['scooter', null, 'spear'], blank: [1], queue: ['shield'] }); // prettier-ignore
    expect(answersOf(dig)).toEqual([1]);
    expect(choose(dig, 0).result).toBe('wrong');
    expect(choose(dig, 1).play.given).toEqual([[], ['shield'], []]);
    const rope = startPlay({ kind: 'rope', rope: [-5000, -4000, -3000, -2000, -1000, 0], queue: ['pyramid', 'castle', 'coin'] }); // prettier-ignore
    expect(choices(rope)).toBe(5);
    expect(answersOf(rope)).toEqual([0]);
    expect(answersOf(advance(choose(rope, 0).play)!)).toEqual([4]);
    expect(answersOf(startPlay({ kind: 'rope', rope: [1700, 1800, 1900], queue: ['train'] }))).toEqual([1]); // prettier-ignore
  });

  it('knows what was in between, and who could pack the chest', () => {
    const between = startPlay({ kind: 'between', after: 'castle', before: 'train', things: ['smartphone', 'caravel', 'dino'] }); // prettier-ignore
    expect(answersOf(between)).toEqual([1]);
    expect(choose(between, 0).result).toBe('wrong');
    expect(advance(choose(between, 1).play)).toBeNull();
    const chest = startPlay({ kind: 'chest', queue: ['tv'], chests: [['camera', 'tv', 'phone']] });
    expect(current(chest)).toBe('tv');
    expect(answersOf(chest)).toEqual([2]);
    expect(choose(chest, 2).play.given[2]).toEqual(['tv']);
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
    const more: readonly MuseumTask[] = [
      { kind: 'first', queue: ['tv'] },
      { kind: 'parade', from: 'new', things: ['castle', 'smartphone', 'dino', 'tv'] },
      { kind: 'job', jobs: ['call', 'light', 'write'], queue: ['wax'] },
      { kind: 'dig', layers: ['today', 'knight', 'stone'], leads: ['scooter', null, 'spear'], blank: [1], queue: ['shield'] }, // prettier-ignore
      { kind: 'rope', rope: [1500, 1600, 1700, 1800], queue: ['balloon'] },
      { kind: 'between', after: 'castle', before: 'train', things: ['tv', 'caravel', 'dino'] },
      { kind: 'chest', queue: ['tv'], chests: [['camera', 'tv', 'phone']] },
    ];
    for (const task of [GAP, WHOSE, ODD, ...more]) {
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
