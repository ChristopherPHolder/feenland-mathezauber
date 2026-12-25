import { AmbientLight, DirectionalLight, MeshBasicMaterial, Scene } from 'three';
import { describe, expect, it } from 'vite-plus/test';
import { ParticleSystem } from '../../shared/three/particles';
import { Kit } from '../../shared/three/toy-kit';
import { Tilo } from './calendar-folk';
import { BREATH, bubbleAt, CalendarNight } from './calendar-night';

function house(calm = false) {
  const sun = new DirectionalLight('#ffffff', 2);
  const sky = new MeshBasicMaterial();
  const fx = new ParticleSystem({ capacity: 60 });
  const night = new CalendarNight(new Kit(), new Scene(), sun, new AmbientLight(), sky, fx);
  let t = 0;
  const go = (seconds: number, doze: number) => {
    for (const end = t + seconds; t < end; t += 1 / 30)
      night.update(1 / 30, t, calm, { doze, asleep: doze >= 1, wide: 8, ground: 1.5 });
  };
  const [moon, , leaves] = night.root.children;
  return { night, sun, sky, go, moon: moon!, leaves: leaves! };
}

describe('bedtime at the Calendar House', () => {
  it.each([false, true])(
    'is day until he gets tired, and night while he sleeps (calm: %s)',
    (calm) => {
      const { night, sun, sky, go, moon, leaves } = house(calm);
      go(1, 0.2);
      expect([sun.intensity, sky.color.getHexString()]).toEqual([2, 'ffffff']);
      expect([moon.visible, leaves.visible, night.bubble.visible]).toEqual([false, false, false]);
      go(2, 0.95);
      expect(sky.color.getHexString()).not.toBe('ffffff');
      expect(moon.visible).toBe(false);
      go(4, 1);
      expect([moon.visible, leaves.visible, night.bubble.visible]).toEqual([true, true, true]);
      // The board stays readable: the light never drops to half.
      expect(sun.intensity).toBeGreaterThan(1);
      go(5, 0);
      expect([moon.visible, leaves.visible, night.bubble.visible]).toEqual([false, false, false]);
      expect(sun.intensity).toBeCloseTo(2, 1);
    },
  );

  it('blows the bubble up with every breath', () => {
    expect(bubbleAt(BREATH * 0.62)).toBeCloseTo(1);
    expect(bubbleAt(BREATH * 0.999)).toBeLessThan(0.25);
  });

  it('lets Tilo jump higher when he is woken than when he was awake', () => {
    const high = (doze: number) => {
      const tilo = new Tilo(new Kit());
      let most = 0;
      tilo.animate(1 / 30, 0, { doze, happy: false }, 0, 0, false);
      for (let t = 0.03; t < 1; t += 1 / 30)
        most = Math.max(most, tilo.animate(1 / 30, t, { doze: 0, happy: true }, 1, 0, false));
      return most;
    };
    expect(high(1)).toBeGreaterThan(high(0) * 1.5);
  });
});
