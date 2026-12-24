import {
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Shape,
  ShapeGeometry,
  DoubleSide,
  Vector3,
} from 'three';

const UP = new Vector3(0, 1, 0);
const LINKS = 18;
/** A twisted rope: every other link is a little darker. */
const LIGHT = new Color('#f3dcae');
const DARK = new Color('#d9b679');

/**
 * A rope between two points: one instanced mesh of short links along a curve that hangs a
 * little and quivers after a pull, with a pennant that can sit anywhere on it.
 */
export class TugRope {
  readonly root = new Group();
  readonly flag = new Group();
  private readonly links: InstancedMesh;
  private readonly from = new Vector3();
  private readonly to = new Vector3();
  private readonly at = new Vector3();
  private readonly next = new Vector3();
  private readonly along = new Vector3();
  private readonly turn = new Quaternion();
  private readonly size = new Vector3();
  private readonly matrix = new Matrix4();

  constructor(radius = 0.05, pennant?: string) {
    this.links = new InstancedMesh(
      new CylinderGeometry(radius, radius, 1, 10),
      new MeshStandardMaterial({ roughness: 0.85 }),
      LINKS,
    );
    for (let i = 0; i < LINKS; i++) this.links.setColorAt(i, i % 2 ? DARK : LIGHT);
    this.links.castShadow = true;
    // The links move with the pullers; a stale bounding sphere would cull them.
    this.links.frustumCulled = false;
    this.root.add(this.links);
    if (pennant) this.root.add(this.buildFlag(pennant));
  }

  private buildFlag(color: string) {
    const knot = new Mesh(
      new CylinderGeometry(0.085, 0.085, 0.16, 14),
      new MeshStandardMaterial({ color, roughness: 0.7 }),
    );
    knot.rotation.z = Math.PI / 2;
    const cloth = new Shape();
    cloth.moveTo(-0.15, 0);
    cloth.lineTo(0.15, 0);
    cloth.lineTo(0, -0.48);
    cloth.closePath();
    const pennant = new Mesh(
      new ShapeGeometry(cloth),
      new MeshStandardMaterial({ color, roughness: 0.75, side: DoubleSide }),
    );
    pennant.castShadow = true;
    this.flag.add(knot, pennant);
    return this.flag;
  }

  /** Draws it from `a` to `b`: `sag` is how far the middle hangs, `quiver` how much it trembles. */
  span(a: Vector3, b: Vector3, sag: number, quiver: number, t: number) {
    this.from.copy(a);
    this.to.copy(b);
    this.point(0, sag, quiver, t, this.at);
    for (let i = 0; i < LINKS; i++) {
      this.point((i + 1) / LINKS, sag, quiver, t, this.next);
      this.along.copy(this.next).sub(this.at);
      const length = this.along.length();
      this.turn.setFromUnitVectors(UP, this.along.divideScalar(length || 1));
      this.along.copy(this.at).add(this.next).multiplyScalar(0.5);
      // A touch longer than the gap, so the links overlap round the bend.
      this.size.set(1, length * 1.08, 1);
      this.links.setMatrixAt(i, this.matrix.compose(this.along, this.turn, this.size));
      this.at.copy(this.next);
    }
    this.links.instanceMatrix.needsUpdate = true;
  }

  /** The point `share` of the way along. */
  point(share: number, sag: number, quiver: number, t: number, out: Vector3) {
    out.lerpVectors(this.from, this.to, share);
    const middle = 4 * share * (1 - share);
    out.y -= sag * middle;
    out.y += quiver * middle * Math.sin(t * 34 + share * 9);
    return out;
  }
}
