import { describe, expect, it } from 'vite-plus/test';
import {
  beatCount,
  beatPhase,
  bounceSquash,
  capWobble,
  hitSquash,
  missSquash,
  nod,
  skinRipple,
  stickLift,
} from './drum-groove';

describe('drum groove timing', () => {
  it('reads the beat phase and count from the game clock', () => {
    expect(beatPhase(10, 10, 0.8)).toBeCloseTo(0);
    expect(beatPhase(10.4, 10, 0.8)).toBeCloseTo(0.5);
    expect(beatPhase(9.6, 10, 0.8)).toBeCloseTo(0.5);
    expect(beatCount(10.4, 10, 0.8)).toBe(0);
    expect(beatCount(11.6, 10, 0.8)).toBe(2);
    expect(beatCount(9.9, 10, 0.8)).toBe(-1);
    expect(beatPhase(5, 0, 0)).toBe(0);
  });

  it('squashes a mushroom right after the beat, rebounds and anticipates the next one', () => {
    const squash = Math.min(...[0.04, 0.06, 0.08, 0.1].map(bounceSquash));
    expect(squash).toBeLessThan(-0.6);
    const rebound = Math.max(...[0.2, 0.24, 0.28].map(bounceSquash));
    expect(rebound).toBeGreaterThan(0.2);
    // A lift just before the beat, and no jump across the beat line.
    expect(bounceSquash(0.95)).toBeGreaterThan(0.15);
    expect(Math.abs(bounceSquash(0.9999) - bounceSquash(0))).toBeLessThan(0.02);
  });

  it('lets the cap lag the body and sway the other way on the next beat', () => {
    expect(capWobble(0.02, 1)).toBe(0);
    const peak = Math.max(...[0.12, 0.15, 0.18, 0.21].map((p) => capWobble(p, 1)));
    expect(peak).toBeGreaterThan(0.4);
    expect(capWobble(0.15, -1)).toBeCloseTo(-capWobble(0.15, 1));
    expect(Math.abs(capWobble(0.99, 1))).toBeLessThan(0.05);
  });

  it('nods down on the beat and back up before the next one', () => {
    expect(nod(0)).toBe(0);
    expect(nod(0.1)).toBeCloseTo(1);
    expect(nod(0.7)).toBeCloseTo(0);
    expect(nod(0.99)).toBeCloseTo(0);
  });

  it('raises the drumstick before the beat and brings it down on it', () => {
    expect(stickLift(0.97)).toBeGreaterThan(0.9);
    expect(stickLift(0)).toBe(0);
    expect(stickLift(0.3)).toBe(0);
  });

  it('makes a hit squash harder than a miss, and both settle', () => {
    const hit = Math.min(...[0.03, 0.05, 0.07, 0.09].map(hitSquash));
    const miss = Math.min(...[0.1, 0.15, 0.2].map(missSquash));
    expect(hit).toBeLessThan(miss);
    expect(Math.max(...[0.18, 0.21, 0.24].map(hitSquash))).toBeGreaterThan(0.2);
    expect(hitSquash(1)).toBe(0);
    expect(missSquash(-0.1)).toBe(0);
    expect(Math.abs(missSquash(1))).toBeLessThan(0.05);
  });

  it('runs a ripple out across the drum skin, still at the rim, gone after a moment', () => {
    expect(skinRipple(1, 0.1)).toBeCloseTo(0);
    expect(Math.abs(skinRipple(0.3, 0.05))).toBeGreaterThan(0.1);
    expect(skinRipple(0.5, 0.9)).toBe(0);
    expect(Math.abs(skinRipple(0.3, 0.7))).toBeLessThan(0.04);
  });
});
