import { describe, expect, it } from 'vite-plus/test';
import { Spill } from './lock-spill';

const flat = () => 0;
/** A repeatable random source for tests. */
const steps = (values: number[]) => {
  let index = 0;
  return () => values[index++ % values.length]!;
};

describe('treasure spill', () => {
  it('throws pieces up and out, then lets them come to rest lying flat', () => {
    const spill = new Spill(8, flat, 0.02);
    spill.throw(6, 0, 1, 0, steps([0.2, 0.5, 0.8, 0.4]));
    expect(spill.step(0.05)).toBe(true);
    expect(spill.position[1]).toBeGreaterThan(1);
    for (let frame = 0; frame < 400; frame++) spill.step(1 / 60);
    expect(spill.step(1 / 60)).toBe(false);
    for (let i = 0; i < 6; i++) {
      expect(spill.state[i]).toBe(2);
      expect(spill.position[i * 3 + 1]).toBeCloseTo(0.02);
      // Away from the chest it came out of.
      expect(Math.hypot(spill.position[i * 3]!, spill.position[i * 3 + 2]!)).toBeGreaterThan(0.6);
      const tumble = spill.turn[i * 3]! / Math.PI;
      expect(Math.abs(tumble - Math.round(tumble))).toBeLessThan(0.01);
    }
  });

  it('lands on whatever is under it', () => {
    const spill = new Spill(4, (r) => (r < 0.5 ? 0.5 : 0.1), 0.02);
    spill.throw(4, 0, 1, 0, steps([0.5]));
    for (let frame = 0; frame < 400; frame++) spill.step(1 / 60);
    expect(spill.position[1]).toBeCloseTo(0.12);
  });

  it('lays pieces straight down around the chest under calm motion', () => {
    const spill = new Spill(4, flat, 0.02);
    spill.throw(4, 0, 1, 0, steps([0.3, 0.6]), true);
    expect(spill.state[0]).toBe(2);
    expect(spill.position[1]).toBeCloseTo(0.02);
    expect(spill.step(1 / 60)).toBe(false);
  });

  it('reuses the oldest pieces when full and empties on clear', () => {
    const spill = new Spill(3, flat);
    spill.throw(5, 0, 1, 0, steps([0.5]));
    expect([...spill.state]).toEqual([1, 1, 1]);
    spill.clear();
    expect([...spill.state]).toEqual([0, 0, 0]);
  });
});
