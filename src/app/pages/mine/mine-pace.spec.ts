import { describe, expect, it } from 'vite-plus/test';
import { seeded, type Random } from '../../core/random';
import {
  CHILD,
  createRound,
  type MineLevel,
  type MinePace,
  mineLevel,
  mineLevels,
  oilSeconds,
  type Order,
  orderMoves,
} from './mine-math';

/** A log-normal factor around 1: most draws near 1, a few much slower or faster. */
function spread(random: Random, sigma: number) {
  const u = Math.max(1e-9, random());
  const v = random();
  return Math.exp(sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v));
}

/**
 * The child model: each simulated eight-year-old has their own speed (some children are twice
 * as quick as others) and every single move varies on top of that. A child plays the order
 * right; the time is every move's typical seconds (`CHILD`) times both factors.
 */
function childSeconds(order: Order, level: MineLevel, speed: number, random: Random) {
  const moves = orderMoves(order, level.places, level.answer);
  let seconds = 0;
  for (const move of Object.keys(moves) as (keyof typeof moves)[])
    for (let n = 0; n < moves[move]; n++) seconds += CHILD[move] * speed * spread(random, 0.3);
  return seconds;
}

/** Plays every level's orders for many children; the share in time and the median seconds spare. */
function simulate(pace: MinePace, levels: readonly MineLevel[], children = 400) {
  const random = seeded(2026);
  const spares: number[] = [];
  let inTime = 0;
  let orders = 0;
  for (let child = 0; child < children; child++) {
    const speed = spread(random, 0.25);
    for (const level of levels) {
      for (const order of createRound(level, seeded(child + level.stage * 1000))) {
        const spare = oilSeconds(pace, order, level) - childSeconds(order, level, speed, random);
        spares.push(spare);
        if (spare >= 0) inTime++;
        orders++;
      }
    }
  }
  spares.sort((x, y) => x - y);
  return { inTime: inTime / orders, medianSpare: spares[Math.floor(spares.length / 2)] };
}

describe('lantern paces, tuned with the child model', () => {
  it('lets about four children in five finish each level on Normal, with a few seconds spare', () => {
    for (const level of mineLevels) {
      const { inTime, medianSpare } = simulate('normal', [level], 150);
      expect(inTime, level.skill).toBeGreaterThan(0.72);
      expect(inTime, level.skill).toBeLessThan(0.97);
      expect(medianSpare, level.skill).toBeGreaterThan(2);
    }
  });

  it('leaves a typical child a few seconds on a two-fuse sum on Normal', () => {
    const level = mineLevel('mine-7')!;
    const order = { kind: 'add', a: 456, b: 278 } as const;
    const typical = Object.entries(orderMoves(order, 3, 'pad')).reduce(
      (sum, [move, count]) => sum + count * CHILD[move as keyof typeof CHILD],
      0,
    );
    const spare = oilSeconds('normal', order, level) - typical;
    expect(spare).toBeGreaterThanOrEqual(3);
    expect(spare).toBeLessThanOrEqual(12);
  });

  it('lets nearly everyone finish on Relaxed and makes Fast a real race', () => {
    const relaxed = simulate('relaxed', mineLevels, 100);
    const fast = simulate('fast', mineLevels, 100);
    expect(relaxed.inTime).toBeGreaterThan(0.95);
    expect(fast.inTime).toBeGreaterThan(0.3);
    expect(fast.inTime).toBeLessThan(0.7);
  });
});
