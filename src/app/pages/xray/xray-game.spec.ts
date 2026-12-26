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
  it('knows what was swallowed by its shadow, and lets it out', () => {
    const task: XrayTask = {
      kind: 'shadow',
      patient: 'dog',
      things: [{ toy: 'trumpet', at: [50, 60], food: false }],
      cards: ['guitar', 'trumpet', 'lamp'],
    };
    const wrong = guess(startPlay(task), 'lamp');
    expect(wrong.play).toMatchObject({ struck: ['lamp'], misses: 1, solved: false });
    const right = guess(wrong.play, 'trumpet');
    expect(right).toMatchObject({ result: 'solved', play: { solved: true, out: new Set([0]) } });
    expect(helpFor(startPlay(task)).struck).toEqual(['guitar']);
  });

  it('takes off the one cast under which the bone has healed', () => {
    const task: XrayTask = { kind: 'cast', patient: 'dog', casts: [0, 1, 2], healed: 1 };
    const { cracks } = bodyOf('dog');
    for (const n of task.casts)
      expect(targetAt(startPlay(task), cracks[n]!.at)).toEqual({ on: 'cast', n });
    expect(targetAt(startPlay(task), [60, 30])).toBeNull();
    expect(choose(startPlay(task), { on: 'cast', n: 0 })).toMatchObject({
      result: 'cracked',
      play: { misses: 1, solved: false },
    });
    expect(choose(startPlay(task), { on: 'cast', n: 1 }).result).toBe('solved');
  });

  it('looks for the bone that fits in the gap', () => {
    const task: XrayTask = {
      kind: 'gap',
      patient: 'dog',
      part: 'tail',
      cards: ['skull', 'tail', 'ribs'],
      outline: true,
    };
    expect(partsOf(task).map(({ id }) => id)).not.toContain('tail');
    expect(guess(startPlay(task), 'ribs').result).toBe('other');
    expect(guess(startPlay(task), 'tail').result).toBe('solved');
  });

  it('means the left of the child, from the front and from behind', () => {
    for (const behind of [false, true]) {
      const task: XrayTask = { kind: 'side', patient: 'child', part: 'hand', side: 'left', behind };
      const [low, high] = [
        targetAt(startPlay(task), [24, 78]),
        targetAt(startPlay(task), [96, 78]),
      ];
      const [right, wrong] = behind ? [low, high] : [high, low];
      expect(choose(startPlay(task), right!).result).toBe('solved');
      expect(choose(startPlay(task), wrong!).result).toBe('otherSide');
      for (const goal of goals(startPlay(task))) expect(goal[0] < 60).toBe(behind);
    }
  });

  it('is generous without the light', () => {
    const task = (blind: boolean): XrayTask => ({ kind: 'part', patient: 'child', part: 'heart', blind }); // prettier-ignore
    // Between the heart and a lung.
    const at = [69.5, 56.5] as const;
    expect(targetAt(startPlay(task(true)), at)).toEqual({ on: 'part', part: 'heart' });
    expect(targetAt(startPlay(task(false)), at)).toEqual({ on: 'part', part: 'lungs' });
    expect(targetAt(startPlay(task(true)), [50, 60])).toEqual({ on: 'part', part: 'lungs' });
  });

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
