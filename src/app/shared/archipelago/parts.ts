import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import type { Kit } from '../three/toy-kit';

export type Xyz = readonly [number, number, number];

/** Builds a prop from the kit's round shapes with one short line per part. */
export class Parts {
  constructor(
    private readonly kit: Kit,
    readonly group = new Group(),
  ) {}

  private put(mesh: Mesh, at: Xyz, scale: Xyz, turn?: Xyz): this {
    mesh.position.set(...at);
    mesh.scale.set(...scale);
    if (turn) mesh.setRotationFromEuler(new Euler(...turn));
    this.group.add(mesh);
    return this;
  }
  private size(size: number | Xyz): Xyz {
    return typeof size === 'number' ? [size, size, size] : size;
  }
  /** A ball or an egg: its radius, or one radius per direction. */
  ball(color: string, at: Xyz, radius: number | Xyz, turn?: Xyz) {
    const size = this.size(radius);
    // A bead is a few pixels on the map: a third of the triangles look the same.
    const shape =
      Math.max(...size) < 0.17
        ? this.kit.shape('map-bead', () => new SphereGeometry(1, 7, 5))
        : this.kit.smallBall;
    return this.put(new Mesh(shape, this.kit.mat(color)), at, size, turn);
  }
  /** An upright drum: radius and height, standing with its middle at `at`. */
  can(color: string, at: Xyz, radius: number, height: number, turn?: Xyz) {
    const shape =
      radius < 0.4
        ? this.kit.shape('map-can', () => new CylinderGeometry(1, 1, 1, 12))
        : this.kit.cylinder;
    return this.put(new Mesh(shape, this.kit.mat(color)), at, [radius, height, radius], turn);
  }
  cone(color: string, at: Xyz, radius: number, height: number, turn?: Xyz) {
    return this.put(
      new Mesh(this.kit.cone, this.kit.mat(color)),
      at,
      [radius, height, radius],
      turn,
    );
  }
  dome(color: string, at: Xyz, radius: number | Xyz, turn?: Xyz) {
    return this.put(
      new Mesh(this.kit.hemisphere, this.kit.mat(color)),
      at,
      this.size(radius),
      turn,
    );
  }
  gem(color: string, at: Xyz, radius: number | Xyz, turn?: Xyz) {
    return this.put(new Mesh(this.kit.sparkle, this.kit.mat(color)), at, this.size(radius), turn);
  }
  box(color: string, at: Xyz, size: Xyz, turn?: Xyz) {
    const shape = this.kit.shape('map-box', () => new BoxGeometry(1, 1, 1));
    return this.put(new Mesh(shape, this.kit.mat(color)), at, size, turn);
  }
  rod(color: string, from: Xyz, to: Xyz, radius: number, end = radius) {
    if (Math.max(radius, end) < 0.09) return this.stick(color, from, to, radius);
    this.group.add(
      this.kit.rod(this.kit.mat(color), new Vector3(...from), new Vector3(...to), radius, end),
    );
    return this;
  }
  /** A flat patch painted on the ground, `y` just above it: later patches lie over earlier ones. */
  patch(color: string, at: Xyz, rx: number, rz = rx) {
    return this.put(
      new Mesh(this.kit.disc, this.kit.mat(color)),
      at,
      [rx, rz, 1],
      [-Math.PI / 2, 0, 0],
    );
  }
  /** A flat band along a smooth line through these points: a road, a river, a track. */
  band(
    color: string,
    points: readonly (readonly [number, number])[],
    width: number,
    y = 0.05,
    closed = false,
  ) {
    const curve = new CatmullRomCurve3(
      points.map(([x, z]) => new Vector3(x, y, z)),
      closed,
    );
    const steps = points.length * 6;
    const positions: number[] = [];
    const indices: number[] = [];
    for (let step = 0; step <= steps; step++) {
      const at = curve.getPoint(step / steps);
      const { x, z } = curve.getTangent(step / steps);
      const long = Math.hypot(x, z) || 1;
      for (const side of [-0.5, 0.5])
        positions.push(at.x - (z / long) * width * side, y, at.z + (x / long) * width * side);
      if (step < steps) {
        const a = step * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const shape = new BufferGeometry();
    shape.setAttribute('position', new Float32BufferAttribute(positions, 3));
    shape.setAttribute(
      'normal',
      new Float32BufferAttribute(
        positions.map((_, index) => (index % 3 === 1 ? 1 : 0)),
        3,
      ),
    );
    shape.setIndex(indices);
    return this.put(new Mesh(shape, this.kit.mat(color)), [0, 0, 0], [1, 1, 1]);
  }
  /** A ring; `arc` in turns (0.5 is an arch). */
  ring(color: string, at: Xyz, radius: number, tube: number, turn?: Xyz, arc = 1) {
    const shape = new TorusGeometry(radius, tube, 6, 24, Math.PI * 2 * arc);
    return this.put(new Mesh(shape, this.kit.mat(color)), at, [1, 1, 1], turn);
  }
  /** A five-pointed star of soft points, facing the camera. */
  star(color: string, at: Xyz, radius: number) {
    for (let point = 0; point < 5; point++) {
      const angle = (point / 5) * Math.PI * 2;
      this.cone(
        color,
        [at[0] + Math.sin(angle) * radius * 0.5, at[1] + Math.cos(angle) * radius * 0.5, at[2]],
        radius * 0.36,
        radius,
        [0, 0, -angle],
      );
    }
    return this.ball(color, at, [radius * 0.45, radius * 0.45, radius * 0.36]);
  }

  /** A crescent moon with soft edges, facing the camera, open to the right. */
  crescent(color: string, at: Xyz, radius: number) {
    const outline = new Shape();
    outline.absarc(0, 0, 1, 0.8, Math.PI * 2 - 0.8, false);
    // The inner edge is a smaller circle through the same two tips.
    const tip = Math.sin(0.8);
    const middle = 0.62;
    const inner = Math.hypot(Math.cos(0.8) - middle, tip);
    const turn = Math.atan2(tip, Math.cos(0.8) - middle);
    outline.absarc(middle, 0, inner, Math.PI * 2 - turn, turn, true);
    const shape = new ExtrudeGeometry(outline, {
      depth: 0.16,
      bevelSize: 0.07,
      bevelThickness: 0.1,
      bevelSegments: 2,
      curveSegments: 14,
    });
    return this.put(new Mesh(shape, this.kit.mat(color)), at, this.size(radius), [0, 0, 0.35]);
  }

  /** A thin rod with few sides. */
  private stick(color: string, from: Xyz, to: Xyz, radius: number) {
    const start = new Vector3(...from);
    const along = new Vector3(...to).sub(start);
    const long = along.length();
    const shape = this.kit.shape('map-stick', () => new CylinderGeometry(1, 1, 1, 6));
    const mesh = new Mesh(shape, this.kit.mat(color));
    mesh.position.copy(start).addScaledVector(along, 0.5);
    mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), along.normalize());
    mesh.scale.set(radius, long, radius);
    this.group.add(mesh);
    return this;
  }
}
