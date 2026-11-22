import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  Mesh,
  MeshStandardMaterial,
  Vector3,
} from 'three';
import { clamp01, easeOutBack, smooth } from '../../shared/three/motion';

/**
 * The beats of a bottle pouring itself into the cauldron, in seconds after it sets off: a
 * crouch, an arcing flight to above the rim, a little tip back before it tips over, the stream
 * falling, flowing and breaking off, and the empty bottle fading away.
 */
export const POUR = {
  crouch: 0.15,
  fly: 0.5,
  tipStart: 0.42,
  tipped: 0.65,
  streamStart: 0.55,
  /** The stream reaches the potion. */
  land: 0.72,
  flowEnd: 1.2,
  tailEnd: 1.35,
  /** The bottle shrinks away from here until `done`. */
  away: 1.35,
  done: 1.65,
} as const;

export interface PourPose {
  /** How far the bottle has crouched before setting off, 0–1. */
  readonly crouch: number;
  /** How far along its flight to the cauldron, 0–1. */
  readonly travel: number;
  /** How far it has tipped: below 0 tips back, 1 fully poured. */
  readonly tip: number;
  /** How far the stream's front has fallen and its tail has followed, along the arc, 0–1. */
  readonly head: number;
  readonly tail: number;
  /** How much of the bottle has poured out, 0–1. */
  readonly poured: number;
  /** The bottle's size, shrinking away at the end. */
  readonly scale: number;
}

/** Where a pour stands `age` seconds after the bottle set off. */
export function pourPose(age: number): PourPose {
  const crouch =
    age < 0
      ? 0
      : age < POUR.crouch
        ? smooth(age / POUR.crouch)
        : 1 - smooth((age - POUR.crouch) / 0.1);
  const travel = smooth((age - POUR.crouch) / (POUR.fly - POUR.crouch));
  let tip = 0;
  if (age >= POUR.tipStart && age < POUR.fly) {
    tip = -0.18 * Math.sin(((age - POUR.tipStart) / (POUR.fly - POUR.tipStart)) * Math.PI * 0.5);
  } else if (age >= POUR.fly && age < POUR.away) {
    tip = -0.18 + 1.18 * easeOutBack((age - POUR.fly) / (POUR.tipped - POUR.fly));
  } else if (age >= POUR.away) {
    tip = 1 - 0.6 * smooth((age - POUR.away) / (POUR.done - POUR.away));
  }
  const fall = clamp01((age - POUR.streamStart) / (POUR.land - POUR.streamStart));
  const drain = clamp01((age - POUR.flowEnd) / (POUR.tailEnd - POUR.flowEnd));
  const shrink = clamp01((age - POUR.away) / (POUR.done - POUR.away));
  return {
    crouch: Math.max(0, crouch),
    travel,
    tip,
    head: fall * fall,
    tail: drain * drain,
    poured: clamp01((age - POUR.land) / (POUR.flowEnd - POUR.land)),
    scale: 1 - shrink * shrink,
  };
}

const RINGS = 20;
const SIDES = 8;

/**
 * The stream of potion from a bottle's mouth to the cauldron: a tube along the arc a liquid
 * falls in (leaving the mouth sideways, then dropping), thinning as it falls and rippling
 * along its length. One mesh, its vertices rewritten in place each frame.
 */
export class PourStream {
  readonly mesh: Mesh<BufferGeometry, MeshStandardMaterial>;
  private readonly positions: Float32Array;
  private readonly normals: Float32Array;
  private readonly control = new Vector3();
  private readonly point = new Vector3();
  private readonly tangent = new Vector3();
  private readonly side = new Vector3();
  private readonly across = new Vector3();
  private readonly up = new Vector3(0, 1, 0);

  constructor() {
    const geometry = new BufferGeometry();
    this.positions = new Float32Array(RINGS * SIDES * 3);
    this.normals = new Float32Array(RINGS * SIDES * 3);
    geometry.setAttribute(
      'position',
      new BufferAttribute(this.positions, 3).setUsage(DynamicDrawUsage),
    );
    geometry.setAttribute(
      'normal',
      new BufferAttribute(this.normals, 3).setUsage(DynamicDrawUsage),
    );
    const index: number[] = [];
    for (let ring = 0; ring < RINGS - 1; ring++) {
      for (let s = 0; s < SIDES; s++) {
        const a = ring * SIDES + s;
        const b = ring * SIDES + ((s + 1) % SIDES);
        const c = a + SIDES;
        const d = b + SIDES;
        index.push(a, c, b, b, c, d);
      }
    }
    geometry.setIndex(index);
    const material = new MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#ffffff',
      emissiveIntensity: 0.45,
      roughness: 0.2,
      transparent: true,
      opacity: 0.92,
    });
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  /** Point `s` (0 at the mouth, 1 where it lands) of the arc from `from` to `to`. */
  private along(s: number, from: Vector3, to: Vector3, out: Vector3) {
    const u = 1 - s;
    const c = this.control;
    out.set(
      u * u * from.x + 2 * u * s * c.x + s * s * to.x,
      u * u * from.y + 2 * u * s * c.y + s * s * to.y,
      u * u * from.z + 2 * u * s * c.z + s * s * to.z,
    );
    return out;
  }

  /** Draws the stream between its `tail` and `head` (0–1 along the arc), or hides it. */
  update(from: Vector3, to: Vector3, tail: number, head: number, t: number, calm: boolean) {
    const visible = head > tail + 0.01;
    this.mesh.visible = visible;
    if (!visible) return;
    // Leaving the mouth level and falling onto the potion: a thrown liquid's parabola.
    this.control.set((from.x + to.x) / 2, from.y + 0.05, (from.z + to.z) / 2);
    // The arc lies in an upright plane; `side` is that plane's normal.
    this.side.set(to.x - from.x, 0, to.z - from.z);
    if (this.side.lengthSq() < 1e-6) this.side.set(1, 0, 0);
    this.side.normalize().cross(this.up).normalize();
    for (let ring = 0; ring < RINGS; ring++) {
      const s = tail + ((head - tail) * ring) / (RINGS - 1);
      this.along(s, from, to, this.point);
      // The tangent: the derivative of the arc.
      const u = 1 - s;
      const c = this.control;
      this.tangent
        .set(
          2 * u * (c.x - from.x) + 2 * s * (to.x - c.x),
          2 * u * (c.y - from.y) + 2 * s * (to.y - c.y),
          2 * u * (c.z - from.z) + 2 * s * (to.z - c.z),
        )
        .normalize();
      this.across.copy(this.tangent).cross(this.side).normalize();
      const wobble = calm ? 0 : Math.sin(s * 28 - t * 22) * 0.008;
      const radius = 0.095 * (1 - 0.4 * s) + wobble;
      for (let k = 0; k < SIDES; k++) {
        const angle = (k / SIDES) * Math.PI * 2;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const nx = cos * this.side.x + sin * this.across.x;
        const ny = cos * this.side.y + sin * this.across.y;
        const nz = cos * this.side.z + sin * this.across.z;
        const i = (ring * SIDES + k) * 3;
        this.positions[i] = this.point.x + nx * radius;
        this.positions[i + 1] = this.point.y + ny * radius;
        this.positions[i + 2] = this.point.z + nz * radius;
        this.normals[i] = nx;
        this.normals[i + 1] = ny;
        this.normals[i + 2] = nz;
      }
    }
    this.mesh.geometry.attributes['position']!.needsUpdate = true;
    this.mesh.geometry.attributes['normal']!.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
