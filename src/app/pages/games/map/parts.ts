import { BoxGeometry, Euler, Group, Mesh, TorusGeometry, Vector3 } from 'three';
import type { Kit } from '../../../shared/three/toy-kit';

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
    return this.put(new Mesh(this.kit.smallBall, this.kit.mat(color)), at, this.size(radius), turn);
  }
  /** An upright drum: radius and height, standing with its middle at `at`. */
  can(color: string, at: Xyz, radius: number, height: number, turn?: Xyz) {
    return this.put(
      new Mesh(this.kit.cylinder, this.kit.mat(color)),
      at,
      [radius, height, radius],
      turn,
    );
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
    this.group.add(
      this.kit.rod(this.kit.mat(color), new Vector3(...from), new Vector3(...to), radius, end),
    );
    return this;
  }
  /** A ring; `arc` in turns (0.5 is an arch). */
  ring(color: string, at: Xyz, radius: number, tube: number, turn?: Xyz, arc = 1) {
    const shape = new TorusGeometry(radius, tube, 8, 28, Math.PI * 2 * arc);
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
}
