import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { fewest } from './wild-day';
import { frameOf, growthOf, mealSeconds } from './wild-frame';
import { isLiving, startDay, startPlay, tap, type WildPlay } from './wild-game';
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

describe('the winter, the gap and the bees', () => {
  const find = (stage: number, n: number) => {
    const at = wildStages.find((one) => one.stage === stage)!;
    return startPlay(openRound(at, seeded(4))[n]!);
  };
  it('has autumn, and snow once everybody is where they spend the winter', () => {
    let play = find(19, 0);
    if (play.task.kind !== 'winter') throw new Error('a winter');
    expect(frameOf(play, { number: 1 })).toMatchObject({ season: 'autumn', tiers: 2 });
    const [bird] = play.task.flies;
    const [sleeper] = play.task.sleeps;
    play = tap(play, bird!).play;
    expect(frameOf(play, { number: 1 }).creatures.find(({ kind }) => kind === bird)!.does).toBe('leaves'); // prettier-ignore
    play = tap(play, sleeper!).play;
    const snow = frameOf(play, { number: 1, rain: true });
    expect(snow).toMatchObject({ season: 'winter', rain: false });
    expect(snow.creatures.some(({ kind }) => kind === bird)).toBe(false);
    expect(snow.creatures.find(({ kind }) => kind === sleeper)!.does).toBe('sleeps');
    expect(snow.bubbles.map(({ food }) => food)).toEqual(['z']);
    // Spring: they are all there again.
    const spring = frameOf(play, { number: 1, before: true });
    expect(spring.season).toBe('autumn');
    expect(spring.creatures).toHaveLength(play.task.kinds.length);
  });
  it('keeps the gap free, with a question mark in it', () => {
    const play = find(15, 2);
    if (play.task.kind !== 'gap') throw new Error('a gap');
    const { gap } = play.task;
    const { creatures, bubbles } = frameOf(play, { number: 1 });
    expect(creatures.some(({ kind }) => kind === gap)).toBe(false);
    expect(bubbles.map(({ food }) => food)).toEqual(['?']);
    const done = frameOf(tap(play, gap).play, { number: 1 });
    expect(done.creatures.some(({ kind }) => kind === gap)).toBe(true);
    expect(done.bubbles).toEqual([]);
  });
  it('lets the guest come along after a moment', () => {
    const play = find(17, 0);
    const [before, after] = [true, false].map((one) => frameOf(play, { number: 1, before: one }));
    expect(after!.creatures).toHaveLength(before!.creatures.length + 1);
  });
  it('leaves the flowers standing that a bee has visited, and marks the lonely ones', () => {
    const play = find(18, 1);
    if (!isLiving(play.task)) throw new Error('a place');
    const [flower] = play.task.kinds;
    const counts = { ...fewest(play.task.kinds, play.task.fixed), bee: 1 };
    const { day } = startDay({ ...play, counts });
    const first = frameOf({ ...play, counts }, { number: 1, day, meal: 0 });
    const flowers = first.creatures.filter(({ kind }) => kind === flower);
    expect(flowers.map(({ does }) => does)).toEqual(['visited', 'visited', 'visited', 'hungry']);
    expect(first.bubbles.map(({ food }) => food)).toEqual(['bee']);
    expect(first.creatures.find(({ kind }) => kind === 'bee')!.to).toHaveLength(3);
  });
});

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
