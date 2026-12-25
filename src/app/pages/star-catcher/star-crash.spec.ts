import { MeshStandardMaterial, Scene, Texture, Vector3 } from 'three';
import { describe, expect, it } from 'vite-plus/test';
import { StarCrash } from './star-crash';

function bridge(calm = false) {
  const scene = new Scene();
  const [lamps, glass, posts] = [1.6, 0.55, 0.5].map(
    (emissiveIntensity) => new MeshStandardMaterial({ emissiveIntensity }),
  ) as [MeshStandardMaterial, MeshStandardMaterial, MeshStandardMaterial];
  const texture = new Texture();
  const crash = new StarCrash(scene, { lamps, glass, posts }, texture, texture, texture);
  const at = new Vector3(0, 2, 0.3);
  let t = 0;
  let thuds = 0;
  const go = (
    seconds: number,
    fall: number,
    more: { open?: boolean; hover?: boolean; item?: number } = {},
  ) => {
    for (const end = t + seconds; t < end; t += 1 / 30) {
      crash.update(1 / 30, t, calm, { fall, hover: false, open: true, item: 0, ...more });
      if (crash.lands(t)) {
        thuds++;
        if (!calm) crash.thud(at, 0.9);
      }
      // As in the sky: a star without a timer hovers, and nothing glows round it.
      if (!more.hover) crash.glow(at, 0.9, fall, 1 / 30, t, calm);
      crash.settle([at], true, 0.9, t, calm);
    }
    return thuds;
  };
  const [heat, firstRing, , dazed, , small] = crash.root.children;
  return { crash, scene, lamps, go, heat: heat!, ring: firstRing!, dazed: dazed!, small: small! };
}

describe('the end of a fall', () => {
  it('cools down when the timer is turned off in the middle of the fall', () => {
    const { go, heat } = bridge();
    go(1, 0.8);
    expect(heat.visible).toBe(true);
    go(0.1, 0.8, { hover: true });
    expect(heat.visible).toBe(false);
  });

  it.each([false, true])('thuds once, sits dazed, and is well again (calm: %s)', (calm) => {
    const { crash, scene, lamps, go, heat, ring, dazed, small } = bridge(calm);
    expect(go(1, 0.95)).toBe(0);
    expect([heat.visible, crash.late > 0.9, crash.down]).toEqual([true, !calm, 0]);
    expect(go(0.5, 1)).toBe(1);
    expect([crash.down, ring.visible, dazed.visible, small.visible]).toEqual([
      1,
      !calm,
      true,
      true,
    ]);
    expect(go(3, 1)).toBe(1);
    expect([heat.visible, ring.visible, dazed.visible]).toEqual([false, false, true]);
    expect(lamps.emissiveIntensity).toBeLessThan(0.2);
    // Caught: the lamps come back on, and the dazed star is gone at once.
    go(3, 1, { open: false });
    expect([dazed.visible, small.visible, heat.visible]).toEqual([false, false, false]);
    expect(lamps.emissiveIntensity).toBeCloseTo(1.6, 2);
    expect(scene.backgroundIntensity).toBeCloseTo(1, 2);
    // The next star falls from the top, and thuds for itself.
    go(0.2, 0, { item: 1 });
    expect(crash.down).toBe(0);
    expect(go(1, 1, { item: 1 })).toBe(2);
  });

  it('never comes for a hovering star', () => {
    const { crash, lamps, go, heat, dazed } = bridge();
    expect(go(2, 0, { hover: true })).toBe(0);
    expect(go(1, 1, { hover: true })).toBe(0);
    expect([crash.down, crash.late, crash.dark]).toEqual([0, 0, 0]);
    expect([heat.visible, dazed.visible, lamps.emissiveIntensity]).toEqual([false, false, 1.6]);
  });

  it('shows a star that is down already without a second thud', () => {
    const { crash, go, dazed } = bridge();
    expect(go(0.5, 1)).toBe(0);
    expect([crash.down, dazed.visible]).toEqual([1, true]);
  });
});
