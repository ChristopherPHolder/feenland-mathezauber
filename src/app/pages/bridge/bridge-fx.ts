import { CylinderGeometry, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';

const DROPS = 54;
/** How fast the rain falls, in world units a second. */
const SPEED = 7.5;

/** Where drop `index` is at time `t`: across the cloud, and how far it has fallen, 0 to 1. */
export function dropAt(
  index: number,
  t: number,
  fall: number,
): { x: number; z: number; k: number } {
  // Golden-ratio steps spread the drops evenly without any two falling in step.
  const x = ((index * 0.618034) % 1) * 2 - 1;
  const z = ((index * 0.754878) % 1) * 2 - 1;
  const k = ((((t * SPEED) / fall + index * 0.569841) % 1) + 1) % 1;
  return { x, z, k };
}

/**
 * The rain under Benno's cloud: slanted streaks that fall from the cloud to the deck, over and
 * over. `amount` fades it in and out; it costs one draw call and builds nothing while it runs.
 */
export class Rain extends InstancedMesh<CylinderGeometry, MeshBasicMaterial> {
  private readonly place = new Matrix4();
  private readonly most: number;
  /** How long a streak is, against the shower's. */
  long = 1;

  constructor(drops = DROPS, color = '#4f9fe6', opacity = 0.9) {
    super(
      new CylinderGeometry(0.014, 0.008, 0.26, 5, 1),
      new MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
      drops,
    );
    this.most = drops;
    this.geometry.rotateZ(-0.12);
    this.frustumCulled = false;
    this.visible = false;
    this.renderOrder = 5;
  }

  /**
   * Draws the rain under a cloud whose underside is at (`x`, `top`, `z`), reaching `halfWidth`
   * and `halfDepth` to the sides and falling to `floor`.
   */
  fall(
    t: number,
    amount: number,
    x: number,
    top: number,
    z: number,
    floor: number,
    halfWidth = 1.15,
    halfDepth = 0.45,
  ) {
    const count = Math.round(this.most * Math.max(0, Math.min(1, amount)));
    this.visible = count > 0;
    if (!this.visible) return;
    const height = Math.max(0.1, top - floor);
    for (let index = 0; index < count; index++) {
      const drop = dropAt(index, t, height);
      this.place
        .makeScale(1, this.long, 1)
        .setPosition(
          x + drop.x * halfWidth - drop.k * height * 0.12,
          top - drop.k * height,
          z + drop.z * halfDepth,
        );
      this.setMatrixAt(index, this.place);
    }
    this.count = count;
    this.instanceMatrix.needsUpdate = true;
  }

  release() {
    this.geometry.dispose();
    this.material.dispose();
  }
}
