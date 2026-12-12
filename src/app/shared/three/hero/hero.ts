import type { AvatarKind, AvatarSpec } from '@feenland/ui';
import { Group, type Mesh } from 'three';
import { DragonModel } from '../dragons/dragon-model';
import { disposeTree } from '../stage';
import type { Kit } from '../toy-kit';
import { buildBuddy, seat } from './person/buddy';
import { buildPerson, type Person } from './person/person';

/**
 * What the hero does this frame, as a world asks for it: reach for the till, wave hello, cheer
 * after a sale, shrug after a slip, carry the basket.
 */
export interface HeroGesture {
  /** Carrying what is in `hold` (the market basket) in the −x hand. */
  readonly carry?: boolean;
  /** 0 to 1: reaching for something in front, on the −x side (the till drawer). */
  readonly reach?: number;
  /** 0 to 1: a hello. */
  readonly wave?: number;
  /** 0 to 1: a big happy cheer. */
  readonly cheer?: number;
  /** 0 to 1: a kind shrug after a slip. */
  readonly shrug?: number;
  /** How fast the hero travels, in world units a second. */
  readonly speed?: number;
}

type Gesture = Required<HeroGesture>;

/**
 * The hero in 3D: the player's avatar (issue #514), the child they made, in a game's world.
 * About 1.45 tall with the feet at the origin, facing +z:
 *
 * - move `root` round the world and turn it; bob `body`, turn `head`;
 * - say what the hero does with `gesture`, and carry things in `hold` (in front of the −x hand);
 * - call `animate` every frame: it poses the gesture, blinks, flutters the wings.
 *
 * A fairy flies on her wings. A dragon rider rides a little cloud with their baby dragon flying
 * beside them. Shapes come from the world's `Kit` and are shared between heroes of one world;
 * `dispose` frees only what the kit does not own (the hatchling).
 */
export interface HeroModel {
  readonly kind: AvatarKind;
  readonly root: Group;
  readonly body: Group;
  readonly head: Group;
  /** Where carried things go: put a basket here. */
  readonly hold: Group;
  /** The cloud a rider rides, or null for a fairy. */
  readonly cloud: Mesh | null;
  readonly flies: boolean;
  /** What the hero does from now on, until the next gesture; parts left out go back to rest. */
  gesture(gesture: HeroGesture): void;
  /**
   * Moves what the hero moves by itself, at scene time `t`, and poses the gesture: `lively`
   * (0 to 1) beats faster for a visit or a cheer; `calm` holds everything still.
   */
  animate(t: number, calm: boolean, lively?: number): void;
  /** Sits astride something, hips at the origin, without the cloud or the hatchling: a rider. */
  sit(): void;
  /** Frees what the world's kit does not own. Call it when the hero leaves the world. */
  dispose(): void;
}

const REST: Gesture = { carry: false, reach: 0, wave: 0, cheer: 0, shrug: 0, speed: 0 };

/** A puffy cloud for a rider to ride, about 0.7 across, its top at y = 0. */
function buildCloud(kit: Kit): Mesh {
  return kit.bake('hero-cloud', () => {
    const g = new Group();
    const white = kit.mat('#fbfdff', { roughness: 0.95 });
    const shade = kit.mat('#dfe4fb', { roughness: 0.95 });
    const puffs: [number, number, number, number][] = [
      [0, -0.06, 0, 0.17],
      [-0.2, -0.08, 0.03, 0.13],
      [0.2, -0.08, -0.01, 0.13],
      [-0.08, -0.05, 0.14, 0.11],
      [0.1, -0.06, 0.13, 0.1],
      [0.05, -0.05, -0.14, 0.12],
      [-0.33, -0.1, 0, 0.08],
      [0.33, -0.1, 0.02, 0.08],
    ];
    for (const [x, y, z, r] of puffs) g.add(kit.blob(white, r * 1.2, r * 0.8, r, x, y, z));
    g.add(kit.blob(shade, 0.36, 0.06, 0.24, 0, -0.15, 0));
    return g;
  });
}

/**
 * The hero as a rider, `scale` times life size, seated with their hips at the origin and
 * facing −z (the way a race pony runs): add it to the pony's saddle. Hands reach forward to the
 * mane; a `cheer` gesture throws them up.
 */
export function buildRider(kit: Kit, spec: AvatarSpec, scale: number): HeroModel {
  const hero = buildHero(kit, spec);
  hero.sit();
  hero.root.scale.setScalar(scale);
  hero.root.rotation.y = Math.PI;
  hero.animate(0, true);
  return hero;
}

export function buildHero(kit: Kit, spec: AvatarSpec): HeroModel {
  const person = buildPerson(kit, spec);
  const root = new Group();
  root.add(person.body);
  const flies = spec.kind === 'fairy';

  const hold = new Group();
  hold.position.set(-0.13, 0.62, 0.26);
  person.body.add(hold);

  const cloud = flies ? null : buildCloud(kit);
  if (cloud) root.add(cloud);
  let buddy: DragonModel | null = flies ? null : buildBuddy(spec);
  if (buddy) {
    buddy.root.scale.setScalar(0.32);
    root.add(buddy.root);
  }

  let gesture = REST;
  let riding = false;
  let cheering = false;
  const pose = (t: number, calm: boolean) => {
    const { carry, reach, wave, cheer, shrug } = gesture;
    const [left, right] = person.arms as [Group, Group];
    const [leftElbow, rightElbow] = person.elbows as [Group, Group];
    if (riding) {
      // Holding on to the mane, or both arms up and waving.
      person.arms.forEach((arm, index) => {
        const side = index ? 1 : -1;
        const waggle = cheer && !calm ? Math.sin(t * 9 + index) * 0.25 * cheer : 0;
        arm.rotation.set(-0.95 * (1 - cheer), 0, side * (0.2 + cheer * 2.3 + waggle));
      });
      for (const elbow of person.elbows) elbow.rotation.x = -0.6 * (1 - cheer) - 0.15;
      return;
    }
    // The −x arm carries, reaches for the till, shrugs or cheers.
    const busy = Math.min(1, reach + shrug + cheer);
    if (carry) {
      left.rotation.set(-0.45, 0, -0.12);
      leftElbow.rotation.x = -1.05;
    } else {
      left.rotation.set(-reach * 0.9, 0, -0.14 - reach * 0.5 - shrug * 0.9 - cheer * 2.5);
      leftElbow.rotation.x = -0.12 - shrug * 0.9 - reach * 0.25 + busy * 0.05;
    }
    // The +x arm waves, shrugs or cheers.
    const joy = Math.max(wave, cheer);
    const waggle = calm ? 0 : Math.sin(t * 9) * 0.28 * joy;
    // A fairy with a wand holds it up in front of her when the hand is free.
    const wand = person.wandHand ? 1 - Math.min(1, joy + shrug) : 0;
    right.rotation.x = -shrug * 0.15 - wand * 0.35;
    right.rotation.z = 0.14 + wave * 2.3 + shrug * 0.9 + cheer * 2.3 + waggle;
    rightElbow.rotation.x = -0.12 - wave * 0.55 - shrug * 0.9 - wand * 1.1;
  };
  // A fairy flying lets her legs trail a little, one knee bent.
  const dangle = (t: number, calm: boolean) => {
    if (riding) return;
    const kick = flies && !calm ? Math.sin(t * 2.4) * 0.08 : 0;
    person.legs[0]!.rotation.x = flies ? 0.12 + kick : 0;
    person.legs[1]!.rotation.x = flies ? -0.05 - kick : 0;
    person.knees[0]!.rotation.x = flies ? 0.35 + kick : 0;
    person.knees[1]!.rotation.x = flies ? 0.15 : 0;
  };

  return {
    kind: spec.kind,
    root,
    body: person.body,
    head: person.head,
    hold,
    cloud,
    flies,
    gesture(next) {
      gesture = { ...REST, ...next };
    },
    animate(t, calm, lively = 0) {
      pose(t, calm);
      dangle(t, calm);
      const look = calm
        ? { x: 0, y: 0 }
        : { x: Math.sin(t * 0.37) * 0.4, y: Math.sin(t * 0.23) * 0.25 };
      person.live(t, calm, Math.max(gesture.cheer, gesture.wave * 0.5), look);
      // A fairy's quick flutter.
      const flap = calm ? 0 : 0.32 * Math.sin(t * (14 + 8 * lively));
      person.wings.forEach((wing, index) => {
        wing.rotation.y = (index < 2 ? -1 : 1) * (0.45 + flap);
      });
      if (cloud) {
        cloud.position.y = calm ? 0 : Math.sin(t * 1.7 + 1) * 0.02;
        cloud.rotation.y = calm ? 0 : Math.sin(t * 0.4) * 0.15;
      }
      if (buddy) {
        // The hatchling flies beside the rider's shoulder, bobbing and looking about.
        buddy.root.position.set(
          0.42 + (calm ? 0 : Math.sin(t * 0.9) * 0.04),
          0.95 + (calm ? 0 : Math.sin(t * 2.2) * 0.05),
          0.05,
        );
        buddy.root.rotation.y = -0.5;
        // It hops once at the start of each cheer.
        if (gesture.cheer > 0.5 && !cheering && !calm) buddy.cheer(t);
        cheering = gesture.cheer > 0.5 || (cheering && gesture.cheer > 0.2);
        buddy.update(t, true, calm);
      }
    },
    sit() {
      riding = true;
      if (cloud) cloud.visible = false;
      if (buddy) buddy.root.visible = false;
      seat(person);
      // The seat sits on the root's origin, whatever the rider is scaled to.
    },
    dispose() {
      if (!buddy) return;
      buddy.root.removeFromParent();
      disposeTree(buddy.root);
      buddy = null;
    },
  };
}

export type { Person };
