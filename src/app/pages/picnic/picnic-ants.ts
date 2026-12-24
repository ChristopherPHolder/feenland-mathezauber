import {
  BoxGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Material,
  Mesh,
  Object3D,
  Vector3,
} from 'three';
import { ball, paint } from '../../shared/three/animals/critter';

const ANT_COUNT = 6;
/** The ants are big enough to read on a phone: about a guest's paw long. */
const ANT_SIZE = 2.1;
const ANT_GAP = 0.72;
/** Dirt specks along the trail. */
const SPECKS = 70;

/**
 * The ant line: a little trail through the grass from the right, and six ants that march along
 * it, over the edge of the blanket and across the free corner in front of the guests toward the
 * food as the time runs out. When they arrive the leader turns and carries a crumb of the share
 * back the way they came. Near the camera and on the light cloth, they read on a phone.
 */
export class AntLine {
  readonly root = new Group();
  private readonly ants: Group[] = [];
  private readonly crumb: Mesh;
  private readonly path: CatmullRomCurve3;
  private readonly length: number;
  private readonly point = new Vector3();
  private readonly tangent = new Vector3();

  /**
   * `end` is where the ants stop, in front of the food; `edge` is the blanket's half width, where
   * the worn trail in the grass ends and the ants walk on over the cloth.
   */
  constructor(end: Vector3, edge: number, crumbPaint: Material) {
    this.path = new CatmullRomCurve3([
      new Vector3(end.x + 3.2, 0, end.z - 1.1),
      new Vector3(end.x + 2.2, 0, end.z - 0.15),
      new Vector3(end.x + 1.1, 0, end.z + 0.12),
      end.clone(),
    ]);
    this.length = this.path.getLength();

    // The trail: worn earth speckled along the way, two specks wide.
    const specks = new InstancedMesh(
      new CircleGeometry(0.1, 10),
      paint('#b08a52', { roughness: 1, transparent: true, opacity: 0.75 }),
      SPECKS,
    );
    const dummy = new Object3D();
    let laid = 0;
    for (let i = 0; i < SPECKS; i++) {
      const u = (i + 0.5) / SPECKS;
      this.path.getPointAt(u, this.point);
      // The trail is worn into the grass only; on the cloth the ants just walk.
      if (this.point.x < edge + 0.12) continue;
      this.path.getTangentAt(u, this.tangent);
      const side = (i % 2 ? 1 : -1) * (0.08 + ((i * 7) % 5) * 0.025);
      dummy.position.set(
        this.point.x - this.tangent.z * side,
        0.015,
        this.point.z + this.tangent.x * side,
      );
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(1 + ((i * 3) % 4) * 0.25, 0.7 + ((i * 5) % 3) * 0.2, 1);
      dummy.updateMatrix();
      specks.setMatrixAt(laid++, dummy.matrix);
    }
    specks.count = laid;
    specks.receiveShadow = true;
    this.root.add(specks);

    const body = paint('#2b1d14', { roughness: 0.4 });
    const leg = new BoxGeometry(0.012, 0.012, 0.15);
    const feeler = new CylinderGeometry(0.006, 0.006, 0.12, 4);
    for (let i = 0; i < ANT_COUNT; i++) {
      const ant = new Group();
      // Abdomen, waist and head, facing +x, with a shiny back so the shape reads on grass.
      ant.add(ball(body, 0.065, -0.1, 0.07, 0, [1.3, 1, 1], 10));
      ant.add(ball(body, 0.04, 0, 0.065, 0, [1.1, 1, 1], 8));
      ant.add(ball(body, 0.052, 0.085, 0.08, 0, [1, 1, 1], 10));
      for (const side of [-1, 1]) {
        for (const at of [-0.035, 0, 0.035]) {
          const mesh = new Mesh(leg, body);
          mesh.position.set(at, 0.04, side * 0.06);
          mesh.rotation.y = at * 6 * side;
          ant.add(mesh);
        }
        const antenna = new Mesh(feeler, body);
        antenna.position.set(0.14, 0.14, side * 0.03);
        antenna.rotation.set(side * 0.5, 0, -0.7);
        ant.add(antenna);
      }
      ant.scale.setScalar(ANT_SIZE);
      ant.visible = false;
      this.ants.push(ant);
      this.root.add(ant);
    }
    this.crumb = new Mesh(new BoxGeometry(0.11, 0.07, 0.1), crumbPaint);
    this.crumb.position.set(0.02, 0.17, 0);
    this.crumb.rotation.set(0.3, 0.4, 0.2);
    this.crumb.castShadow = true;
    this.ants[0].add(this.crumb);
    this.root.visible = false;
  }

  /**
   * `walk` is how far the line has come, 0 to 1, or null without ants; `gone` is how long ago
   * they arrived and took the crumb (below 0 while they are still coming).
   */
  update(t: number, walk: number | null, gone: number, calm: boolean) {
    this.root.visible = walk !== null;
    if (walk === null) return;
    this.crumb.visible = gone >= 0;
    const reach = Math.max(0, Math.min(1, walk)) * this.length;
    this.ants.forEach((ant, index) => {
      let along = reach - index * ANT_GAP;
      let back = false;
      // Once there, the leader turns and carries the crumb back up the trail.
      if (gone >= 0 && index === 0) {
        along = Math.max(0, this.length - Math.min(gone * 0.7, this.length));
        back = true;
      }
      // Ants still in the grass at the top of the trail are not out yet.
      ant.visible = along > 0;
      if (!ant.visible) return;
      const u = Math.min(1, along / this.length);
      this.path.getPointAt(u, this.point);
      this.path.getTangentAt(u, this.tangent);
      const marching = !calm && (walk < 1 || back);
      const step = marching ? Math.sin(t * 16 + index * 1.3) : 0;
      ant.position.set(
        this.point.x + (back ? -this.tangent.z * 0.25 : 0),
        0.01 + Math.abs(step) * 0.015,
        this.point.z + (back ? this.tangent.x * 0.25 : 0),
      );
      ant.rotation.y = Math.atan2(-this.tangent.z, this.tangent.x) + (back ? Math.PI : 0);
      ant.rotation.z = step * 0.04;
    });
  }
}
