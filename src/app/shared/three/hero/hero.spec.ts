import type { AvatarCreature, AvatarHat, AvatarSpec } from '@feenland/ui';
import { Box3, Mesh, SkinnedMesh, Vector3 } from 'three';
import { describe, expect, it } from 'vite-plus/test';
import { Kit } from '../toy-kit';
import { buildHero, buildRider, type HeroModel } from './hero';
import type { HeroGesture } from './parts';

const CREATURES: readonly AvatarCreature[] = ['fairy', 'unicorn', 'dragon', 'otter'];
const HATS: readonly AvatarHat[] = ['none', 'flower', 'bow', 'crown', 'wizard', 'cap', 'star'];

function spec(creature: AvatarCreature, hat: AvatarHat = 'none'): AvatarSpec {
  return { creature, body: '#3e63dd', accent: '#ffc53d', hat };
}

function box(hero: HeroModel) {
  hero.root.updateMatrixWorld(true);
  return new Box3().setFromObject(hero.root);
}

/** Holds a gesture for a second and a half of scene time, so every pose has settled. */
function hold(hero: HeroModel, gesture: HeroGesture, calm = false) {
  hero.gesture(gesture);
  for (let t = 0; t <= 1.5; t += 1 / 30) hero.animate(t, calm);
}

function headAt(hero: HeroModel) {
  hero.root.updateMatrixWorld(true);
  return hero.head.getWorldPosition(new Vector3());
}

/** The lowest point of the unicorn's legs (the cloud left out), in world space. */
function lowestHoof(hero: HeroModel) {
  hero.root.updateMatrixWorld(true);
  let lowest = Infinity;
  const point = new Vector3();
  hero.body.traverse((object) => {
    if (!(object instanceof SkinnedMesh)) return;
    const position = object.geometry.getAttribute('position');
    for (let index = 0; index < position.count; index++) {
      object.getVertexPosition(index, point);
      lowest = Math.min(lowest, point.applyMatrix4(object.matrixWorld).y);
    }
  });
  return lowest;
}

describe('The hero in 3D', () => {
  for (const creature of CREATURES) {
    it(`builds the shared rig for a ${creature} and plays every gesture`, () => {
      const kit = new Kit();
      const hero = buildHero(kit, spec(creature, 'crown'));
      expect(hero.creature).toBe(creature);
      expect(hero.hold.parent).not.toBeNull();
      expect(hero.flies).toBe(creature === 'fairy' || creature === 'dragon');
      expect(hero.fourLegged).toBe(creature === 'unicorn');
      expect(hero.cloud !== null).toBe(!hero.flies);
      const { y } = box(hero).getSize(new Vector3());
      expect(y).toBeGreaterThan(1.1);
      expect(y).toBeLessThan(2.2);
      for (const gesture of [
        { carry: true },
        { reach: 1, shrug: 0.5 },
        { wave: 1 },
        { cheer: 1 },
        { speed: 1.2 },
      ])
        hold(hero, gesture);
      hold(hero, { wave: 1 }, true);
      for (const value of box(hero).min.toArray()) expect(Number.isFinite(value)).toBe(true);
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

  for (const creature of ['dragon', 'unicorn'] as const)
    it(`shares shapes between two ${creature} heroes with the same look`, () => {
      const kit = new Kit();
      const geometries = (hero: HeroModel) => {
        const found = new Set<unknown>();
        hero.root.traverse((object) => {
          if (object instanceof Mesh) found.add(object.geometry);
        });
        return found;
      };
      const first = geometries(buildHero(kit, spec(creature, 'wizard')));
      const second = geometries(buildHero(kit, spec(creature, 'wizard')));
      expect([...second].every((geometry) => first.has(geometry))).toBe(true);
      kit.dispose();
    });

  it('falls back to the fairy for a creature it does not know', () => {
    const kit = new Kit();
    const hero = buildHero(kit, { ...spec('fairy'), creature: 'kraken' as AvatarCreature });
    expect(hero.creature).toBe('fairy');
    kit.dispose();
  });

  it('moves a different part for each gesture', () => {
    const kit = new Kit();
    /** Where every part of the body is and how it is turned, as one list of numbers. */
    const pose = (hero: HeroModel) => {
      hero.root.updateMatrixWorld(true);
      const at: number[] = [];
      hero.body.traverse((object) => at.push(...object.matrixWorld.elements));
      return at.map((value) => value.toFixed(3)).join();
    };
    for (const creature of CREATURES) {
      const hero = buildHero(kit, spec(creature));
      const poses = new Set<string>();
      for (const gesture of [{}, { wave: 1 }, { cheer: 1 }, { reach: 1 }]) {
        hold(hero, gesture, true);
        poses.add(pose(hero));
      }
      expect(poses.size).toBe(4);
    }
    kit.dispose();
  });

  it('sits a rider on the saddle with the cloud left behind', () => {
    const kit = new Kit();
    for (const creature of CREATURES) {
      const rider = buildRider(kit, spec(creature), 0.8);
      expect(rider.cloud?.visible ?? false).toBe(false);
      expect(rider.root.scale.x).toBeCloseTo(0.8);
      hold(rider, { cheer: 1 });
      const { min, max } = box(rider);
      // Nothing sinks far into the pony, and the rider is no giant on its back.
      expect(min.y).toBeGreaterThan(-0.6);
      expect(max.y).toBeLessThan(1.6);
    }
    kit.dispose();
  });
});

describe('The unicorn hero', () => {
  it('is a horse: longer than wide, standing on its hooves', () => {
    const kit = new Kit();
    const hero = buildHero(kit, spec('unicorn'));
    hold(hero, {}, true);
    hero.cloud?.removeFromParent();
    const size = box(hero).getSize(new Vector3());
    // It faces +z, so it is long front to back like a horse, not round like a person.
    expect(size.z).toBeGreaterThan(size.x * 2);
    expect(lowestHoof(hero)).toBeCloseTo(0, 1);
    // Four legs: two fore and two hind, each one skin.
    let legs = 0;
    hero.root.traverse((object) => {
      if (object instanceof SkinnedMesh) legs++;
    });
    expect(legs).toBe(4);
    kit.dispose();
  });

  it('rears for a cheer, noses down to reach and lies down to ride', () => {
    const kit = new Kit();
    const hero = buildHero(kit, spec('unicorn'));
    hold(hero, {}, true);
    const standing = headAt(hero);
    hold(hero, { cheer: 1 }, true);
    expect(headAt(hero).y).toBeGreaterThan(standing.y + 0.1);
    hold(hero, { reach: 1 }, true);
    expect(headAt(hero).y).toBeLessThan(standing.y - 0.05);

    const rider = buildRider(kit, spec('unicorn'), 1);
    hold(rider, {}, true);
    // Lying with its legs folded, it is much lower than it stands.
    expect(box(rider).max.y).toBeLessThan(box(hero).max.y * 0.85);
    kit.dispose();
  });

  it('trots when it travels and stands square when it stops', () => {
    const kit = new Kit();
    const hero = buildHero(kit, spec('unicorn'));
    hold(hero, { speed: 1.2 });
    const trotting = lowestHoof(hero);
    hold(hero, {}, true);
    hold(hero, {}, true);
    expect(lowestHoof(hero)).toBeCloseTo(0, 1);
    expect(Number.isFinite(trotting)).toBe(true);
    kit.dispose();
  });

  it('carries the basket on its back', () => {
    const kit = new Kit();
    const hero = buildHero(kit, spec('unicorn'));
    hold(hero, { carry: true }, true);
    hero.root.updateMatrixWorld(true);
    const basket = hero.hold.getWorldPosition(new Vector3());
    const head = headAt(hero);
    // On top of the back, behind the head.
    expect(basket.y).toBeGreaterThan(0.7);
    expect(basket.z).toBeLessThan(head.z);
    kit.dispose();
  });
});
