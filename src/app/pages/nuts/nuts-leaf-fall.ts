import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
} from 'three';
import { clamp01, smooth } from '../../shared/three/motion';
import type { Kit } from '../../shared/three/toy-kit';
import { type FallingLeaf, fallingLeaves, leftOf, type Tuft, tufts } from './nuts-leaves';

const LEAVES = 420;
const TUFTS = 52;
/** Seconds from the branch to the heap, and back up again when the machine is done. */
const FALL = 1.5;
const RISE = 0.55;
/** Behind the oak on the way down, before it on the heap. */
const BEHIND = -1.15;

/** A folded leaf with a point at both ends, one long. */
function leafShape(): BufferGeometry {
  const geometry = new BufferGeometry();
  const [long, wide, up] = [0.5, 0.24, 0.07];
  // prettier-ignore
  const corners = [
    -long, 0, 0,  -0.18, wide, up,  0.14, wide * 0.86, up,  long, 0, 0,
    0.14, -wide * 0.86, up,  -0.18, -wide, up,
  ];
  geometry.setAttribute('position', new Float32BufferAttribute(corners, 3));
  geometry.setIndex([0, 3, 1, 1, 3, 2, 0, 5, 3, 5, 4, 3]);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * The time as the leaves of the oak. They come down one after the other: the crown gets barer and
 * the heap grows, until the last gust takes the rest. Then, or without a clock, all fly up again.
 */
export class LeafFall {
  readonly root = new Group();
  private readonly crown: InstancedMesh;
  private readonly leaves: InstancedMesh;
  private readonly material = new MeshStandardMaterial({ roughness: 0.8, side: DoubleSide });
  private readonly pose = new Object3D();
  private plan: readonly FallingLeaf[] = [];
  private heaps: readonly Tuft[] = [];
  /** How far every leaf is on its way, 0 on its branch and 1 on the heap. */
  private readonly way = new Float32Array(LEAVES);

  constructor(kit: Kit) {
    const ball = kit.shape('tuft', () => new SphereGeometry(1, 16, 10));
    this.crown = new InstancedMesh(ball, kit.mat('#ffffff'), TUFTS);
    this.leaves = new InstancedMesh(kit.shape('leaf', leafShape), this.material, LEAVES);
    // They are all over the picture.
    this.crown.frustumCulled = this.leaves.frustumCulled = false;
    this.root.add(this.crown, this.leaves);
  }

  /** Another oak, or another picture around it. */
  plant(rows: number, room: { left: number; right: number; deep: number }) {
    this.plan = fallingLeaves(rows, LEAVES, room);
    this.heaps = tufts(rows, TUFTS);
    const color = new Color();
    this.plan.forEach((leaf, n) => this.leaves.setColorAt(n, color.set(leaf.color)));
    this.heaps.forEach((tuft, n) => this.crown.setColorAt(n, color.set(tuft.color)));
    for (const mesh of [this.crown, this.leaves]) mesh.instanceColor!.needsUpdate = true;
  }

  /** `gone` is the share of the time that is over, `sway` how far the wind bends the crown. */
  update(gone: number, dt: number, t: number, sway: number, calm: boolean) {
    const { pose, way, crown, leaves } = this;
    this.heaps.forEach((tuft, n) => {
      const left = leftOf(tuft, gone);
      pose.position.set(tuft.x + sway * (1 - tuft.y * 0.2), -tuft.y, -1.25 - (n % 4) * 0.12);
      pose.rotation.set(0, 0, 0);
      const size = left <= 0 ? 0.0001 : 0.35 + left * 0.65;
      pose.scale.set((tuft.w / 2) * size, (tuft.h / 2) * size, 0.32 * size);
      pose.updateMatrix();
      crown.setMatrixAt(n, pose.matrix);
    });
    crown.instanceMatrix.needsUpdate = true;
    this.plan.forEach(({ home, rest, at, turn, size }, n) => {
      const goal = gone >= at ? 1 : 0;
      const step = dt / (goal ? FALL : RISE);
      const k = (way[n] = calm
        ? goal
        : goal
          ? Math.min(1, way[n]! + step)
          : Math.max(0, way[n]! - step));
      const flies = k > 0 && k < 1;
      const swings = flies ? Math.sin(k * Math.PI) : 0;
      const hangs = 1 - k;
      // Out to its side first: nothing falls before the machine.
      const x = home.x + sway * (1 - home.y * 0.2) * hangs + (rest.x - home.x) * smooth(k * 1.4);
      pose.position.set(
        x + Math.sin(t * 3 + n) * 0.3 * swings,
        -(home.y + (rest.y - home.y) * k * (0.6 + 0.4 * k)),
        k > 0.9 ? 0.75 + (n % 7) * 0.05 : k > 0 ? BEHIND : -0.92 + (n % 5) * 0.02,
      );
      const spin = flies ? t * 4 + n : 0;
      pose.rotation.set(0.35 + Math.sin(spin) * swings, spin * 0.4 * swings, turn + spin * swings);
      pose.scale.setScalar(0.42 * size * (0.8 + 0.2 * clamp01(k * 3)));
      pose.updateMatrix();
      leaves.setMatrixAt(n, pose.matrix);
    });
    leaves.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.crown.dispose();
    this.leaves.dispose();
    this.material.dispose();
  }
}
