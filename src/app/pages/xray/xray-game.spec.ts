import { describe, expect, it } from 'vite-plus/test';
import { bodyOf } from './xray-bodies';
import {
  choose,
  goals,
  guess,
  helpFor,
  isClean,
  lightSize,
  lightStart,
  partsOf,
  startPlay,
  starsFor,
  targetAt,
  taskSeconds,
  warmth,
  XRAY_PACES,
} from './xray-game';
import type { XrayTask } from './xray-stages';

const things: XrayTask = {
  kind: 'things',
  patient: 'dog',
  things: [
    { toy: 'drum', at: [50, 60], food: false },
    { toy: 'apple', at: [62, 60], food: true },
    { toy: 'bus', at: [74, 60], food: false },
  ],
};
const way: XrayTask = {
  kind: 'way',
  patient: 'child',
  way: 'food',
  toy: 'apple',
  stations: ['mouth', 'gullet', 'stomach'],
};
const who: XrayTask = {
  kind: 'who',
  patient: 'cat',
  cards: ['dog', 'cat', 'rabbit', 'frog'],
  alike: true,
};
const part = (name: 'heart' | 'skull'): XrayTask => ({
  kind: 'part',
  patient: 'child',
  part: name,
});

describe('the rules of The X-ray Clinic', () => {
  it('takes out what does not belong in a tummy, and leaves the food', () => {
    const start = startPlay(things);
    expect(targetAt(start, [51, 61])).toEqual({ on: 'thing', n: 0 });
    expect(targetAt(start, [50, 90])).toBeNull();
    const food = choose(start, { on: 'thing', n: 1 });
    expect(food).toMatchObject({ result: 'food', play: { misses: 1, solved: false } });
    const one = choose(food.play, { on: 'thing', n: 0 });
    expect(one.result).toBe('found');
    // What is out cannot be tapped any more: the next one is meant.
    expect(targetAt(one.play, [50, 60])).toBeNull();
    expect(choose(one.play, { on: 'thing', n: 0 }).result).toBe('none');
    const all = choose(one.play, { on: 'thing', n: 2 });
    expect(all).toMatchObject({ result: 'solved', play: { solved: true } });
    expect(isClean(all.play)).toBe(false);
  });

  it('finds a part, and remembers what was tapped before', () => {
    const start = startPlay(part('heart'));
    const wrong = choose(start, { on: 'part', part: 'liver' });
    expect(wrong).toMatchObject({ result: 'other', play: { tried: ['liver'], misses: 1 } });
    expect(choose(wrong.play, { on: 'part', part: 'liver' }).play.tried).toEqual(['liver']);
    const right = choose(start, { on: 'part', part: 'heart' });
    expect(right.result).toBe('solved');
    expect(isClean(right.play)).toBe(true);
    // Nose and mouth are only there when something travels through the body.
    expect(partsOf(part('heart')).map(({ id }) => id)).not.toContain('nose');
    expect(partsOf(part('skull')).map(({ id }) => id)).not.toContain('heart');
  });

  it('finds the crack in the middle of a healthy bone', () => {
    const task: XrayTask = { kind: 'crack', patient: 'dog', crack: 0 };
    const { at } = bodyOf('dog').cracks[0]!;
    expect(targetAt(startPlay(task), at)).toEqual({ on: 'crack' });
    expect(choose(startPlay(task), { on: 'crack' }).result).toBe('solved');
    expect(choose(startPlay(task), { on: 'part', part: 'skull' }).result).toBe('healthy');
  });

  it('sends the apple the whole way, one place after the other', () => {
    let play = startPlay(way);
    expect(choose(play, { on: 'part', part: 'stomach' }).result).toBe('later');
    expect(choose(play, { on: 'part', part: 'lungs' }).result).toBe('wrongWay');
    ({ play } = choose(play, { on: 'part', part: 'mouth' }));
    // Where it has been already is no mistake.
    expect(choose(play, { on: 'part', part: 'mouth' })).toMatchObject({
      result: 'known',
      play: { misses: 0 },
    });
    ({ play } = choose(play, { on: 'part', part: 'gullet' }));
    expect(choose(play, { on: 'part', part: 'stomach' })).toMatchObject({
      result: 'solved',
      play: { solved: true, step: 3 },
    });
  });

  it('strikes wrong cards, and helps with one of them, but always leaves two', () => {
    let play = startPlay(who);
    ({ play } = guess(play, 'dog'));
    expect(play).toMatchObject({ struck: ['dog'], misses: 1 });
    expect(guess(play, 'dog').result).toBe('none');
    play = helpFor(play);
    expect(play.struck).toHaveLength(2);
    play = helpFor(helpFor(play));
    expect(play.struck).toHaveLength(2);
    expect(play.struck).not.toContain('cat');
    expect(guess(play, 'cat').result).toBe('solved');
  });

  it('warms the light on the way to what is looked for, and tells nothing else', () => {
    const play = helpFor(startPlay(things));
    expect(play).toMatchObject({ helped: true, out: new Set() });
    const [goal] = goals(play);
    expect(warmth(play, goal!)).toBe(1);
    expect(warmth(play, [50, 35])).toBeLessThan(1);
    expect(warmth(play, [50, 35])).toBeGreaterThan(warmth(play, [10, 5]));
    // The food is no goal.
    expect(goals(play)).toHaveLength(2);
  });

  it('has a light that begins beside the patient and gets smaller, but never goes out', () => {
    for (const task of [things, way, who, part('skull')]) {
      expect(lightSize(task, 0.5)).toBeLessThan(lightSize(task, 1));
      expect(lightSize(task, 0)).toBeGreaterThan(8);
      expect(targetAt(startPlay(task), lightStart(task))).toBeNull();
    }
  });

  it('gives more time for more to do, and none without a clock', () => {
    for (const { id, share } of XRAY_PACES)
      for (const task of [things, way, who, part('heart')]) {
        const seconds = taskSeconds(id, task);
        if (!share) expect(seconds).toBe(0);
        else expect(seconds).toBeGreaterThanOrEqual(15);
      }
  });

  it('gives three stars for nearly everything at the first go', () => {
    expect(starsFor([true, true, true, true, false])).toBe(3);
    expect(starsFor([true, true, false, false])).toBe(2);
    expect(starsFor([true, false, false])).toBe(1);
  });
});
