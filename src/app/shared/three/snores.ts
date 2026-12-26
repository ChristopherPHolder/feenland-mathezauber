import { InstancedMesh, MeshBasicMaterial, Object3D, Shape, ShapeGeometry } from 'three';

/** How many letters rise from each sleeper. */
const EACH = 2;
const SECONDS = 2.6;

const zed = () => {
  const shape = new Shape();
  const corners = [[-0.5, 0.5], [0.5, 0.5], [0.5, 0.26], [-0.1, -0.24], [0.5, -0.24], [0.5, -0.5], [-0.5, -0.5], [-0.5, -0.26], [0.1, 0.24], [-0.5, 0.24]] as const; // prettier-ignore
  corners.forEach(([x, y], n) => (n ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  return new ShapeGeometry(shape);
};

/** Where letter `k` of a sleeper is on its way: how far up, and how big. */
export function risesAt(t: number, k: number, calm: boolean): { up: number; size: number } {
  const way = calm ? 0.35 + k * 0.3 : (t / SECONDS + k / EACH) % 1;
  return { up: way, size: Math.sin(Math.min(1, way * 1.25) * Math.PI) ** 0.6 * (0.55 + way * 0.6) };
}

/**
 * The letters that rise from whoever is asleep: "Zz". One draw for everybody. Say where a sleeper's
 * head is with `at`, and `update` once per frame. With calm motion the letters stand still.
 */
export class Snores extends InstancedMesh<ShapeGeometry, MeshBasicMaterial> {
  private readonly dummy = new Object3D();
  private readonly heads: { x: number; y: number; z: number; size: number }[];

  /** `pitch` turns the letters towards a camera that looks down. */
  constructor(sleepers: number, { color = '#ffffff', pitch = 0 } = {}) {
    super(zed(), new MeshBasicMaterial({ color, transparent: true, opacity: 0.92, toneMapped: false, depthWrite: false }), sleepers * EACH); // prettier-ignore
    this.heads = Array.from({ length: sleepers }, () => ({ x: 0, y: 0, z: 0, size: 0 }));
    this.dummy.rotation.x = -pitch;
    this.frustumCulled = false;
    // Over the dark, if a world has some.
    this.renderOrder = 60;
  }

  /** The place of a sleeper's head; a size of 0 is somebody who is awake. */
  at(n: number, x: number, y: number, z: number, size: number) {
    const head = this.heads[n]!;
    head.x = x;
    head.y = y;
    head.z = z;
    head.size = size;
  }

  update(t: number, calm: boolean) {
    const { dummy, heads } = this;
    let any = false;
    heads.forEach(({ x, y, z, size }, n) => {
      any ||= size > 0.01;
      for (let k = 0; k < EACH; k++) {
        const { up, size: big } = risesAt(t + n * 0.83, k, calm);
        const sway = calm ? 0.25 * k : Math.sin(up * 5 + n) * 0.22;
        dummy.position.set(x + size * (0.35 + up * 0.7 + sway), y + size * (0.2 + up * 1.7), z);
        dummy.rotation.z = calm ? 0 : Math.sin(up * 4 + n) * 0.25;
        dummy.scale.setScalar(Math.max(0.0001, size * big * 0.62));
        dummy.updateMatrix();
        this.setMatrixAt(n * EACH + k, dummy.matrix);
      }
    });
    this.visible = any;
    this.instanceMatrix.needsUpdate = true;
  }

  override dispose() {
    this.geometry.dispose();
    this.material.dispose();
    return super.dispose();
  }
}
