import { describe, expect, it } from 'vite-plus/test';
import {
  cheerLeap,
  chestJiggle,
  chestOpening,
  flicker,
  HOP_CROUCH,
  HOP_TIME,
  hopPose,
  landing,
  OUCH_HOLD,
  RATTLE_TIME,
  tilePress,
  turnTo,
} from './lock-motion';

describe('lock motion', () => {
  it('crouches before a hop, stretches in the air and lands on the next tile', () => {
    const crouch = hopPose(HOP_CROUCH * 0.9, 0.25);
    expect(crouch.along).toBe(0);
    expect(crouch.stretch).toBeLessThan(0.8);
    expect(crouch.flying).toBe(false);
    const middle = hopPose(HOP_CROUCH + 0.18, 0.25);
    expect(middle.flying).toBe(true);
    expect(middle.stretch).toBeGreaterThan(1);
    expect(middle.lift).toBeGreaterThan(0.5);
    const landed = hopPose(HOP_TIME + 0.01, 0.25);
    expect(landed.along).toBe(1);
    expect(landed.lift).toBe(0);
  });

  it('flies higher for longer hops', () => {
    const peak = HOP_CROUCH + 0.18;
    expect(hopPose(peak, 0.5).lift).toBeGreaterThan(hopPose(peak, 0.05).lift);
  });

  it('lands before the game bounces Pip off a thorn, then holds the ouch', () => {
    // The game sends Pip back 480 ms after the hop onto a thorn.
    expect(HOP_TIME).toBeLessThan(0.48);
    expect(HOP_TIME + OUCH_HOLD).toBeGreaterThan(0.48);
  });

  it('squashes on landing and settles back to rest', () => {
    expect(landing(0)).toBeLessThan(0.8);
    expect(landing(0.36 * 0.4)).toBeGreaterThan(1);
    expect(landing(1)).toBe(1);
    expect(landing(-0.1)).toBe(1);
  });

  it('clunks a tile down and springs it back', () => {
    expect(tilePress(0.02)).toBeGreaterThan(0.05);
    expect(Math.min(...[0.2, 0.25, 0.3].map(tilePress))).toBeLessThan(0);
    expect(tilePress(0.5)).toBe(0);
  });

  it('rattles the chest harder before the lid pops, then jumps and settles', () => {
    const early = chestOpening(RATTLE_TIME * 0.2, false);
    const late = chestOpening(RATTLE_TIME * 0.9, false);
    expect(early.popped).toBe(false);
    expect(late.popped).toBe(false);
    expect(late.stretch).toBeLessThan(early.stretch);
    const pop = chestOpening(RATTLE_TIME + 0.2, false);
    expect(pop.popped).toBe(true);
    expect(pop.lift).toBeGreaterThan(0.2);
    expect(pop.stretch).toBeGreaterThan(1);
    const rest = chestOpening(RATTLE_TIME + 2, false);
    expect(rest.lift).toBe(0);
    expect(rest.stretch).toBe(1);
  });

  it('opens without rattling or jumping under calm motion', () => {
    for (const age of [0.05, 0.3, 0.6, 1]) {
      const pose = chestOpening(age, true);
      expect(pose.rock).toBe(0);
      expect(pose.lift).toBe(0);
      expect(pose.stretch).toBe(1);
    }
    expect(chestOpening(RATTLE_TIME, true).popped).toBe(true);
  });

  it('jiggles a locked chest the same way whatever the numbers, then stops', () => {
    expect(Math.abs(chestJiggle(0.07))).toBeGreaterThan(0.02);
    expect(chestJiggle(0.7)).toBe(0);
    expect(chestJiggle(-0.1)).toBe(0);
  });

  it('cheers with a crouch before the leap', () => {
    expect(cheerLeap(0.05)).toBeLessThan(0);
    expect(cheerLeap(0.5)).toBeGreaterThan(0.8);
    expect(cheerLeap(1)).toBe(0);
  });

  it('keeps torch flicker near full brightness', () => {
    for (let t = 0; t < 10; t += 0.37) {
      const f = flicker(t, 1.3);
      expect(f).toBeGreaterThan(0.8);
      expect(f).toBeLessThan(1.2);
    }
    expect(flicker(2, 0)).not.toBeCloseTo(flicker(2, 3.7));
  });

  it('turns the short way round', () => {
    expect(turnTo(0, Math.PI * 1.5)).toBeCloseTo(-Math.PI / 2);
    expect(turnTo(3, -3)).toBeCloseTo(2 * Math.PI - 6);
  });
});
