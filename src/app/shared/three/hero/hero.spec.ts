import {
  AVATAR_HAIRS,
  AVATAR_HATS,
  AVATAR_KINDS,
  AVATAR_TOPS,
  type AvatarKind,
  type AvatarSpec,
  startingAvatar,
} from '@feenland/ui';
import { readFile } from 'node:fs/promises';
import { Box3, Mesh, Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vite-plus/test';
import { Kit } from '../toy-kit';
import { buildHero, buildRider, type HeroGesture, type HeroModel } from './hero';
import { buildPerson } from './person/person';
import { type AvatarKit, parseAvatarKit, provideAvatarKit } from './rig/avatar-kit';

/** The kit as the app serves it, read from disk: the heroes below are built from it. */
let parts: AvatarKit;
beforeAll(async () => {
  const file = await readFile('public/models/avatar/kit.glb');
  // A buffer of this realm: the loader tells bytes from text with `instanceof ArrayBuffer`.
  const bytes = new ArrayBuffer(file.byteLength);
  new Uint8Array(bytes).set(file);
  parts = await parseAvatarKit(bytes);
  provideAvatarKit(parts);
});

function box(hero: HeroModel) {
  hero.root.updateMatrixWorld(true);
  return new Box3().setFromObject(hero.root);
}

/** Holds a gesture for a second and a half of scene time, so every pose has settled. */
function hold(hero: HeroModel, gesture: HeroGesture, calm = false) {
  hero.gesture(gesture);
  for (let t = 0; t <= 1.5; t += 1 / 30) hero.animate(t, calm);
}

/** Every look a kind starts with, as a girl and as a boy. */
function starts(kind: AvatarKind): AvatarSpec[] {
  return [startingAvatar('girl', kind), startingAvatar('boy', kind)];
}

describe('The hero in 3D', () => {
  for (const kind of AVATAR_KINDS) {
    it(`builds a ${kind} and plays every gesture`, () => {
      const kit = new Kit();
      for (const spec of starts(kind)) {
        const hero = buildHero(kit, spec);
        expect(hero.kind).toBe(kind);
        expect(hero.hold.parent).not.toBeNull();
        expect(hero.flies).toBe(kind === 'fairy');
        expect(hero.cloud !== null).toBe(kind === 'rider');
        const { y } = box(hero).getSize(new Vector3());
        expect(y).toBeGreaterThan(1.2);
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
        hero.dispose();
      }
      kit.dispose();
    });
  }

  it('builds every hairstyle, top and hat', () => {
    const kit = new Kit();
    for (const kind of AVATAR_KINDS) {
      const start = startingAvatar('girl', kind);
      for (const hair of AVATAR_HAIRS)
        expect(() => buildPerson(kit, parts, { ...start, hair })).not.toThrow();
      for (const top of AVATAR_TOPS)
        expect(() => buildPerson(kit, parts, { ...start, top })).not.toThrow();
      for (const hat of AVATAR_HATS)
        expect(() => buildPerson(kit, parts, { ...start, hat })).not.toThrow();
    }
    kit.dispose();
  });

  it('shares shapes between two heroes with the same look', () => {
    const kit = new Kit();
    const geometries = (hero: HeroModel) => {
      const found = new Set<unknown>();
      hero.body.traverse((object) => {
        if (object instanceof Mesh) found.add(object.geometry);
      });
      return found;
    };
    const spec = { ...startingAvatar('boy', 'rider'), hat: 'wizard' as const };
    const first = geometries(buildHero(kit, spec));
    const second = geometries(buildHero(kit, spec));
    expect([...second].every((geometry) => first.has(geometry))).toBe(true);
    kit.dispose();
  });

  it('gives a rider a baby dragon and frees it when the hero leaves', () => {
    const kit = new Kit();
    const hero = buildHero(kit, startingAvatar('girl', 'rider'));
    const meshes = () => {
      let count = 0;
      hero.root.traverse((object) => {
        if (object instanceof Mesh) count++;
      });
      return count;
    };
    const withDragon = meshes();
    hero.dispose();
    expect(meshes()).toBeLessThan(withDragon);
    kit.dispose();
  });

  it('comes all the way back from a flinch', () => {
    const kit = new Kit();
    const person = buildPerson(kit, parts, startingAvatar('boy', 'rider'));
    const pose = () => {
      person.body.updateMatrixWorld(true);
      const at: number[] = [];
      person.body.traverse((object) => at.push(...object.matrixWorld.elements));
      return at.map((value) => value.toFixed(4)).join();
    };
    person.update(0, true);
    const rest = pose();
    person.blend({ oops: 1 });
    person.update(0, true);
    expect(pose()).not.toBe(rest);
    // The flinch is held with its clock stopped; it must still be dropped when it is over.
    person.blend({});
    person.update(0, true);
    expect(pose()).toBe(rest);
    person.dispose();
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
    for (const kind of AVATAR_KINDS) {
      const hero = buildHero(kit, startingAvatar('girl', kind));
      const poses = new Set<string>();
      for (const gesture of [{}, { wave: 1 }, { cheer: 1 }, { reach: 1 }]) {
        hold(hero, gesture, true);
        poses.add(pose(hero));
      }
      expect(poses.size).toBe(4);
    }
    kit.dispose();
  });

  it('sits a rider astride with the cloud left behind', () => {
    const kit = new Kit();
    for (const kind of AVATAR_KINDS) {
      const rider = buildRider(kit, startingAvatar('boy', kind), 0.8);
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

  it('holds a fairy’s wand up in front while the hand is free', () => {
    const kit = new Kit();
    const hero = buildHero(kit, startingAvatar('girl', 'fairy'));
    hold(hero, {}, true);
    hero.root.updateMatrixWorld(true);
    let star: Vector3 | null = null;
    hero.body.traverse((object) => {
      if (
        object instanceof Mesh &&
        object.geometry === kit.shape('puffy-star', () => object.geometry)
      )
        star = object.getWorldPosition(new Vector3());
    });
    // The wand's star is up at the chest, not down by the knees.
    expect(star!.y).toBeGreaterThan(0.6);
    kit.dispose();
  });

  it('casts from the wand’s star, or from the hand without a wand', () => {
    const kit = new Kit();
    const fairy = buildHero(kit, startingAvatar('girl', 'fairy'));
    expect(fairy.loaded).toBe(true);
    hold(fairy, {}, true);
    fairy.root.updateMatrixWorld(true);
    let star: Vector3 | null = null;
    fairy.body.traverse((object) => {
      if (
        object instanceof Mesh &&
        object.geometry === kit.shape('puffy-star', () => object.geometry)
      )
        star = object.getWorldPosition(new Vector3());
    });
    expect(fairy.tip(new Vector3()).distanceTo(star!)).toBeLessThan(0.02);
    // The spell clip moves the wand.
    const rest = fairy.tip(new Vector3());
    hold(fairy, { cast: 1 });
    expect(fairy.tip(new Vector3()).distanceTo(rest)).toBeGreaterThan(0.05);
    // The tip follows the hero round the world.
    fairy.root.position.set(5, 0, 0);
    expect(fairy.tip(new Vector3()).x).toBeGreaterThan(4);

    const rider = buildHero(kit, { ...startingAvatar('boy', 'rider'), held: 'none' });
    hold(rider, { cast: 1 });
    const hand = rider.tip(new Vector3());
    expect(hand.y).toBeGreaterThan(0.4);
    expect(Math.abs(hand.x)).toBeLessThan(0.8);
    fairy.dispose();
    rider.dispose();
    kit.dispose();
  });
});
