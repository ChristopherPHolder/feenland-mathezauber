import {
  AmbientLight,
  Color,
  DirectionalLight,
  Group,
  Mesh,
  MeshStandardMaterial,
  Scene,
} from 'three';
import { describe, expect, it } from 'vite-plus/test';
import { ParticleSystem } from '../../shared/three/particles';
import { BENCH_TOP } from './bridge-layout';
import { Kit } from './bridge-models';
import { BridgeStorm, FLOOD, gustiness, riverLevel, type Weather } from './bridge-storm';

describe('the storm over the river', () => {
  it('rises with the clouds, more in the gusts, most in the rain, never over the bench', () => {
    const levels = [
      riverLevel({ timer: null, raining: false }),
      riverLevel({ timer: 0.6, raining: false }),
      riverLevel({ timer: 0.05, raining: false }),
      riverLevel({ timer: 0, raining: true }),
    ];
    expect(levels[0]).toBe(0);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
    expect(FLOOD.clouds + FLOOD.gusts + FLOOD.rain).toBeLessThan(BENCH_TOP - 0.05);
  });

  it('is gusty only in the last quarter', () => {
    expect(gustiness({ timer: 0.3, raining: false })).toBe(0);
    expect(gustiness({ timer: 0.1, raining: false })).toBeGreaterThan(0.5);
    expect(gustiness({ timer: 0, raining: true })).toBe(0);
    expect(gustiness({ timer: null, raining: false })).toBe(0);
  });

  it.each([false, true])('darkens the river and gives the sun back (calm: %s)', (calm) => {
    const scene = new Scene();
    const sun = new DirectionalLight('#fff1d6', 2.5);
    const float = new Group();
    const head = new Group();
    const storm = new BridgeStorm(
      new Kit(),
      scene,
      sun,
      new AmbientLight('#ffffff', 0.7),
      [float],
      new MeshStandardMaterial({ color: new Color('#7fd0ea') }),
      [new Mesh()],
      head,
      new ParticleSystem({ capacity: 40 }),
    );
    let t = 0;
    const go = (seconds: number, weather: Pick<Weather, 'timer' | 'raining'>) => {
      for (const end = t + seconds; t < end; t += 1 / 30)
        storm.update(1 / 30, t, calm, { ...weather, edge: 8, top: 5 });
    };
    const hat = head.children[0]!;
    go(0.1, { timer: null, raining: false });
    expect([sun.intensity, hat.visible]).toEqual([2.5, false]);
    go(4, { timer: 0, raining: true });
    expect(sun.intensity).toBeLessThan(1.4);
    expect(float.position.y).toBeGreaterThan(0.12);
    expect(hat.visible).toBe(true);
    go(6, { timer: null, raining: false });
    expect(sun.intensity).toBeCloseTo(2.5, 1);
    expect(float.position.y).toBeCloseTo(0, 1);
    expect(hat.visible).toBe(false);
    storm.dispose();
  });
});
