import type { AvatarCreature, AvatarHat, AvatarSpec } from '@feenland/ui';
import { Box3, Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vite-plus/test';
import { Kit } from '../toy-kit';
import { buildHero, buildRider, cheerRider } from './hero';

const CREATURES: readonly AvatarCreature[] = ['fairy', 'unicorn', 'dragon', 'otter'];
const HATS: readonly AvatarHat[] = ['none', 'flower', 'bow', 'crown', 'wizard', 'cap', 'star'];

function spec(creature: AvatarCreature, hat: AvatarHat = 'none'): AvatarSpec {
  return { creature, body: '#3e63dd', accent: '#ffc53d', hat };
}

function size(hero: ReturnType<typeof buildHero>) {
  hero.root.updateMatrixWorld(true);
  return new Box3().setFromObject(hero.root).getSize(new Vector3());
}

describe('The hero in 3D', () => {
  for (const creature of CREATURES) {
    it(`builds the shared rig for a ${creature}`, () => {
      const kit = new Kit();
      const hero = buildHero(kit, spec(creature, 'crown'));
      expect(hero.creature).toBe(creature);
      expect(hero.arms).toHaveLength(2);
      expect(hero.legs).toHaveLength(2);
      expect(hero.hold.parent).not.toBeNull();
      expect(hero.flies).toBe(creature === 'fairy' || creature === 'dragon');
      expect(hero.cloud !== null).toBe(!hero.flies);
      const { y } = size(hero);
      expect(y).toBeGreaterThan(1.1);
      expect(y).toBeLessThan(2.2);
      for (let t = 0; t < 2; t += 0.25) hero.animate(t, false, 1);
      hero.animate(3, true);
      kit.dispose();
    });
  }

  it('wears every hat on every creature', () => {
    const kit = new Kit();
    for (const creature of CREATURES) {
      for (const hat of HATS) expect(() => buildHero(kit, spec(creature, hat))).not.toThrow();
    }
    kit.dispose();
  });

  it('shares baked shapes between two heroes with the same look', () => {
    const kit = new Kit();
    const geometries = (hero: ReturnType<typeof buildHero>) => {
      const found = new Set<unknown>();
      hero.root.traverse((object) => {
        if (object instanceof Mesh) found.add(object.geometry);
      });
      return found;
    };
    const first = geometries(buildHero(kit, spec('dragon', 'wizard')));
    const second = geometries(buildHero(kit, spec('dragon', 'wizard')));
    expect([...second].every((geometry) => first.has(geometry))).toBe(true);
    kit.dispose();
  });

  it('falls back to the fairy for a creature it does not know', () => {
    const kit = new Kit();
    const hero = buildHero(kit, { ...spec('fairy'), creature: 'kraken' as AvatarCreature });
    expect(hero.creature).toBe('fairy');
    kit.dispose();
  });

  it('sits a rider with the hips on the saddle and the cloud left behind', () => {
    const kit = new Kit();
    for (const creature of CREATURES) {
      const rider = buildRider(kit, spec(creature), 0.8);
      expect(rider.cloud?.visible ?? false).toBe(false);
      expect(rider.root.scale.x).toBeCloseTo(0.8);
      const hip = rider.legs[0].getWorldPosition(new Vector3());
      expect(hip.y).toBeCloseTo(0, 5);
      cheerRider(rider, 1, 0.5);
      expect(rider.arms[1].rotation.z).toBeGreaterThan(2);
    }
    kit.dispose();
  });
});
