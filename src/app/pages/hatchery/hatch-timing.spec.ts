import { describe, expect, it } from 'vite-plus/test';
import {
  crackJolt,
  crackSpread,
  crouch,
  evolveScale,
  evolveTurn,
  flash,
  flicker,
  HATCH_BLINK,
  HATCH_CROUCH,
  HATCH_DONE,
  HATCH_HELLO,
  HATCH_LAND,
  HATCH_LOOK_DOWN,
  HATCH_STRETCH,
  hatchStart,
  leap,
  leapStretch,
  popScale,
  readyWobble,
  SHELL_SINK,
  warmTwitch,
} from './hatch-timing';

const sample = (f: (t: number) => number, from: number, to: number, step = 0.01) => {
  const values: number[] = [];
  for (let t = from; t <= to; t += step) values.push(f(t));
  return values;
};

describe('hatch timing', () => {
  it('plays its beats in order: crouch, burst, land, look, stretch, blink, hello, sink', () => {
    const beats = [
      HATCH_LAND,
      HATCH_LOOK_DOWN,
      HATCH_STRETCH,
      HATCH_BLINK,
      HATCH_HELLO,
      SHELL_SINK,
      HATCH_DONE,
    ];
    expect([...beats].sort((a, b) => a - b)).toEqual(beats);
    expect(hatchStart(false)).toBe(HATCH_CROUCH);
    expect(hatchStart(true)).toBe(0);
  });

  it('crouches the egg before it bursts', () => {
    expect(crouch(0)).toBe(1);
    expect(crouch(HATCH_CROUCH)).toBeLessThan(0.85);
  });

  it('leaps the baby up and back down into its shell', () => {
    expect(leap(0)).toBe(0);
    expect(Math.max(...sample(leap, 0, HATCH_LAND))).toBeGreaterThan(0.4);
    expect(leap(HATCH_LAND)).toBe(0);
  });

  it('pops the baby out tiny, overshoots its size and settles at full size', () => {
    expect(popScale(0)).toBeLessThan(0.1);
    expect(Math.max(...sample(popScale, 0, 0.6))).toBeGreaterThan(1.05);
    expect(popScale(0.6)).toBeCloseTo(1, 5);
  });

  it('stretches the baby going up and squashes it on landing', () => {
    expect(leapStretch(0.05)).toBeGreaterThan(1.1);
    expect(leapStretch(HATCH_LAND + 0.01)).toBeLessThan(0.85);
    expect(leapStretch(HATCH_LAND + 1)).toBe(1);
  });

  it('builds the ready wobble to a big rock and rests between', () => {
    const values = sample((t) => readyWobble(t, 0), 0, 3.2);
    expect(Math.max(...values)).toBeGreaterThan(0.9);
    expect(values.filter((v) => v === 0).length).toBeGreaterThan(values.length / 4);
    // Each crack makes it keener: the big rocks come round more often.
    const rocks = (cracks: number) =>
      sample((t) => readyWobble(t, cracks), 0, 13.2).filter(
        (v, i, list) => v > 0.9 && (list[i - 1] ?? 0) <= 0.9,
      ).length;
    expect(rocks(2)).toBeGreaterThan(rocks(0));
  });

  it('only twitches a warm egg, never a cold one', () => {
    expect(Math.max(...sample((t) => warmTwitch(t, 0.1), 0, 10))).toBe(0);
    expect(Math.max(...sample((t) => warmTwitch(t, 0.8), 0, 10))).toBeGreaterThan(0.5);
  });

  it('jolts on a crack and spreads it, then settles', () => {
    expect(Math.max(...sample(crackJolt, 0, 0.5).map(Math.abs))).toBeGreaterThan(0.1);
    expect(crackJolt(0.6)).toBe(0);
    expect(crackSpread(0)).toBe(0);
    expect(crackSpread(0.4)).toBe(1);
  });

  it('flickers round 1 without going dark', () => {
    const values = sample(flicker, 0, 20, 0.05);
    expect(Math.min(...values)).toBeGreaterThan(0.7);
    expect(Math.max(...values)).toBeLessThan(1.3);
    expect(flash(0)).toBe(1);
    expect(flash(1)).toBe(0);
  });

  it('winds the evolution up the other way before it spins', () => {
    expect(evolveTurn(0.1)).toBeLessThan(0);
    expect(evolveTurn(1.2)).toBeGreaterThan(10);
    expect(evolveScale(0.7)).toBeCloseTo(1, 5);
  });
});
