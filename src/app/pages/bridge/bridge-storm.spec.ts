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
import { BENCH_TOP, DECK, LOG } from './bridge-layout';
import { Kit } from './bridge-models';
import { BridgeStorm, gustiness, type Weather } from './bridge-storm';
import { damLevel, FLOOD, riverLevel } from './bridge-world-plan';

describe('the storm over the river', () => {
  it('climbs the posts as steadily as the time runs, never up to the deck', () => {
    const at = (timer: number | null, raining = false) => riverLevel({ timer, raining });
    expect(at(null)).toBe(0);
    expect(at(1)).toBe(0);
    expect(at(0.5)).toBeCloseTo(at(0) / 2);
    expect(at(0)).toBe(FLOOD.full);
    expect(at(0, true)).toBeGreaterThan(at(0));
    expect(at(0, true)).toBeLessThan(DECK.top - 2 * DECK.radius - 0.2);
  });

  it('only runs over the dam when it rains, and never over the log', () => {
    expect(damLevel(0)).toBe(0);
    expect(damLevel(FLOOD.full)).toBeLessThan(BENCH_TOP - 0.05);
    expect(damLevel(FLOOD.rain)).toBeGreaterThan(BENCH_TOP);
    expect(damLevel(FLOOD.rain)).toBeLessThan(LOG.y - LOG.radius);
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
    let river = 0;
    const head = new Group();
    const storm = new BridgeStorm(
      new Kit(),
      scene,
      sun,
      new AmbientLight('#ffffff', 0.7),
      { rise: (level: number) => (river = level) },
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
    expect(river).toBeGreaterThan(0.9);
    expect(hat.visible).toBe(true);
    go(6, { timer: null, raining: false });
    expect(sun.intensity).toBeCloseTo(2.5, 1);
    expect(river).toBeCloseTo(0, 1);
    expect(hat.visible).toBe(false);
    storm.dispose();
  });
});
