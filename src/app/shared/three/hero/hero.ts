import type { AvatarKind, AvatarSpec } from '@feenland/ui';
import { Group, type Mesh, Vector3 } from 'three';
import { DragonModel } from '../dragons/dragon-model';
import { disposeTree } from '../stage';
import type { Kit } from '../toy-kit';
import { buildBuddy } from './person/buddy';
import { buildPerson, type Person, seat } from './person/person';
import { type AvatarKit, whenAvatarKit } from './rig/avatar-kit';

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
  /** 0 to 1: casting a spell with the +x hand (the castle's gem). */
  readonly cast?: number;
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
 * - call `animate` every frame: it plays the gesture's clips, blinks, flutters the wings.
 *
 * The person is a rigged child from the avatar kit (`rig/avatar-kit.ts`). The kit is fetched
 * once; a hero built before it is here steps into the world as soon as it arrives.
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
  /** True once the person has stepped in: the avatar kit has arrived. */
  readonly loaded: boolean;
  /**
   * Where magic leaves the hero's +x hand, in the world: the wand's star, or the hand. Before
   * the person has arrived, about where that hand will be.
   */
  tip(out: Vector3): Vector3;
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

const REST: Gesture = { carry: false, reach: 0, wave: 0, cheer: 0, shrug: 0, cast: 0, speed: 0 };
/** Where the +x hand is, near enough, before the person has arrived. */
const HAND = new Vector3(0.3, 0.85, 0.2);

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

/** How quickly a gesture comes and goes, in shares a second. */
const EASE = 5;

export function buildHero(kit: Kit, spec: AvatarSpec): HeroModel {
  const root = new Group();
  const body = new Group();
  root.add(body);
  // The head's extra turn: copied on to the person every frame.
  const head = new Group();
  const flies = spec.kind === 'fairy';

  const hold = new Group();
  hold.position.set(0, 0.5, 0.34);
  body.add(hold);

  const cloud = flies ? null : buildCloud(kit);
  if (cloud) root.add(cloud);
  let buddy: DragonModel | null = flies ? null : buildBuddy(spec);
  if (buddy) {
    buddy.root.scale.setScalar(0.32);
    root.add(buddy.root);
  }

  // The person is built from the avatar kit, which may still be on its way: until then the
  // hero is their cloud and dragon (or nothing), and steps in as soon as it is here.
  let person: Person | null = null;
  let gone = false;
  let riding = false;
  const arrive = (parts: AvatarKit) => {
    if (gone) return;
    person = buildPerson(kit, parts, spec);
    body.add(person.body);
    if (riding) seat(person);
  };
  whenAvatarKit(arrive, () => !gone);

  let gesture = REST;
  let cheering = false;
  let last = -1;
  const shown = { carry: 0, reach: 0, wave: 0, cheer: 0, shrug: 0, cast: 0, walk: 0 };
  const pose = (one: Person, dt: number, calm: boolean) => {
    const want = {
      carry: gesture.carry ? 1 : 0,
      reach: gesture.reach,
      wave: gesture.wave,
      cheer: gesture.cheer,
      shrug: gesture.shrug,
      cast: gesture.cast,
      walk: Math.min(1, gesture.speed / 0.6),
    };
    const step = calm ? 1 : Math.min(1, dt * EASE);
    for (const key of Object.keys(shown) as (keyof typeof shown)[])
      shown[key] += (want[key] - shown[key]) * step;
    if (riding) {
      // Holding on to the mane, or both arms up and waving.
      one.base('sit');
      one.blend({ carry: 1 - shown.cheer, cheer: shown.cheer });
      return;
    }
    one.base(shown.walk > 0.5 ? 'walk' : 'idle');
    // The busy hands win over the basket.
    const busy = Math.min(1, shown.reach + shown.wave + shown.cheer + shown.shrug + shown.cast);
    one.blend({
      carry: shown.carry * (1 - busy),
      reach: shown.reach,
      wave: shown.wave,
      cheer: shown.cheer,
      oops: shown.shrug,
      spell: shown.cast,
    });
  };

  return {
    kind: spec.kind,
    root,
    body,
    head,
    hold,
    cloud,
    flies,
    get loaded() {
      return person !== null;
    },
    tip(out) {
      if (!person) {
        body.updateWorldMatrix(true, false);
        return body.localToWorld(out.copy(HAND));
      }
      // This brings the matrices from the scene down to the tip up to date, and nothing else.
      return person.tip.getWorldPosition(out);
    },
    gesture(next) {
      gesture = { ...REST, ...next };
    },
    animate(t, calm, lively = 0) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, t - last));
      last = t;
      if (person) {
        pose(person, dt, calm);
        person.head.quaternion.copy(head.quaternion);
        person.update(dt, calm, Math.max(gesture.cheer, gesture.wave * 0.5));
        // A fairy's quick flutter.
        const flap = calm ? 0 : 0.32 * Math.sin(t * (14 + 8 * lively));
        person.wings.forEach((wing, index) => {
          wing.rotation.y = (index < 2 ? -1 : 1) * (0.45 + flap);
        });
      }
      if (cloud) {
        cloud.position.y = calm ? 0 : Math.sin(t * 1.7 + 1) * 0.02;
        cloud.rotation.y = calm ? 0 : Math.sin(t * 0.4) * 0.15;
      }
      if (buddy) {
        // The hatchling flies beside the rider's shoulder, bobbing and looking about.
        buddy.root.position.set(
          0.46 + (calm ? 0 : Math.sin(t * 0.9) * 0.04),
          0.82 + (calm ? 0 : Math.sin(t * 2.2) * 0.05),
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
      if (person) seat(person);
    },
    dispose() {
      gone = true;
      person?.dispose();
      person = null;
      if (!buddy) return;
      buddy.root.removeFromParent();
      disposeTree(buddy.root);
      buddy = null;
    },
  };
}

export type { Person };
