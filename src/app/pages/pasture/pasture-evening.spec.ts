import { DirectionalLight } from 'three';
import { describe, expect, it } from 'vite-plus/test';
import { ParticleSystem } from '../../shared/three/particles';
import { type EveningState, PastureEvening } from './pasture-evening';
import { layoutFor } from './pasture-layout';
import { Kit } from './pasture-models';

function hill() {
  const evening = new PastureEvening(new Kit(), new ParticleSystem({ capacity: 40 }));
  evening.layout(layoutFor(986, 425, { cols: 5, rows: 4 }, true));
  const sun = new DirectionalLight();
  let t = 0;
  const go = (seconds: number, state: Partial<EveningState>, calm = false) => {
    for (const end = t + seconds; t < end; t += 1 / 30)
      evening.update(1 / 30, t, calm, { sun: 1, night: 0, timed: true, ...state }, sun);
  };
  /** Sheep lying down, and how high the light stands. */
  const seen = () => ({
    perch: evening.root.children.at(-1)!.children.map(({ visible }) => visible),
    light: sun.position.y,
  });
  return { evening, go, seen };
}

describe('the evening on the hill', () => {
  it('lets the shadows grow long, and the owl come once it is dark', () => {
    const { go, seen } = hill();
    go(0.2, { sun: 1 });
    const noon = seen();
    expect(noon.perch).toEqual([true, false, false]);
    go(1, { sun: 0.15 });
    expect(seen().light).toBeLessThan(noon.light * 0.7);
    go(2, { sun: 0, night: 1 });
    expect(seen().perch).toEqual([true, true, false]);
    // Done after all: the rooster takes the owl's place.
    go(1, { sun: null });
    expect(seen().perch).toEqual([true, false, true]);
    go(8, { sun: null });
    expect(seen().perch).toEqual([true, false, false]);
  });

  it('crows only after a night', () => {
    const { go, seen } = hill();
    go(1, { sun: 0.4 });
    go(1, { sun: null });
    expect(seen().perch).toEqual([true, false, false]);
  });

  it('is empty without a timer', () => {
    const { evening, go } = hill();
    go(0.2, { sun: null, timed: false });
    expect(evening.root.visible).toBe(false);
  });
});
