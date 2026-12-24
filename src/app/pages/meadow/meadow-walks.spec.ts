import { describe, expect, it } from 'vite-plus/test';
import { step, STRIDES, type Strider } from './meadow-walks';

const kinds = Object.keys(STRIDES) as Strider[];
const walk = (kind: Strider) =>
  Array.from({ length: 401 }, (_, index) => {
    const cycles = index / 200;
    return { ...step(kind, cycles), at: cycles + step(kind, cycles).lunge };
  });

describe('how the creatures walk', () => {
  it('keeps everyone to the even pace: each stride ends where it should', () => {
    for (const kind of kinds)
      for (const cycles of [0, 1, 2, 7]) expect(step(kind, cycles).lunge).toBeCloseTo(0);
  });

  it('never walks backwards and never strays half a stride', () => {
    for (const kind of kinds) {
      const steps = walk(kind);
      for (const [index, { at, lunge }] of steps.entries()) {
        if (index) expect(at).toBeGreaterThanOrEqual(steps[index - 1]!.at - 1e-9);
        expect(Math.abs(lunge)).toBeLessThan(0.5);
      }
    }
  });

  it('moves the hoppers only while they are in the air, so no feet slide', () => {
    for (const kind of ['frog', 'rabbit'] as const) {
      const steps = walk(kind);
      for (let index = 1; index < steps.length; index++)
        if (steps[index]!.lift === 0 && steps[index - 1]!.lift === 0)
          expect(steps[index]!.at).toBeCloseTo(steps[index - 1]!.at);
      expect(Math.max(...steps.map(({ lift }) => lift))).toBeCloseTo(1, 1);
    }
  });

  it('gives the frog one hop a stride and the rabbit two', () => {
    const hops = (kind: Strider) => {
      const steps = walk(kind).slice(0, 201);
      return steps.filter(({ lift }, index) => lift > 0 && !steps[index - 1]?.lift).length;
    };
    expect(hops('frog')).toBe(1);
    expect(hops('rabbit')).toBe(2);
    expect(hops('hedgehog')).toBe(0);
  });

  it('squashes on the landing and stretches in the air', () => {
    const steps = walk('frog');
    expect(Math.min(...steps.map(({ stretch }) => stretch))).toBeLessThan(-0.2);
    for (const { lift, stretch } of steps) if (lift > 0.5) expect(stretch).toBeGreaterThan(0);
  });
});
