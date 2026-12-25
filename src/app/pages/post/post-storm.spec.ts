import { describe, expect, it } from 'vite-plus/test';
import { PostStorm, PUDDLES } from './post-storm';
import { TILE } from './post-scenery';

describe('the rain in the village', () => {
  it('leaves puddles on the ways only: on a field one would look like a pond', () => {
    for (const [x, z] of PUDDLES)
      for (const at of [x, z]) expect(Math.abs(at % TILE), `${x} ${z}`).toBe(TILE / 2);
  });

  it('wets the ways while it rains, and shows the rainbow once the letter is there', () => {
    const storm = new PostStorm();
    const go = (seconds: number, rain: boolean, sunny = false) => {
      for (let t = 0; t < seconds; t += 1 / 30)
        storm.update(1 / 30, t, false, { restless: 0, rain, sunny });
    };
    const seen = () => storm.root.children.filter((part) => part.visible).length;
    go(1, false);
    const dry = seen();
    go(4, true);
    expect(storm.wet).toBeGreaterThan(0.95);
    expect(seen()).toBeGreaterThan(dry);
    go(6, false, true);
    expect(storm.wet).toBeLessThan(0.05);
    storm.dispose();
  });

  it('is there at once with calm motion, without lightning', () => {
    const storm = new PostStorm();
    for (let t = 0; t < 12; t += 0.1) {
      storm.update(0.1, t, true, { restless: 0, rain: true, sunny: false });
      expect(storm.wet).toBe(1);
      expect(storm.lightning).toBe(false);
    }
    storm.dispose();
  });
});
