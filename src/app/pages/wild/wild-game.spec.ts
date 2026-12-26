import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { fewest, many } from './wild-day';
import {
  answerOf,
  cardsOf,
  change,
  changesMade,
  helpFor,
  isClean,
  isLiving,
  missing,
  parseWildPace,
  roomLeft,
  startDay,
  startPlay,
  starsFor,
  stillEats,
  tap,
  taskSeconds,
  troubleOf,
  type WildPlay,
  winterAsks,
} from './wild-game';
import { BEES, GAPS_4, type KindId, WINTERS_5 } from './wild-kinds';
import {
  type LivingTask,
  openRound,
  type TaskSpec,
  wildStages,
  type WildTask,
} from './wild-stages';

const first = (spec: TaskSpec, seed = 1): WildTask =>
  openRound({ tasks: [spec] }, seeded(seed))[0]!;
const POND = { land: 'pond', kinds: ['algae', 'flea', 'stickleback', 'heron'] } as const;
const settle = () => first({ kind: 'settle', from: [POND], hunters: 1, spare: 1 }) as LivingTask;
const add = (play: WildPlay, kind: KindId, n = 1): WildPlay => {
  for (let k = 0; k < n; k++) play = change(play, kind, 1) as WildPlay;
  return play;
};

describe('settling', () => {
  it('counts the room, and the hunters stay', () => {
    const play = add(startPlay(settle()), 'algae', 4);
    expect(roomLeft(play)).toBe(6);
    expect(change(play, 'heron', 1)).toBe('stays');
    expect(change(play, 'flea', -1)).toBe('none');
    expect(change(add(play, 'flea', 6), 'algae', 1)).toBe('full');
    expect(missing(play)).toEqual(['flea', 'stickleback']);
  });
  it('lets a day tell whether it works', () => {
    let play = add(add(add(startPlay(settle()), 'algae', 4), 'flea', 3), 'stickleback', 1);
    const bad = startDay(play);
    expect(bad.day.good).toBe(false);
    expect(troubleOf(bad.day)!.empty).toEqual(['stickleback']);
    expect(bad.play).toMatchObject({ misses: 1, solved: false });
    play = add(bad.play, 'stickleback');
    const good = startDay(play);
    expect(good.day.good).toBe(true);
    expect(good.play.solved).toBe(true);
    expect(isClean(good.play)).toBe(false);
  });
  it('helps by pointing at whose food is short, from the hunters down', () => {
    let play = add(startPlay(settle()), 'algae', 4);
    expect(helpFor(play).look).toBe('heron');
    play = add(play, 'stickleback', 2);
    expect(helpFor(play).look).toBe('stickleback');
    expect(helpFor(play).helped).toBe(true);
    expect(helpFor(play).counts).toEqual(play.counts);
    play = add(play, 'flea', 3);
    expect(helpFor(play).look).toBe('heron');
  });
});

describe('putting right', () => {
  it('allows only so many changes, and a look at the place as it is costs nothing', () => {
    for (let seed = 1; seed < 20; seed++) {
      const task = first({ kind: 'fix', from: [POND], changes: 2 }, seed) as LivingTask;
      let play = startPlay(task);
      expect(startDay(play).play.misses).toBe(0);
      expect(roomLeft(play)).toBe(0);
      const goal = fewest(task.kinds, task.fixed);
      const over = task.kinds.find((kind) => many(task.start, kind) > many(goal, kind))!;
      const short = task.kinds.find((kind) => many(task.start, kind) < many(goal, kind))!;
      expect(change(play, short, 1)).toBe('full');
      play = change(play, over, -1) as WildPlay;
      play = change(play, short, 1) as WildPlay;
      expect(changesMade(play)).toBe(2);
      expect(change(play, over, -1)).toBe('changes');
      // Taking a change back is never a change more.
      expect(change(play, short, -1)).toMatchObject({ solved: false });
      expect(startDay(play).day.good).toBe(true);
    }
  });
});

describe('cards', () => {
  it('builds a chain from the plant up', () => {
    let play = startPlay(first({ kind: 'chain', from: [POND], stranger: true }));
    expect(tap(play, 'heron').result).toBe('notPlant');
    for (const kind of POND.kinds) {
      expect(answerOf(play)).toBe(kind);
      const out = tap(play, kind);
      expect(out.result).toBe(kind === 'heron' ? 'solved' : 'next');
      play = out.play;
      if (kind === 'algae') {
        const wrong = tap(play, 'heron');
        expect(wrong.result).toBe('doesNotEat');
        expect(wrong.play.struck).toEqual([]);
        expect(wrong.play.misses).toBe(1);
      }
    }
    expect(isClean(play)).toBe(true);
    expect(tap(play, 'algae').result).toBe('none');
  });
  it('sends the stranger away as help', () => {
    const task = first({ kind: 'chain', from: [POND], stranger: true });
    const play = helpFor(startPlay(task));
    expect(play.struck).toHaveLength(1);
    expect(POND.kinds).not.toContain(play.struck[0]);
    expect(helpFor(play).struck).toEqual(play.struck);
  });
  it('says why somebody is not hungry, or not more', () => {
    const task = (asks: 'hungry' | 'more', lost: KindId, answer: KindId): WildTask => ({
      ...POND,
      kind: 'gone',
      asks,
      lost,
      answer,
      cards: POND.kinds.filter((kind) => kind !== lost),
      start: {},
    });
    const hungry = startPlay(task('hungry', 'flea', 'stickleback'));
    expect(tap(hungry, 'algae').result).toBe('plant');
    expect(tap(hungry, 'heron').result).toBe('still');
    expect(stillEats(hungry.task, 'heron')).toBe('stickleback');
    expect(tap(hungry, 'heron').play.struck).toEqual(['heron']);
    expect(tap(hungry, 'stickleback').result).toBe('solved');
    const more = startPlay(task('more', 'stickleback', 'flea'));
    expect(tap(more, 'heron').result).toBe('ate');
    expect(tap(more, 'algae').result).toBe('notEaten');
    expect(tap(more, 'flea').result).toBe('solved');
  });
  it('never strikes the answer, and leaves two to choose from', () => {
    for (const stage of wildStages)
      for (const task of openRound(stage, seeded(stage.stage))) {
        let play = startPlay(task);
        for (let n = 0; n < 6; n++) play = helpFor(play);
        expect(play.struck).not.toContain(answerOf(play));
        if (!isLiving(task))
          expect(cardsOf(task).length - play.struck.length).toBeGreaterThanOrEqual(2);
      }
  });
});

describe('the gap and the winter', () => {
  const gap = GAPS_4.find((one) => one.gap === 'grasshopper')!;
  it('takes only who eats what is below and is eaten above, and says which side is wrong', () => {
    const play = startPlay(first({ kind: 'gap', from: [gap] }));
    expect(cardsOf(play.task)).toHaveLength(4);
    expect(tap(play, 'zebra')).toMatchObject({ result: 'above', play: { misses: 1, struck: ['zebra'] } }); // prettier-ignore
    expect(tap(play, 'otter').result).toBe('below');
    expect(tap(play, 'grasshopper')).toMatchObject({ result: 'solved', play: { solved: true } });
  });
  it('asks first who flies away and then who sleeps, in any order', () => {
    const place = WINTERS_5.find(({ sleeps }) => sleeps.length === 2)!;
    let play = startPlay(first({ kind: 'winter', from: [place] }));
    expect(winterAsks(play)).toBe('flies');
    // A sleeper is looked for later, so the card stays; whoever is awake all winter is out.
    expect(tap(play, 'hedgehog')).toMatchObject({ result: 'noFlight', play: { struck: [] } });
    expect(tap(play, 'fox')).toMatchObject({ result: 'noFlight', play: { struck: ['fox'] } });
    play = tap(play, 'cuckoo').play;
    expect(winterAsks(play)).toBe('sleeps');
    expect(tap(play, 'marten').result).toBe('noSleep');
    for (const kind of ['hedgehog', 'dormouse'] as const) {
      expect(play.solved).toBe(false);
      expect(tap(play, kind).result).not.toBe('noSleep');
      play = tap(play, kind).play;
    }
    expect(play.solved).toBe(true);
    expect(isClean(play)).toBe(true);
  });
  it('points at the bees when some flowers are alone', () => {
    const [place] = BEES;
    let play = startPlay(first({ kind: 'settle', from: [place!], hunters: 3, spare: 0 }));
    play = add(add(play, 'clover', 4), 'bee', 1);
    expect(helpFor(play).look).toBe('bee');
    expect(troubleOf(startDay(play).day)!.alone).toEqual([3]);
    expect(startDay(add(play, 'bee')).day.good).toBe(true);
  });
});

/**
 * A child who tries things out: puts in one of each, lets the day begin, and then gives one more to
 * whatever is short, or takes one away from who eats too much. Every place has to open up to that.
 */
describe('a child who tries', () => {
  it('gets every place of the new levels to live after a few days', () => {
    const days: number[] = [];
    for (const stage of wildStages.filter(({ stage: n }) => [16, 17, 18].includes(n)))
      for (let seed = 1; seed <= 12; seed++)
        for (const task of openRound(stage, seeded(seed))) {
          let play = startPlay(task);
          if (!isLiving(task)) throw new Error('a place');
          const step = (kind: KindId, by: 1 | -1) => {
            const next = change(play, kind, by);
            if (typeof next !== 'string') play = next;
            return typeof next !== 'string';
          };
          for (const kind of missing(play)) step(kind, 1);
          let n = 0;
          for (; n < 40 && !play.solved; n++) {
            const begun = startDay(play);
            play = begun.play;
            const meal = troubleOf(begun.day);
            if (!meal) break;
            const short = meal.alone?.length ? meal.eater : (meal.empty[0] ?? meal.bites[0]!.food);
            // Where nothing more grows, there are too many who eat it.
            if (!step(short, 1) && !step(meal.eater, -1)) {
              const spare = task.kinds.find((kind) => !task.fixed[kind] && many(play.counts, kind) > 2); // prettier-ignore
              if (spare) step(spare, -1);
            }
          }
          expect(play.solved, `${stage.stage} ${task.kinds.join()}`).toBe(true);
          days.push(n + 1);
        }
    expect(days.reduce((sum, n) => sum + n, 0) / days.length).toBeLessThan(8);
  });
});

describe('stars and time', () => {
  it('counts what was right straight away', () => {
    expect(starsFor([true, true, true, false])).toBe(3);
    expect(starsFor([true, true, false, false])).toBe(2);
    expect(starsFor([true, false, false, false])).toBe(1);
  });
  it('gives time by the task', () => {
    expect(parseWildPace('sometimes')).toBe('off');
    for (const stage of wildStages)
      for (const task of openRound(stage, seeded(3))) {
        const [slow, fast] = [taskSeconds('relaxed', task), taskSeconds('fast', task)];
        expect(fast).toBeGreaterThanOrEqual(15);
        expect(slow).toBeGreaterThan(fast);
        expect(taskSeconds('off', task)).toBe(0);
      }
  });
});
