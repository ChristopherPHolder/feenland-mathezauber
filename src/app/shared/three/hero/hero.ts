import type { AvatarCreature, AvatarSpec } from '@feenland/ui';
import { Group, type Mesh } from 'three';
import type { Kit } from '../toy-kit';
import { buildDragon } from './dragon';
import { buildFairy } from './fairy';
import { buildHat, clipped } from './hats';
import { buildOtter } from './otter';
import { type CreatureParts, type Gesture, type HeroGesture, lookOf } from './parts';
import { buildUnicorn } from './unicorn';

/**
 * The hero in 3D: the player's avatar (issue #514) as a creature that walks, flies and waves in
 * a game's world. Every creature has the same rig, about 1.45 tall with its feet at the origin
 * and facing +z, so a world poses a fairy, a unicorn, a dragon or an otter alike:
 *
 * - move `root` round the world and turn it; bob `body`, turn `head`;
 * - say what the hero does with `gesture` (carry, reach, wave, cheer, shrug, travel), and each
 *   creature does it its own way: a fairy waves a hand, a unicorn lifts and paws a forehoof;
 * - carry things in `hold`: in front of the −x hand, or on a unicorn's back;
 * - call `animate` every frame: it poses the gesture, wings flutter or flap, tails swish.
 *
 * Fairies and dragons fly; a unicorn and an otter ride a little cloud, so every hero can float
 * wherever Lumi used to. The unicorn is a real little horse on four legs, the race pony's shape
 * (`shared/three/horse`). Shapes come from the world's `Kit` and are baked per look, so two
 * heroes in one world share them and the kit frees them with the world.
 */
export interface HeroModel {
  readonly creature: AvatarCreature;
  readonly root: Group;
  readonly body: Group;
  readonly head: Group;
  /** Where carried things go: put a basket here. */
  readonly hold: Group;
  /** The cloud a walker rides, or null for a flyer. */
  readonly cloud: Mesh | null;
  readonly flies: boolean;
  /** Walks on four legs (the unicorn), so it shows its side best and turns to travel. */
  readonly fourLegged: boolean;
  /** What the hero does from now on, until the next gesture; parts left out go back to rest. */
  gesture(gesture: HeroGesture): void;
  /**
   * Moves what the creature moves by itself, at scene time `t`, and poses the gesture: `lively`
   * (0 to 1) beats faster for a visit or a cheer; `calm` holds everything still.
   */
  animate(t: number, calm: boolean, lively?: number): void;
  /** Sits astride something (a unicorn lies down on it), without the cloud: a rider. */
  sit(): void;
}

/** A person's arms hang down by their sides, a little out. */
const ARMS_DOWN = { forward: 0, out: 0.25 };

const REST: Gesture = { carry: false, reach: 0, wave: 0, cheer: 0, shrug: 0, speed: 0 };

const BUILDERS: Readonly<
  Record<AvatarCreature, (kit: Kit, look: ReturnType<typeof lookOf>) => CreatureParts>
> = {
  fairy: buildFairy,
  unicorn: buildUnicorn,
  dragon: buildDragon,
  otter: buildOtter,
};

/** A puffy cloud for a walker to ride, about 0.7 across, its top at y = 0. */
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
 * mane; a `cheer` gesture throws them up. A unicorn lies on the saddle with its legs folded
 * and tosses its head for the cheer.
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
  const creature = BUILDERS[spec.creature] ? spec.creature : 'fairy';
  const parts = BUILDERS[creature](kit, lookOf(spec));
  const root = new Group();
  root.add(parts.body);

  const hat = buildHat(kit, spec.hat);
  if (hat) {
    if (clipped(spec.hat)) {
      hat.position.copy(parts.clip);
      hat.rotation.set(...(parts.clipTurn ?? [-0.2, 0.5, -0.3]));
    } else {
      hat.position.copy(parts.hat.at);
      hat.scale.setScalar(parts.hat.scale);
      hat.rotation.set(-parts.hat.tip, parts.hat.turn ?? 0, 0.08);
    }
    parts.head.add(hat);
  }

  let hold = parts.hold;
  if (!hold) {
    hold = new Group();
    hold.position.set(-0.13, 0.62, 0.26);
    parts.body.add(hold);
  }

  const cloud = parts.flies ? null : buildCloud(kit);
  if (cloud) {
    cloud.scale.z = parts.cloudLength ?? 1;
    root.add(cloud);
  }

  const half = parts.wings.length / 2;
  const { tail, wings, arms, motion } = parts;
  let gesture = REST;
  let riding = false;
  /** A hand's arm: carrying, reaching for the till, shrugging or cheering. */
  const posePerson = (t: number, calm: boolean) => {
    const { carry, reach, wave, cheer, shrug } = gesture;
    if (riding) {
      // Holding on to the mane, or both arms up and waving.
      arms.forEach((arm, index) => {
        const side = index ? 1 : -1;
        const waggle = cheer && !calm ? Math.sin(t * 9 + index) * 0.25 * cheer : 0;
        arm.rotation.set(-1.15 * (1 - cheer), 0, side * (0.3 + cheer * 2.2 + waggle));
      });
      return;
    }
    // Any gesture lifts the arm out of its rest (an otter's paws held up at its chest).
    const { forward, out } = parts.restArms ?? ARMS_DOWN;
    const busy = Math.min(1, reach + shrug + cheer);
    if (carry) arms[0].rotation.set(-0.7, 0, -0.15);
    else
      arms[0].rotation.set(
        -forward * (1 - busy) - reach * 0.5,
        0,
        -out - reach * 0.9 - shrug * 0.9 - cheer * 2.4,
      );
    const joy = Math.max(wave, cheer);
    const waggle = calm ? 0 : Math.sin(t * 9) * 0.25 * joy;
    arms[1].rotation.x = -forward * (1 - Math.min(1, joy + shrug));
    arms[1].rotation.z = out + wave * 2.05 + shrug * 0.9 + cheer * 2.15 + waggle;
  };
  return {
    creature,
    root,
    body: parts.body,
    head: parts.head,
    hold,
    cloud,
    flies: parts.flies,
    fourLegged: !!motion,
    gesture(next) {
      gesture = { ...REST, ...next };
    },
    animate(t, calm, lively = 0) {
      if (motion) motion.pose(gesture, t, calm, lively, riding);
      else posePerson(t, calm);
      if (creature === 'dragon') {
        // Big slow beats from the shoulders.
        const beat = calm ? 0.15 : 0.45 * Math.sin(t * (5 + 4 * lively));
        wings.forEach((wing, index) => {
          const side = index < half ? -1 : 1;
          wing.rotation.y = side * (0.45 + beat);
          wing.rotation.z = side * beat * 0.25;
        });
      } else {
        // A fairy's quick flutter.
        const flap = calm ? 0.2 : 0.35 * Math.sin(t * (14 + 8 * lively));
        wings.forEach((wing, index) => {
          wing.rotation.y = (index < half ? -1 : 1) * (0.5 + flap);
        });
      }
      if (tail) {
        tail.rotation.y = calm ? 0 : Math.sin(t * (2.2 + 5 * lively)) * (0.22 + 0.25 * lively);
        // An otter paddles with its tail.
        if (creature === 'otter') tail.rotation.x = calm ? 0 : Math.sin(t * 3.1) * 0.15;
      }
      if (cloud) {
        cloud.position.y = calm ? 0 : Math.sin(t * 1.7 + 1) * 0.02;
        cloud.rotation.y = calm ? 0 : Math.sin(t * 0.4) * 0.15;
      }
    },
    sit() {
      riding = true;
      if (cloud) cloud.visible = false;
      let seat: number;
      if (motion) seat = motion.sit();
      else {
        parts.legs.forEach((leg, index) => {
          const side = index ? 1 : -1;
          leg.rotation.set(-1.35, 0, side * 0.35);
        });
        seat = parts.legs[0].position.y;
      }
      // The seat sits on the root's origin, whatever the rider is scaled to.
      parts.body.position.y = -seat;
    },
  };
}
