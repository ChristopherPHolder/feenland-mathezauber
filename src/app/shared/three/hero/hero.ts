import type { AvatarCreature, AvatarSpec } from '@feenland/ui';
import { Group, type Mesh } from 'three';
import type { Kit } from '../toy-kit';
import { buildDragon } from './dragon';
import { buildFairy } from './fairy';
import { buildHat, clipped } from './hats';
import { buildOtter } from './otter';
import { type CreatureParts, lookOf } from './parts';
import { buildUnicorn } from './unicorn';

/**
 * The hero in 3D: the player's avatar (issue #514) as a creature that walks, flies and waves in
 * a game's world. Every creature has the same rig, about 1.45 tall with its feet at the origin
 * and facing +z, so a world poses a fairy, a unicorn, a dragon or an otter alike:
 *
 * - move `root` round the world and turn it; bob `body`, turn `head`;
 * - raise an arm by turning its shoulder round z (`arms[1].rotation.z` up to about 2.4 waves);
 * - carry things in `hold`, in front on the −x side, where the −x hand reaches with
 *   `arms[0].rotation.set(-0.7, 0, -0.15)`;
 * - call `animate` every frame: wings flutter or flap, tails swish, the cloud bobs.
 *
 * Fairies and dragons fly; a unicorn and an otter ride a little cloud, so every hero can float
 * wherever Lumi used to. Shapes come from the world's `Kit` and are baked per look, so two
 * heroes in one world share them and the kit frees them with the world.
 */
export interface HeroModel {
  readonly creature: AvatarCreature;
  readonly root: Group;
  readonly body: Group;
  readonly head: Group;
  /** Shoulder pivots, −x then +x. */
  readonly arms: readonly Group[];
  /** Hip pivots, −x then +x. */
  readonly legs: readonly Group[];
  /** In front of the −x hand: put a basket here. */
  readonly hold: Group;
  /** The cloud a walker rides, or null for a flyer. */
  readonly cloud: Mesh | null;
  readonly flies: boolean;
  /**
   * Moves what the creature moves by itself, at scene time `t`: `lively` (0 to 1) beats faster
   * for a visit or a cheer; `calm` holds everything still.
   */
  animate(t: number, calm: boolean, lively?: number): void;
  /** Sits astride something, legs forward and apart, without the cloud: a rider. */
  sit(): void;
}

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
 * facing −z (the way a race pony runs): add it to the pony's saddle. Both hands reach forward
 * to the mane; `cheerRider` throws them up.
 */
export function buildRider(kit: Kit, spec: AvatarSpec, scale: number): HeroModel {
  const hero = buildHero(kit, spec);
  hero.sit();
  hero.root.scale.setScalar(scale);
  hero.root.rotation.y = Math.PI;
  hero.root.position.y = -hero.legs[0].position.y * scale;
  cheerRider(hero, 0, 0);
  return hero;
}

/** A rider's arms: holding on at 0, both up and waving at 1. */
export function cheerRider(hero: HeroModel, cheer: number, t: number) {
  hero.arms.forEach((arm, index) => {
    const side = index ? 1 : -1;
    const wave = cheer ? Math.sin(t * 9 + index) * 0.25 * cheer : 0;
    arm.rotation.set(-1.15 * (1 - cheer), 0, side * (0.3 + cheer * 2.2 + wave));
  });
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
      hat.rotation.set(-0.2, 0.5, -0.3);
    } else {
      hat.position.copy(parts.hat.at);
      hat.scale.setScalar(parts.hat.scale);
      hat.rotation.set(-parts.hat.tip, 0, 0.08);
    }
    parts.head.add(hat);
  }

  const hold = new Group();
  hold.position.set(-0.13, 0.62, 0.26);
  parts.body.add(hold);

  const cloud = parts.flies ? null : buildCloud(kit);
  if (cloud) root.add(cloud);

  const half = parts.wings.length / 2;
  const { tail, wings } = parts;
  return {
    creature,
    root,
    body: parts.body,
    head: parts.head,
    arms: parts.arms,
    legs: parts.legs,
    hold,
    cloud,
    flies: parts.flies,
    animate(t, calm, lively = 0) {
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
        tail.rotation.x = calm || creature !== 'otter' ? 0 : Math.sin(t * 3.1) * 0.15;
      }
      if (cloud) {
        cloud.position.y = calm ? 0 : Math.sin(t * 1.7 + 1) * 0.02;
        cloud.rotation.y = calm ? 0 : Math.sin(t * 0.4) * 0.15;
      }
    },
    sit() {
      if (cloud) cloud.visible = false;
      parts.legs.forEach((leg, index) => {
        const side = index ? 1 : -1;
        leg.rotation.set(-1.35, 0, side * 0.35);
      });
    },
  };
}
