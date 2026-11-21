import { describe, expect, it } from 'vite-plus/test';
import { POUR, pourPose } from './potion-pour';
import { meniscus, rippleHeight, Slosh } from './potion-slosh';

describe('potion slosh', () => {
  it('rises only near the pot wall', () => {
    expect(meniscus(0, 1.2)).toBe(0);
    expect(meniscus(0.9, 1.2)).toBe(0);
    expect(meniscus(1.2, 1.2)).toBeCloseTo(0.05);
    expect(meniscus(1.1, 1.2)).toBeLessThan(meniscus(1.2, 1.2));
  });

  it('spreads a ripple outwards and lets it die down', () => {
    expect(rippleHeight(0.3, -0.1, 0.06)).toBe(0);
    // The front has reached 0.6 after 0.4 s: the ring is there, not far ahead of it.
    expect(Math.abs(rippleHeight(0.6, 0.4, 0.06))).toBeGreaterThan(0.005);
    expect(Math.abs(rippleHeight(1.2, 0.1, 0.06))).toBeLessThan(1e-4);
    expect(Math.abs(rippleHeight(2.4, 1.6, 0.06))).toBeLessThan(
      Math.abs(rippleHeight(0.6, 0.4, 0.06)),
    );
  });

  it('tips against a kick, swings back past level and settles', () => {
    const slosh = new Slosh();
    slosh.simmer = 0;
    slosh.kick(0.3, 0);
    let most = 0;
    let least = 0;
    for (let i = 0; i < 600; i++) {
      slosh.step(1 / 60);
      most = Math.max(most, slosh.tiltX.value);
      least = Math.min(least, slosh.tiltX.value);
    }
    expect(most).toBeGreaterThan(0.02);
    expect(most).toBeLessThanOrEqual(0.09);
    expect(least).toBeLessThan(-0.01);
    expect(Math.abs(slosh.tiltX.value)).toBeLessThan(0.002);
  });

  it('holds a calm potion flat and still once the rings are gone', () => {
    const slosh = new Slosh();
    slosh.simmer = 0;
    expect(slosh.height(0.3, 0.2, 5, 1.2)).toBe(0);
    slosh.drop(0, 0, 5);
    expect(slosh.moving(5.2)).toBe(true);
    expect(slosh.height(0.3, 0, 5.2, 1.2)).not.toBe(0);
    expect(slosh.moving(9)).toBe(false);
    slosh.reset();
    expect(slosh.height(0.3, 0, 5.2, 1.2)).toBe(0);
  });
});

describe('potion pour', () => {
  it('crouches before it flies, tips back before it tips over', () => {
    expect(pourPose(POUR.crouch).crouch).toBeCloseTo(1);
    expect(pourPose(POUR.crouch).travel).toBe(0);
    expect(pourPose(POUR.fly).travel).toBe(1);
    expect(pourPose((POUR.tipStart + POUR.fly) / 2).tip).toBeLessThan(0);
    expect(pourPose(POUR.tipped).tip).toBeCloseTo(1);
  });

  it('lands the stream at the landing beat, drains it and fades the bottle', () => {
    expect(pourPose(POUR.streamStart).head).toBe(0);
    expect(pourPose(POUR.land).head).toBe(1);
    expect(pourPose(POUR.land).poured).toBe(0);
    expect(pourPose(POUR.flowEnd).poured).toBe(1);
    expect(pourPose(POUR.flowEnd).tail).toBe(0);
    expect(pourPose(POUR.tailEnd).tail).toBe(1);
    expect(pourPose(POUR.done).scale).toBe(0);
    expect(pourPose(0).scale).toBe(1);
  });
});
