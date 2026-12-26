import { MeshStandardMaterial } from 'three';
import { describe, expect, it } from 'vite-plus/test';
import { Hunger } from './picky-hunger';
import { hungerTop } from './picky-looks';

const seconds = (hunger: Hunger, near: number | null, calm = false) => {
  let rumbles = 0;
  let most = 0;
  for (let n = 0; n < 600; n++) {
    hunger.update(near, false, 1 / 60, n / 60, calm);
    if (hunger.begins) rumbles++;
    most = Math.max(most, Math.abs(hunger.rumble));
  }
  return { rumbles, most };
};

describe('the hunger of the monsters', () => {
  it('rises steadily from the edge of the table to above the ears', () => {
    const tops = Array.from({ length: 11 }, (_, n) => hungerTop(n / 10));
    tops.slice(1).forEach((top, n) => expect(top - tops[n]!).toBeCloseTo(0.215));
    expect(tops[0]).toBeLessThan(0.2);
    expect(tops.at(-1)).toBeGreaterThan(2.1);
  });
  it('is not to be seen at all without a clock', () => {
    expect(hungerTop(null)).toBeLessThan(0);
  });
  it('rumbles more and more', () => {
    const early = seconds(new Hunger(new MeshStandardMaterial()), 0.1);
    const late = seconds(new Hunger(new MeshStandardMaterial()), 0.95);
    expect(late.rumbles).toBeGreaterThan(early.rumbles * 2);
    expect(late.most).toBeGreaterThan(early.most * 2);
  });
  it('keeps still under calm motion and without a clock', () => {
    expect(seconds(new Hunger(new MeshStandardMaterial()), 0.95, true)).toEqual({
      rumbles: 0,
      most: 0,
    });
    expect(seconds(new Hunger(new MeshStandardMaterial()), null)).toEqual({ rumbles: 0, most: 0 });
  });
});
