import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { type DemoKind, filmAnswer, filmFor, filmPlaces, MineDemo } from './mine-demo';
import { mineLevels, ORDERS, pilesOf } from './mine-math';

const film = (stage: number, index = 0) => {
  const level = mineLevels.find((one) => one.stage === stage)!;
  return filmFor(
    level.make(seeded(stage * 10 + index), index),
    level.places,
    level.answer === 'paper',
  );
};

describe('the film of an order', () => {
  it('has as many piles as the cart, or three where a giant crystal can come', () => {
    for (const level of mineLevels)
      for (let index = 0; index <= ORDERS; index++) {
        const order = level.make(seeded(level.stage * 100 + index), index);
        if (order.kind === 'round') continue;
        expect(filmPlaces(filmFor(order, level.places)), `mine-${level.stage}`).toBe(
          Math.min(level.places, 3),
        );
      }
  });

  it('shows the work of the level', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((stage) => film(stage))).toEqual([
      'pair',
      'build',
      'gap',
      'step',
      'add',
      'add',
      'bigAdd',
      'sub',
      'sub',
      'bigSub',
      'round',
    ]);
    expect([0, 1].map((index) => film(13, index))).toEqual(['bigAdd', 'bigSub']);
    expect([14, 15, 16].map((stage) => film(stage))).toEqual(['paperAdd', 'paperSub', 'line']);
    expect([17, 18, 19, 20].map((stage) => film(stage))).toEqual([
      'tidy',
      'missing',
      'riddle',
      'check',
    ]);
  });

  it('ends with the right number in the cart, for both sets of numbers', () => {
    const answers: Record<DemoKind, readonly [number, number]> = {
      pair: [35, 24],
      build: [132, 213],
      gap: [204, 305],
      step: [253, 425],
      add: [33, 23],
      bigAdd: [225, 216],
      sub: [27, 35],
      bigSub: [183, 275],
      round: [47, 63],
      paperAdd: [383, 385],
      paperSub: [324, 216],
      line: [340, 540],
      tidy: [134, 253],
      missing: [14, 16],
      riddle: [123, 214],
      check: [383, 385],
    };
    for (const kind of Object.keys(answers) as DemoKind[])
      expect([filmAnswer(kind, false), filmAnswer(kind, true)], kind).toEqual(answers[kind]);
    expect(pilesOf(204)[1]).toBe(0);
  });

  it('steps aside when the order on the table has its numbers', () => {
    expect(MineDemo.clashes('pair', 35, 0)).toBe(true);
    expect(MineDemo.clashes('step', 243, 10)).toBe(true);
    expect(MineDemo.clashes('step', 243, -10)).toBe(false);
    expect(MineDemo.clashes('bigSub', 235, 52)).toBe(true);
    expect(MineDemo.clashes('bigSub', 235, 51)).toBe(false);
    expect(MineDemo.clashes('line', 430, -1)).toBe(true);
    expect(MineDemo.clashes('line', 523, 1)).toBe(false);
  });
});
