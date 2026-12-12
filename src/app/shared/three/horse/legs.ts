import {
  Bone,
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Material,
  Matrix4,
  Mesh,
  Object3D,
  Skeleton,
  SkinnedMesh,
  SphereGeometry,
  Vector3,
} from 'three';
import { smooth } from '../motion';

/**
 * A horse's leg, drawn as one smooth skinned surface over a chain of real joints, and posed
 * from the side: every joint turns about the axis across the pony, so a leg is worked out in
 * two numbers per point, its height `y` and how far back it is, `z` (forward is -z).
 *
 * A foreleg runs from the top of the shoulder blade to the point of the shoulder, the elbow,
 * the knee, the fetlock and the coronet above the hoof. A hind leg runs from the croup to the
 * hip joint, the stifle, the hock, the fetlock and the coronet. Both are six bones, so the
 * same solver poses either: the shoulder blade (or pelvis) is given, the knee (or hock) is
 * given as a bend, the pastern and hoof are given as slopes, and the two long bones between
 * are solved so the toe lands exactly where it is asked to.
 */

/** A bone's slope from a step of `dy`, `dz`: 0 points straight down, positive leans back. */
export const slope = (dy: number, dz: number) => Math.atan2(dz, -dy);
const downY = (angle: number) => -Math.cos(angle);
const downZ = (angle: number) => Math.sin(angle);

/** How many bones a leg has: blade, upper, lower, cannon, pastern and hoof. */
export const BONES = 6;
/** One pose of a leg: the slope of each bone, top to bottom, in the body's side view. */
export type LegAngles = number[];

/** A cross-section of the leg: where along the joints (1.5 is halfway down bone 1), its size. */
interface LegRing {
  readonly at: number;
  /** Half width across the pony, and half depth front to back. */
  readonly rx: number;
  readonly rz: number;
  /** Moves the section forward (+) or back (-), for a tendon behind or a knee in front. */
  readonly shift?: number;
}

/** A muscle on a bone: a soft ellipsoid that swings with it, rounding the shoulder or thigh. */
interface Muscle {
  readonly bone: number;
  /** How far down the bone, 0 at its top joint. */
  readonly at: number;
  readonly radii: readonly [number, number, number];
  /** Moves it out from the leg's line, forward (+) or back (-). */
  readonly shift: number;
  /** Moves it out from the middle of the pony. */
  readonly out: number;
}

export interface LegPlan {
  readonly front: boolean;
  /** Joints from the top down, as `[y, z]` in the body's space: six of them. */
  readonly joints: readonly (readonly [number, number])[];
  /** Which way the joint between the two solved bones points: 1 back (elbow), -1 forward (stifle). */
  readonly bend: number;
  /** Where the leg sits across the pony. */
  readonly x: number;
  readonly rings: readonly LegRing[];
  /** The first ring drawn in the sock colour. */
  readonly sockFrom: number;
  readonly muscles: readonly Muscle[];
  /** Where the toe stands on the ground (z) when the leg is square under the pony. */
  readonly stand: number;
  /** The longest step the hoof takes on the ground before the leg must lift. */
  readonly reach: number;
  /**
   * The swing, as bends added to the straight path from lift-off to landing: one track per
   * joint, from the blade (or pelvis) down to the hoof.
   */
  readonly swing: readonly Keys[];
}

/** A smoothly eased track of values over time: `[time, value]` pairs in order. */
export type Keys = readonly (readonly [number, number])[];
export function keyed(time: number, keys: Keys): number {
  if (time <= keys[0][0]) return keys[0][1];
  for (let index = 1; index < keys.length; index++) {
    const [to, value] = keys[index];
    if (time <= to) {
      const [from, before] = keys[index - 1];
      return before + (value - before) * smooth((time - from) / (to - from));
    }
  }
  return keys[keys.length - 1][1];
}
const STILL: Keys = [[0, 0]];

/** The front of the toe and the middle of the sole, from the coronet, with the hoof flat. */
export const TOE: readonly [number, number] = [-0.078, -0.087];
const SOLE: readonly [number, number] = [-0.078, -0.022];

/** Fetlock and hoof, the same on all four legs. */
const FOOT: readonly LegRing[] = [
  { at: 4, rx: 0.046, rz: 0.06, shift: -0.009 },
  { at: 4.14, rx: 0.041, rz: 0.05, shift: -0.004 },
  { at: 4.5, rx: 0.035, rz: 0.04 },
  { at: 4.86, rx: 0.041, rz: 0.044 },
  { at: 4.97, rx: 0.046, rz: 0.047 },
];

export const FORELEG: LegPlan = {
  front: true,
  joints: [
    [1.36, -0.44],
    [1.07, -0.73],
    [0.83, -0.57],
    [0.46, -0.58],
    [0.175, -0.585],
    [0.085, -0.635],
  ],
  bend: 1,
  x: 0.155,
  rings: [
    { at: 0.8, rx: 0.1, rz: 0.12 },
    { at: 1, rx: 0.115, rz: 0.13 },
    { at: 1.5, rx: 0.11, rz: 0.13, shift: -0.01 },
    { at: 1.9, rx: 0.1, rz: 0.125, shift: -0.025 },
    { at: 2.06, rx: 0.095, rz: 0.11, shift: 0.004 },
    { at: 2.3, rx: 0.08, rz: 0.092, shift: 0.008 },
    { at: 2.6, rx: 0.06, rz: 0.066, shift: 0.002 },
    { at: 2.86, rx: 0.05, rz: 0.052 },
    { at: 3, rx: 0.055, rz: 0.058, shift: 0.004 },
    { at: 3.1, rx: 0.049, rz: 0.054 },
    { at: 3.2, rx: 0.04, rz: 0.051, shift: -0.006 },
    { at: 3.5, rx: 0.035, rz: 0.05, shift: -0.007 },
    { at: 3.86, rx: 0.036, rz: 0.051, shift: -0.007 },
    ...FOOT,
  ],
  sockFrom: 11,
  stand: -0.72,
  reach: 0.9,
  // The foreleg folds tight, the hoof flicking up toward the elbow, then the forearm swings
  // out level and the knee opens so the whole leg reaches far ahead before it lands.
  swing: [
    STILL,
    [
      [0, 0],
      [0.55, -0.22],
      [0.82, -0.16],
      [1, 0],
    ],
    [
      [0, 0],
      [0.3, -0.45],
      [0.66, -0.85],
      [0.86, -0.3],
      [1, 0],
    ],
    [
      [0, 0],
      [0.15, 1.05],
      [0.4, 1.85],
      [0.64, 1.3],
      [0.86, 0.12],
      [1, 0],
    ],
    [
      [0, 0],
      [0.2, 0.95],
      [0.5, 0.7],
      [0.86, 0.1],
      [1, 0],
    ],
    [
      [0, 0],
      [0.3, 0.3],
      [1, 0],
    ],
  ],
  muscles: [
    // The shoulder: a long, flat mass along the blade that rocks with each stride.
    { bone: 0, at: 0.55, radii: [0.09, 0.24, 0.14], shift: 0.01, out: 0.035 },
  ],
};

export const HIND_LEG: LegPlan = {
  front: false,
  joints: [
    [1.42, 0.36],
    [1.18, 0.5],
    [0.86, 0.31],
    [0.53, 0.58],
    [0.175, 0.56],
    [0.085, 0.505],
  ],
  bend: -1,
  x: 0.17,
  rings: [
    { at: 1, rx: 0.13, rz: 0.18 },
    { at: 1.4, rx: 0.14, rz: 0.19, shift: 0.02 },
    { at: 1.85, rx: 0.115, rz: 0.14, shift: 0.03 },
    { at: 2, rx: 0.105, rz: 0.14 },
    { at: 2.3, rx: 0.088, rz: 0.125, shift: -0.026 },
    { at: 2.62, rx: 0.062, rz: 0.09, shift: -0.016 },
    { at: 2.88, rx: 0.049, rz: 0.074, shift: -0.013 },
    { at: 3, rx: 0.055, rz: 0.078, shift: -0.015 },
    { at: 3.1, rx: 0.049, rz: 0.063, shift: -0.005 },
    { at: 3.22, rx: 0.039, rz: 0.055, shift: -0.008 },
    { at: 3.5, rx: 0.036, rz: 0.053, shift: -0.008 },
    { at: 3.86, rx: 0.037, rz: 0.053, shift: -0.007 },
    ...FOOT,
  ],
  sockFrom: 10,
  stand: 0.42,
  reach: 0.85,
  // The hind leg snaps its hock and stifle shut together, swings the hoof forward low under
  // the belly, then opens the hock to plant it well forward.
  swing: [
    STILL,
    [
      [0, 0],
      [0.5, -0.32],
      [1, 0],
    ],
    [
      [0, 0],
      [0.35, 0.6],
      [0.7, 0.35],
      [1, 0],
    ],
    [
      [0, 0],
      [0.3, -0.9],
      [0.55, -1],
      [0.86, -0.3],
      [1, 0],
    ],
    [
      [0, 0],
      [0.2, 0.9],
      [0.55, 0.6],
      [0.9, 0.1],
      [1, 0],
    ],
    [
      [0, 0],
      [0.3, 0.3],
      [1, 0],
    ],
  ],
  muscles: [
    // The quarters: the big round muscle of the thigh and buttock, swinging with the femur.
    { bone: 1, at: 0.42, radii: [0.12, 0.26, 0.2], shift: -0.04, out: 0.035 },
  ],
};

const SIDES = 12;
/** How far either side of a joint the skin blends from one bone to the next, in bones. */
const SOFT = 0.12;
const BALL = new SphereGeometry(1, 14, 10);
const smoothstep = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};
const point = new Vector3();

/** A hoof: a sloped wall wider at the ground, its top centred on the coronet. */
function hoofGeometry(): BufferGeometry {
  const geometry = new CylinderGeometry(0.047, 0.06, 0.082, 16, 1);
  const position = geometry.getAttribute('position');
  for (let index = 0; index < position.count; index++) {
    const y = position.getY(index);
    // The front wall slopes back toward the top; the hoof is a little longer than wide.
    position.setZ(index, position.getZ(index) * 1.12 + (y > 0 ? 0.022 : 0) - 0.022);
    position.setY(index, y - 0.041);
  }
  geometry.computeVertexNormals();
  return geometry;
}
const HOOF = hoofGeometry();

/**
 * One leg: its bones hang from `parent` (the pony's body), and its skin and hoof follow them.
 * `solve` finds the pose that puts the toe on a point; `apply` turns a pose into the bones.
 */
export class HorseLeg {
  readonly bones: Bone[] = [];
  readonly mesh: SkinnedMesh;
  /** Each bone's length and its slope in the model as built. */
  readonly lengths: number[] = [];
  readonly rest: LegAngles = [];
  private readonly top: readonly [number, number];

  constructor(
    readonly plan: LegPlan,
    /** -1 for the near (left) side, 1 for the right. */
    readonly side: number,
    parent: Object3D,
    materials: { coat: Material; sock: Material; hoof: Material },
    /**
     * Keeps the skin's shape for reuse: given how to build it, returns the one already built for
     * this plan and side. A world with several horses passes its kit's cache.
     */
    share: (build: () => BufferGeometry) => BufferGeometry = (build) => build(),
  ) {
    const { joints } = plan;
    this.top = joints[0];
    for (let index = 0; index < BONES; index++) {
      const from = joints[index];
      const to = joints[index + 1];
      this.lengths.push(to ? Math.hypot(to[0] - from[0], to[1] - from[1]) : 0);
      // The hoof's rest slope is flat on the ground, which is 0.
      this.rest.push(to ? slope(to[0] - from[0], to[1] - from[1]) : 0);
      const bone = new Bone();
      const before = joints[index - 1];
      if (before) bone.position.set(0, from[0] - before[0], from[1] - before[1]);
      else bone.position.set(plan.x * side, from[0], from[1]);
      (this.bones[index - 1] ?? parent).add(bone);
      this.bones.push(bone);
    }
    this.mesh = new SkinnedMesh(
      share(() => this.skin()),
      [materials.coat, materials.sock],
    );
    // The skin moves every frame; a stale bounding sphere would cull it at the screen edge.
    this.mesh.frustumCulled = false;
    parent.add(this.mesh);
    for (const muscle of plan.muscles) this.addMuscle(muscle, materials.coat);
    const hoof = new Mesh(HOOF, materials.hoof);
    this.bones[BONES - 1].add(hoof);
  }

  /** Binds the skin to the bones as built; the parent's world matrix must be current. */
  bind() {
    this.mesh.updateMatrixWorld(true);
    this.mesh.bind(new Skeleton(this.bones));
  }

  /** The bottom of the hoof, in world space. */
  sole(target: Vector3): Vector3 {
    return this.bones[BONES - 1].localToWorld(target.set(0, SOLE[0], SOLE[1]));
  }

  /**
   * The pose that sets the toe at `y`, `z` (body space) with the blade at `blade`, the knee or
   * hock bent to `bend` (cannon slope less forearm or tibia slope), and the pastern and hoof at
   * the slopes given. When the toe is out of reach the leg stretches straight toward it.
   */
  solve(
    y: number,
    z: number,
    blade: number,
    bend: number,
    pastern: number,
    hoof: number,
    out: LegAngles,
  ): LegAngles {
    const [l0, l1, l2, l3, l4] = this.lengths;
    // Back up from the toe through the hoof and pastern to the fetlock.
    const cos = Math.cos(hoof);
    const sin = Math.sin(hoof);
    const coronetY = y - (TOE[0] * cos + TOE[1] * sin);
    const coronetZ = z - (TOE[1] * cos - TOE[0] * sin);
    const fetlockY = coronetY - l4 * downY(pastern);
    const fetlockZ = coronetZ - l4 * downZ(pastern);
    // Down the shoulder blade (or pelvis) to the top of the solved pair.
    const rootY = this.top[0] + l0 * downY(blade);
    const rootZ = this.top[1] + l0 * downZ(blade);
    // The lower pair, bent at the knee or hock, acts as one bone of a fixed length.
    const reach = Math.sqrt(l2 * l2 + l3 * l3 + 2 * l2 * l3 * Math.cos(bend));
    const offset = Math.atan2(l3 * Math.sin(bend), l2 + l3 * Math.cos(bend));
    const dy = fetlockY - rootY;
    const dz = fetlockZ - rootZ;
    const distance = Math.min(
      (l1 + reach) * 0.9999,
      Math.max(Math.abs(l1 - reach) + 1e-4, Math.hypot(dy, dz)),
    );
    const aim = slope(dy, dz);
    const cosine = (l1 * l1 + distance * distance - reach * reach) / (2 * l1 * distance);
    const upper = aim + this.plan.bend * Math.acos(Math.max(-1, Math.min(1, cosine)));
    const jointY = rootY + l1 * downY(upper);
    const jointZ = rootZ + l1 * downZ(upper);
    const lower = slope(fetlockY - jointY, fetlockZ - jointZ) - offset;
    out[0] = blade;
    out[1] = upper;
    out[2] = lower;
    out[3] = lower + bend;
    out[4] = pastern;
    out[5] = hoof;
    return out;
  }

  /** Turns the bones to a pose of slopes. */
  apply(angles: LegAngles) {
    let before = 0;
    for (let index = 0; index < BONES; index++) {
      const turn = angles[index] - this.rest[index];
      this.bones[index].rotation.x = before - turn;
      before = turn;
    }
  }

  /** The leg's skin: a loft through its sections, each weighted to the bones around it. */
  private skin(): BufferGeometry {
    const { joints, rings, x } = this.plan;
    const positions: number[] = [];
    const skinIndex: number[] = [];
    const skinWeight: number[] = [];
    const indices: number[] = [];
    rings.forEach((ring) => {
      const bone = Math.min(BONES - 2, Math.floor(ring.at));
      const along = ring.at - bone;
      const from = joints[bone];
      const to = joints[bone + 1];
      const centreY = from[0] + (to[0] - from[0]) * along;
      const centreZ = from[1] + (to[1] - from[1]) * along;
      // Near a joint the section belongs to both bones, so the skin bends round it smoothly.
      const near = Math.round(ring.at);
      const blend = Math.abs(ring.at - near) < SOFT && near > 0 && near < BONES;
      const next = blend ? smoothstep((ring.at - near + SOFT) / (2 * SOFT)) : 1;
      const first = blend ? near - 1 : bone;
      const second = blend ? near : bone;
      const angle = blend
        ? this.rest[first] + (this.rest[second] - this.rest[first]) * next
        : this.rest[bone];
      // Front of the leg in the side view, square to the bone.
      const frontY = -Math.sin(angle);
      const frontZ = -Math.cos(angle);
      for (let step = 0; step < SIDES; step++) {
        const turn = (step / SIDES) * Math.PI * 2;
        const across = Math.cos(turn) * ring.rx;
        const forward = Math.sin(turn) * ring.rz + (ring.shift ?? 0);
        positions.push(
          x * this.side + across,
          centreY + frontY * forward,
          centreZ + frontZ * forward,
        );
        skinIndex.push(first, second, 0, 0);
        skinWeight.push(1 - next, next, 0, 0);
      }
    });
    for (let ring = 0; ring < rings.length - 1; ring++)
      for (let step = 0; step < SIDES; step++) {
        const a = ring * SIDES + step;
        const b = ring * SIDES + ((step + 1) % SIDES);
        indices.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
      }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('skinIndex', new Float32BufferAttribute(skinIndex, 4));
    geometry.setAttribute('skinWeight', new Float32BufferAttribute(skinWeight, 4));
    geometry.setIndex(indices);
    const split = this.plan.sockFrom * SIDES * 6;
    geometry.addGroup(0, split, 0);
    geometry.addGroup(split, indices.length - split, 1);
    geometry.computeVertexNormals();
    return geometry;
  }

  private addMuscle(muscle: Muscle, coat: Material) {
    const { joints } = this.plan;
    const from = joints[muscle.bone];
    const to = joints[muscle.bone + 1];
    const angle = this.rest[muscle.bone];
    const mesh = new Mesh(BALL, coat);
    mesh.scale.set(...muscle.radii);
    // Along the bone in the bone's own space, which starts at its top joint.
    point.set(
      muscle.out * this.side,
      (to[0] - from[0]) * muscle.at - Math.sin(angle) * muscle.shift,
      (to[1] - from[1]) * muscle.at - Math.cos(angle) * muscle.shift,
    );
    mesh.position.copy(point);
    mesh.rotation.x = -angle;
    this.bones[muscle.bone].add(mesh);
  }
}

/**
 * Leg poses laid over the stride, as bends from the blade down to the hoof. A paw lifts the
 * foreleg with the knee folded; a kick flings a hind leg back; a tuck and a paddle are the forelegs of a rearing winner.
 */
export const PAW = [0, -0.3, -0.45, 1.5, 0.6, 0.2];
export const KICK = [0, 0.45, 0.15, 0.35, 0.35, 0.1];
export const TUCK = [-0.2, 0.5, -1.05, 2.15, 0.5, 0.2];
export const PADDLE = [0, -0.22, 0.15, 0.35, 0.1, 0];
/** Adds `amount` of a pose's bends. */
export function bend(bends: LegAngles, by: readonly number[], amount: number) {
  if (amount) for (let index = 0; index < BONES; index++) bends[index] += by[index] * amount;
}
/** Moves the bends `amount` of the way to a pose. */
export function blendTo(bends: LegAngles, to: readonly number[], amount: number) {
  if (amount)
    for (let index = 0; index < BONES; index++) bends[index] += (to[index] - bends[index]) * amount;
}
/** Turns a pose of slopes into joint bends, which blend between poses without twisting. */
export function toBends(angles: LegAngles, out: LegAngles): LegAngles {
  out[0] = angles[0];
  out[1] = angles[1];
  for (let index = 2; index < BONES; index++) out[index] = angles[index] - angles[index - 1];
  return out;
}

export function fromBends(bends: LegAngles, out: LegAngles): LegAngles {
  out[0] = bends[0];
  out[1] = bends[1];
  for (let index = 2; index < BONES; index++) out[index] = out[index - 1] + bends[index];
  return out;
}

/** How the pony is moving this frame, shared by its four legs. */
export interface Stride {
  /** Share of each stride a hoof spends on the ground. */
  readonly duty: number;
  /** How far the hoof travels back along the ground while it is down. */
  readonly step: number;
  /** How big the swing is, 0 standing to 1 at full stretch. */
  readonly size: number;
  /** How hard the pony is working, which sinks the fetlocks and hocks under load. */
  readonly effort: number;
  /** The ground's height, for a ghost that floats. */
  readonly floor: number;
}

const lift: LegAngles = [];
const land: LegAngles = [];
const bendsA: LegAngles = [];
const bendsB: LegAngles = [];

/**
 * Turns points on the ground in the pony's own space (where the body is built standing) into
 * the moving body's space, so a planted hoof stays put however the body rocks and bobs.
 */
export class Ground {
  private readonly inverse = new Matrix4();
  private readonly at = new Vector3();
  /** Takes the body's matrix relative to the pony's root. */
  set(body: Matrix4) {
    this.inverse.copy(body).invert();
  }
  /** The body-space side view `[y, z]` of a point on the ground. */
  place(x: number, y: number, z: number, out: [number, number]): [number, number] {
    this.at.set(x, y, z).applyMatrix4(this.inverse);
    out[0] = this.at.y;
    out[1] = this.at.z;
    return out;
  }
}

const spot: [number, number] = [0, 0];

/**
 * Poses a leg `at` a point in its own stride (0 to 1, landing at 0). On the ground the toe stays
 * where it was planted while the body passes over it, the fetlock sinking under the weight and
 * the heel peeling up at the end; in the air it folds and swings forward to land again.
 * Returns how much weight the leg carries, 0 to 1.
 */
export function stride(
  leg: HorseLeg,
  at: number,
  move: Stride,
  ground: Ground,
  out: LegAngles,
): number {
  const { duty } = move;
  if (at < duty) return plant(leg, at / duty, move, ground, out);
  const share = (at - duty) / (1 - duty);
  plant(leg, 1, move, ground, lift);
  plant(leg, 0, move, ground, land);
  toBends(lift, bendsA);
  toBends(land, bendsB);
  // The upper leg swings through smoothly; the lower joints fold and open on their own tracks.
  const sweep = smooth(share);
  const swing = leg.plan.swing;
  for (let index = 0; index < BONES; index++)
    bendsA[index] +=
      (bendsB[index] - bendsA[index]) * sweep + keyed(share, swing[index]) * move.size;
  fromBends(bendsA, out);
  return 0;
}

function plant(leg: HorseLeg, share: number, move: Stride, ground: Ground, out: LegAngles): number {
  const { plan, rest } = leg;
  const load = Math.sin(Math.PI * share);
  const weight = load * move.effort;
  const step = move.step;
  ground.place(plan.x * leg.side, move.floor, plan.stand - step / 2 + step * share, spot);
  // The shoulder blade rocks forward as the leg lands and back as it pushes off.
  const blade = plan.front ? rest[0] + (step / plan.reach) * (-0.16 + 0.36 * share) : rest[0];
  // The knee locks straight under weight; the hock gives a little, then opens to push off.
  const restBend = rest[3] - rest[2];
  const bend = plan.front
    ? restBend
    : restBend - 0.22 * weight + 0.18 * move.size * smooth((share - 0.65) / 0.35);
  const pastern = rest[4] - 0.42 * weight;
  // At the end of the step the heel peels up and the hoof rolls over its toe.
  const hoof = 0.75 * move.size * smooth((share - 0.62) / 0.38);
  leg.solve(spot[0], spot[1], blade, bend, pastern, hoof, out);
  return load;
}

/**
 * A foreleg folded under a stumbling pony: the knee on the grass with the cannon lying flat
 * behind it and the sole turned up. `pitch` is how far the body tips nose-down (negative).
 */
export function kneel(leg: HorseLeg, move: Stride, pitch: number, ground: Ground, out: LegAngles) {
  const { plan, rest } = leg;
  ground.place(plan.x * leg.side, move.floor + 0.05, plan.stand + 0.36, spot);
  // Slopes on the grass, turned into the tipped body's frame.
  const flat = Math.PI / 2 + pitch;
  return leg.solve(spot[0], spot[1], rest[0] - 0.1, 2.05, flat + 0.15, flat + 0.75, out);
}
