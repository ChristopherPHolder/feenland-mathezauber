import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { fewest } from './wild-day';
import { frameOf, growthOf, mealSeconds } from './wild-frame';
import { isLiving, startDay, startPlay, type WildPlay } from './wild-game';
import { onScreen, wildLayout } from './wild-layout';
import { openRound, wildStages } from './wild-stages';

const SIZES = [
  [744, 404],
  [600, 470],
  [366, 300],
  [474, 260],
  [300, 150],
] as const;
/** Every place of every level, full of life. */
const plays = wildStages.flatMap((stage) =>
  openRound(stage, seeded(stage.stage)).map((task): WildPlay => {
    const play = startPlay(task);
    if (!isLiving(task)) return play;
    return { ...play, counts: fewest(task.kinds, task.fixed, task.appetite) };
  }),
);

describe('the land', () => {
  it('has everybody on the screen, on every device', () => {
    for (const [n, play] of plays.entries())
      for (const [width, height] of SIZES) {
        const frame = frameOf(play, { number: 1, before: true });
        const layout = wildLayout(width, height, { tiers: frame.tiers, timed: false });
        for (const { key, at, size } of frame.creatures) {
          const name = `${n} ${key} ${width}`;
          const [x, foot] = onScreen(layout, at);
          const [, head] = onScreen(layout, [at[0], at[1] + size, at[2]]);
          expect(x, name).toBeGreaterThan(0);
          expect(x, name).toBeLessThan(width);
          expect(head, name).toBeGreaterThan(0);
          expect(foot, name).toBeLessThan(height);
        }
      }
  });

  it('shows a few bigger than many, and nobody smaller than ever', () => {
    const kinds = ['clover', 'hare', 'fox'] as const;
    const few = growthOf(kinds, { clover: 0, hare: 0, fox: 1 });
    const some = growthOf(kinds, { clover: 5, hare: 2, fox: 1 });
    const many = growthOf(kinds, { clover: 12, hare: 4, fox: 1 });
    expect(few).toBeGreaterThan(1.2);
    expect(few).toBeGreaterThanOrEqual(some);
    expect(some).toBeGreaterThan(many);
    expect(many).toBe(1);
  });

  it('never has two at the same spot, and a key of its own for everybody', () => {
    for (const play of plays) {
      const { creatures } = frameOf(play, { number: 1, before: true });
      expect(new Set(creatures.map(({ key }) => key)).size).toBe(creatures.length);
      expect(new Set(creatures.map(({ at }) => at.join())).size).toBe(creatures.length);
    }
  });

  it('puts whoever eats behind and above its food', () => {
    for (const play of plays.filter(({ task }) => isLiving(task))) {
      const { day } = startDay(play);
      for (const meal of day.meals.keys())
        for (const { does, at, to } of frameOf(play, { number: 1, day, meal }).creatures)
          if (does === 'eats')
            for (const food of to) {
              expect(at[1]).toBeGreaterThan(food[1]);
              expect(at[2]).toBeLessThan(food[2]);
            }
    }
  });

  it('needs only a few seconds for a day', () => {
    for (const play of plays.filter(({ task }) => isLiving(task))) {
      const { day } = startDay(play);
      const all = [...day.meals.keys()].reduce((sum, meal) => sum + mealSeconds(day, meal), 0);
      expect(all).toBeLessThan(12);
    }
  });
});
