import { describe, expect, it } from 'vite-plus/test';
import {
  BALL_PACES,
  clockSeconds,
  countOf,
  dancers,
  freeMisses,
  goBack,
  helpFor,
  isDone,
  judge,
  leave,
  mixUp,
  noxLooks,
  parseBallPace,
  roomLeft,
  startPlay,
  starsFor,
  touch,
} from './ball-game';
import { ballStages, openTask } from './ball-stages';
import { keyOf, triosIn, type Wing } from './ball-wings';

/** The same numbers every time. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const open = (stage: number, seed = 7) => startPlay(openTask(ballStages[stage - 1]!, seeded(seed)));
const callAll = (play: ReturnType<typeof open>, places: readonly number[]) =>
  places.reduce(touch, play);

describe('calling butterflies to the floor', () => {
  it('takes three, sends one back at a second tap, and has room for no fourth', () => {
    const play = open(7);
    const three = callAll(play, [0, 1, 2]);
    expect(three.picked).toEqual([0, 1, 2]);
    expect(roomLeft(three)).toBe(0);
    expect(touch(three, 3)).toBe(three);
    expect(touch(three, 1).picked).toEqual([0, 2]);
    expect(goBack(three)).toMatchObject({ picked: [], misses: 1 });
  });

  it('counts the two who dance already', () => {
    const play = open(1);
    expect(roomLeft(play)).toBe(1);
    expect(judge(play)).toBeNull();
    expect(dancers(touch(play, 0))).toEqual([...play.task.pair!, play.field[0]]);
  });

  it('says what is odd, one feature at a time', () => {
    const task = { ...open(4).task, features: ['color', 'wings'] as const };
    const field: Wing[] = [
      [0, 0, 0, 0],
      [1, 0, 0, 0],
      [1, 0, 0, 0],
      [2, 0, 0, 0],
    ];
    const play = startPlay({ ...task, field });
    expect(judge(callAll(play, [0, 1, 2]))).toEqual({
      good: false,
      odd: 'color',
      matches: { color: 'odd', wings: 'same' },
    });
    expect(judge(callAll(play, [0, 1, 3]))).toEqual({
      good: true,
      odd: null,
      matches: { color: 'different', wings: 'same' },
    });
  });

  it('empties the garden, trio after trio', () => {
    let play = open(7);
    for (let n = 0; n < 3; n++) {
      expect(isDone(play)).toBe(false);
      play = leave(callAll(play, triosIn(play.field)[0]!), 'me', seeded(n + 1));
    }
    expect(isDone(play)).toBe(true);
    expect(play.field.every((one) => one === null)).toBe(true);
    // Nobody sits on an empty flower.
    expect(touch(play, 0)).toBe(play);
  });

  it('has a trio for every turn against Nox, and counts who found it', () => {
    for (let seed = 1; seed < 40; seed++) {
      const random = seeded(seed);
      let play = startPlay(openTask(ballStages[9]!, random));
      while (!isDone(play)) {
        const [trio] = triosIn(play.field);
        expect(trio, `seed ${seed}`).toBeDefined();
        play = leave(callAll(play, trio!), play.found.length % 2 ? 'nox' : 'me', random);
      }
      expect(countOf(play, 'me') + countOf(play, 'nox')).toBe(play.task.want);
      expect(countOf(play, 'me')).toBeGreaterThan(countOf(play, 'nox'));
    }
  });
});

describe('Nox and the cloud', () => {
  it('Nox calls a real trio, or none', () => {
    const play = open(10);
    expect(noxLooks(play, 0, seeded(3))).toBeNull();
    const trio = noxLooks(play, 1, seeded(3))!;
    expect(judge(callAll(play, trio))!.good).toBe(true);
  });
  it('the cloud changes places, and nobody goes missing', () => {
    const play = touch(open(8), 2);
    const mixed = mixUp(play, seeded(5));
    const names = (field: readonly (Wing | null)[]) => field.map((one) => one && keyOf(one));
    expect(mixed.picked).toEqual([]);
    expect(names(mixed.field)).not.toEqual(names(play.field));
    expect(new Set(names(mixed.field))).toEqual(new Set(names(play.field)));
  });
});

describe('the lantern', () => {
  it('never lights up the answer alone', () => {
    for (const { stage, kind } of ballStages)
      for (let seed = 1; seed < 30; seed++)
        for (const more of [false, true]) {
          const play = open(stage, seed);
          const { places, feature } = helpFor(play, more);
          if (kind === 'third') {
            // Several fit in the one feature, the right one among them.
            expect(places.length, `level ${stage} seed ${seed}`).not.toBe(1);
            const right = play.field.findIndex((_, n) => judge(touch(play, n))!.good);
            if (places.length) {
              expect(feature).not.toBeNull();
              expect(places).toContain(right);
            }
          } else if (kind !== 'whether') {
            expect(places).toHaveLength(more ? 2 : 1);
            expect(triosIn(play.field).some((trio) => places.every((n) => trio.includes(n)))).toBe(
              true,
            );
          }
        }
  });
  it('goes on from who is on the floor', () => {
    const play = open(7);
    const [a] = triosIn(play.field)[2]!;
    expect(helpFor(touch(play, a), false).places).toEqual([a]);
  });
});

describe('stars and paces', () => {
  it('gives a star for playing, two for half of them, three for all', () => {
    expect(starsFor([false, false, false])).toBe(1);
    expect(starsFor([true, false])).toBe(2);
    expect(starsFor([true, true])).toBe(3);
  });
  it('forgives one try only where there is a garden to look through', () => {
    expect(freeMisses({ kind: 'find' })).toBe(1);
    expect(freeMisses({ kind: 'third' })).toBe(0);
    expect(freeMisses({ kind: 'whether' })).toBe(0);
  });
  it('knows its paces, and has none for anything else', () => {
    for (const { id } of BALL_PACES) expect(parseBallPace(id)).toBe(id);
    expect(parseBallPace('hurry')).toBe('off');
    expect(clockSeconds('off', 40)).toBe(0);
    expect(clockSeconds('relaxed', 40)).toBeGreaterThan(clockSeconds('normal', 40));
    expect(clockSeconds('fast', 40)).toBeLessThan(40);
  });
});
