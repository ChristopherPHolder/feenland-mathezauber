import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { effort, runRace } from './express-clues';
import { EXPRESS_CARDS, TOTAL_STAGES } from './express-levels';
import {
  createJourney,
  expressStage,
  expressStages,
  isSound,
  type Journey,
  MAX_COMEBACKS,
  type Riddle,
  type SeatOrder,
  type SeatRiddle,
  type SquareOrder,
  type SquareRiddle,
  type Tag,
  tagOf,
  takesAway,
  withComeback,
} from './express-riddles';
import { CRATES, fillSquare, fits, SIGNS, squareSteps } from './express-squares';

const SEEDS = 250;
const journeys = new Map<number, readonly Journey[]>();
/** The same 250 journeys of a level for every question asked about it. */
function journeysOf(stage: number): readonly Journey[] {
  if (!journeys.has(stage))
    journeys.set(
      stage,
      Array.from({ length: SEEDS }, (_, seed) =>
        createJourney(expressStages[stage - 1]!, seeded(seed * 31 + stage)),
      ),
    );
  return journeys.get(stage)!;
}
const riddlesOf = (stage: number): readonly Riddle[] =>
  journeysOf(stage).flatMap(({ riddles }) => riddles);
const isSeat = (riddle: Riddle): riddle is SeatRiddle => riddle.mode === 'seat';
const isSquare = (riddle: Riddle): riddle is SquareRiddle => riddle.mode === 'square';
const LEVELS = expressStages.map(({ stage }) => stage);
/** The first thing that is wrong with a riddle, told with the riddle itself. */
const none = (bad: readonly Riddle[]) => expect(JSON.stringify(bad[0] ?? null)).toBe('null');

/**
 * How hard each level is, in looks at a clue (one that only rules something out counts twice):
 * the easiest and the hardest riddle it may ask, the last stop included.
 */
const EFFORT: Readonly<Record<number, readonly [least: number, most: number]>> = {
  1: [2, 4],
  2: [2, 6],
  3: [2, 7],
  4: [2, 8],
  5: [5, 10],
  6: [3, 8],
  7: [2, 7],
  8: [1, 7],
  12: [2, 9],
  13: [2, 9],
};

describe('the levels', () => {
  it('has a card for each, from three carriages to the great journey', () => {
    expect(expressStages).toHaveLength(TOTAL_STAGES);
    expect(EXPRESS_CARDS).toHaveLength(13);
    expect(expressStage('express-13')?.stage).toBe(13);
    for (const id of ['express-14', 'express-0', 'express', null])
      expect(expressStage(id)).toBeUndefined();
  });

  it.each(LEVELS)('level %i is fully described by its film', (level) => {
    const { demo } = EXPRESS_CARDS[level - 1]!;
    const kinds = expressStages[level - 1]!.orders.map(({ kind }) => kind);
    if (level < TOTAL_STAGES) expect(new Set(kinds)).toEqual(new Set([demo]));
    else expect(new Set(kinds).size).toBeGreaterThan(4);
  });
});

describe('the riddles', () => {
  it.each(LEVELS)(
    'level %i: exactly one solution, and every clue is needed',
    (level) => {
      none(riddlesOf(level).filter((riddle) => isSeat(riddle) && !isSound(riddle)));
    },
    // The first question about a level makes its 250 journeys, which takes a busy machine a while.
    30_000,
  );

  it.each(Object.keys(EFFORT).map(Number))(
    'level %i: takes as many steps as it is meant to, never a guess',
    (level) => {
      const [least, most] = EFFORT[level]!;
      const seats = riddlesOf(level).filter(isSeat);
      none(seats.filter(({ deduction }) => !deduction.solved));
      const hard = seats.map(({ deduction }) => effort(deduction));
      expect(Math.min(...hard)).toBeGreaterThanOrEqual(least);
      expect(Math.max(...hard)).toBeLessThanOrEqual(most);
      // Each stop keeps to what its own order says.
      const { orders } = expressStages[level - 1]!;
      none(
        seats.filter(({ slot, deduction, clues, theme }) => {
          if (theme === 'you') return false;
          const order = orders[slot] as SeatOrder;
          const looks = effort(deduction);
          return (
            looks < order.effort[0] ||
            looks > order.effort[1] ||
            clues.length < order.clues[0] ||
            clues.length > order.clues[1]
          );
        }),
      );
    },
  );

  it('gets harder on the way: the last stop takes more looks than the first', () => {
    for (const level of [1, 2, 3, 4, 5, 6, 7]) {
      const at = (which: number) =>
        journeysOf(level).reduce(
          (sum, { riddles }) => sum + effort((riddles.at(which) as SeatRiddle).deduction),
          0,
        );
      expect(at(-1), `level ${level}`).toBeGreaterThan(at(0));
    }
  });

  it.each(LEVELS)('level %i: says only what it has taught', (level) => {
    const { orders } = expressStages[level - 1]!;
    none(
      riddlesOf(level).filter(
        (riddle) =>
          isSeat(riddle) &&
          riddle.theme !== 'you' &&
          !riddle.clues.every((clue) =>
            (orders[riddle.slot] as SeatOrder).menu.includes(tagOf(clue)),
          ),
      ),
    );
  });

  it('teaches each new word in its level', () => {
    const uses = (level: number, tags: readonly Tag[]) =>
      riddlesOf(level).filter(
        (riddle) => isSeat(riddle) && riddle.clues.some((clue) => tags.includes(tagOf(clue))),
      ).length / riddlesOf(level).length;
    expect(uses(1, ['at'])).toBe(1);
    expect(uses(2, ['close'])).toBe(1);
    expect(uses(3, ['between', 'beside'])).toBe(1);
    expect(uses(4, ['notAt', 'notBeside'])).toBe(1);
    expect(uses(6, ['with'])).toBe(1);
    expect(uses(7, ['by'])).toBe(1);
  });

  it('mixes the clues of the long train: the first one read is no good to begin with', () => {
    none(riddlesOf(5).filter((riddle) => isSeat(riddle) && riddle.deduction.steps[0]!.clue === 0));
  });

  it.each(LEVELS)('level %i: never asks the same riddle twice in a journey', (level) => {
    for (const { riddles } of journeysOf(level))
      expect(new Set(riddles.map(({ key }) => key)).size).toBe(riddles.length);
  });

  it('never lets the platform give the answer away', () => {
    none(
      LEVELS.flatMap(riddlesOf).filter(
        (riddle) =>
          isSeat(riddle) &&
          riddle.theme !== 'you' &&
          riddle.setting.groups.some((group) => {
            const waiting = riddle.waiting.filter((thing) => group.includes(thing));
            return waiting.every((thing, at) => riddle.solution[thing] === at);
          }),
      ),
    );
  });

  it('turns the train round from level 4 on, so "in front" never means "left"', () => {
    for (const level of LEVELS) {
      const right = journeysOf(level).filter(({ engine }) => engine === 'right').length;
      if (level < 4) expect(right).toBe(0);
      else {
        expect(right).toBeGreaterThan(SEEDS * 0.35);
        expect(right).toBeLessThan(SEEDS * 0.65);
      }
    }
  });

  it('keeps to the heights and weights of page 149', () => {
    const compared = riddlesOf(7).filter(isSeat);
    for (const { theme, setting, clues } of compared) {
      const values = setting.values!;
      expect(new Set(values).size).toBe(values.length);
      if (theme === 'height') {
        // One metre and 15 to 55 centimetres, in fives.
        expect(values.every((value) => value >= 15 && value <= 55 && value % 5 === 0)).toBe(true);
      } else expect(values.every((value) => value >= 21 && value <= 42)).toBe(true);
      for (const clue of clues) {
        if (!('by' in clue) || clue.by === null) continue;
        const { by } = clue;
        expect(by).toBeLessThanOrEqual(15);
        // No step crosses a ten, whichever two numbers that far apart the child tries.
        for (const high of values.filter((value) => values.includes(value - by)))
          expect(
            high <= 20 || high % 10 >= by % 10 || (high % 10 === 0 && by < 10),
            `${high} and ${by} less`,
          ).toBe(true);
      }
    }
    expect(new Set(compared.map(({ theme }) => theme))).toEqual(new Set(['height', 'weight']));
  });

  it('asks the overtaking riddle of page 196, with one right answer each time', () => {
    const asked = riddlesOf(8).filter((riddle) => isSeat(riddle) && riddle.theme === 'you');
    expect(asked.length).toBe(SEEDS * 3);
    const types = new Set<string>();
    for (const riddle of asked as SeatRiddle[]) {
      const [clue] = riddle.clues;
      if (clue?.kind !== 'overtake') throw new Error('No overtaking');
      types.add(clue.ask.type);
      const place = runRace(clue.ask, 5);
      expect(place).toBeGreaterThanOrEqual(1);
      expect(riddle.solution).toEqual({ you: place - 1 });
    }
    expect(types).toEqual(new Set(['pass', 'passMany', 'passed', 'passNextToLast']));
  });
});

describe('the freight train', () => {
  it.each([9, 10, 11, 13])('level %i: every wagon can be loaded', (level) => {
    const { orders } = expressStages[level - 1]!;
    for (const riddle of riddlesOf(level).filter(isSquare)) {
      const { given, numbers, ways, kind, slot } = riddle;
      const all = fillSquare(given);
      expect(all).toHaveLength(ways);
      expect(fits(numbers)).toBe(true);
      expect(given.every((one, at) => one === null || one === numbers[at])).toBe(true);
      // Page 20: crates from 0 to 9, sums to about 13.
      expect(CRATES.every((at) => numbers[at]! >= 0 && numbers[at]! <= 9)).toBe(true);
      expect(SIGNS.every((at) => numbers[at]! <= (orders[slot] as SquareOrder).most)).toBe(true);
      if (kind === 'signs') {
        // Any crates that fit are right, and there are always several ways.
        expect(ways).toBeGreaterThanOrEqual(3);
        expect(all.every(fits)).toBe(true);
      } else {
        expect(ways).toBe(1);
        expect(squareSteps(given)).toHaveLength(4);
      }
    }
  });

  it('adds first, and takes away more and more in the second level', () => {
    const minus = (level: number, slot: number) =>
      journeysOf(level).reduce(
        (sum, { riddles }) => sum + takesAway(squareSteps((riddles[slot] as SquareRiddle).given)),
        0,
      ) / SEEDS;
    for (let slot = 0; slot < 5; slot++) expect(minus(9, slot)).toBe(0);
    expect(minus(10, 0)).toBe(1);
    expect(minus(10, 4)).toBe(3);
  });

  it('asks for the same signs once more with other crates', () => {
    for (const { riddles } of journeysOf(11)) {
      const again = riddles.filter((riddle) => isSquare(riddle) && riddle.like !== null);
      expect(again).toHaveLength(2);
      for (const riddle of again as SquareRiddle[])
        expect(riddle.given).toEqual((riddles[riddle.like!] as SquareRiddle).given);
    }
  });
});

describe('the second chance', () => {
  it.each(LEVELS)('level %i: every slip earns one, whichever stop it was', (level) => {
    const stage = expressStages[level - 1]!;
    for (const [seed, journey] of journeysOf(level).entries()) {
      const random = seeded(seed);
      const { length } = journey.riddles;
      const slipped = seed % (length - 1);
      const once = withComeback(stage, journey, slipped, random);
      expect(once.riddles).toHaveLength(length + 1);
      // One of the same kind, not the same one, right before the last stop.
      const back = once.riddles[length - 1]!;
      expect(once.comebackOf[length - 1]).toBe(slipped);
      expect(back.kind).toBe(journey.riddles[slipped]!.kind);
      expect(journey.riddles.map(({ key }) => key)).not.toContain(back.key);
      if (isSeat(back)) expect(isSound(back)).toBe(true);
      expect(once.riddles.at(-1)).toBe(journey.riddles.at(-1));
      // A second one for another stop, and then no more.
      const twice = withComeback(stage, once, (slipped + 1) % (length - 1), random);
      expect(twice.riddles).toHaveLength(length + MAX_COMEBACKS);
      expect(withComeback(stage, twice, (slipped + 2) % (length - 1), random)).toBe(twice);
    }
  });

  it('gives none for the last stop or for a second chance itself', () => {
    const stage = expressStages[1]!;
    const [journey] = journeysOf(2);
    const last = journey!.riddles.length - 1;
    expect(withComeback(stage, journey!, last)).toBe(journey);
    const once = withComeback(stage, journey!, 0, seeded(1));
    expect(withComeback(stage, once, last)).toBe(once);
    expect(withComeback(stage, once, 0)).toBe(once);
  });
});
