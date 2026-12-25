import { ExtrudeGeometry, Group, Mesh, Shape, SphereGeometry, Vector3 } from 'three';
import type { Kit } from './toy-kit';

export type Triple = readonly [number, number, number];

/** Small round things need few corners: there may be hundreds in a scene. */
const dot = (kit: Kit) => kit.shape('heap dot', () => new SphereGeometry(1, 9, 6));
const speck = (kit: Kit) => kit.shape('heap speck', () => new SphereGeometry(1, 5, 4));

/** Collects parts for one baked shape. */
export class Heap {
  readonly root = new Group();
  constructor(private readonly kit: Kit) {}
  private put(mesh: Mesh, [x, y, z]: Triple, [rx, ry, rz]: Triple = [0, 0, 0]) {
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    this.root.add(mesh);
    return this;
  }
  ball(color: string, at: Triple, size: number | Triple, turn?: Triple) {
    const mesh = new Mesh(dot(this.kit), this.kit.mat(color));
    if (typeof size === 'number') mesh.scale.setScalar(size);
    else mesh.scale.set(...size);
    return this.put(mesh, at, turn);
  }
  speck(color: string, at: Triple, size: number | Triple) {
    const mesh = new Mesh(speck(this.kit), this.kit.mat(color));
    if (typeof size === 'number') mesh.scale.setScalar(size);
    else mesh.scale.set(...size);
    return this.put(mesh, at);
  }
  /** Large and smooth: for what is seen close by. */
  round(color: string, at: Triple, size: Triple, turn?: Triple) {
    const mesh = new Mesh(this.kit.ball, this.kit.mat(color));
    mesh.scale.set(...size);
    return this.put(mesh, at, turn);
  }
  cone(color: string, at: Triple, radius: number, height: number, turn?: Triple) {
    const mesh = new Mesh(this.kit.cone, this.kit.mat(color));
    mesh.scale.set(radius, height, radius);
    return this.put(mesh, at, turn);
  }
  rod(color: string, from: Triple, to: Triple, start: number, end = start) {
    this.root.add(
      this.kit.rod(this.kit.mat(color), new Vector3(...from), new Vector3(...to), start, end),
    );
    return this;
  }
  /** A flat slab with round corners, its top at `top`. */
  slab(
    color: string,
    w: number,
    d: number,
    { top = 0, thick = 0.1, radius = 0.14, bevel = 0.03, x = 0, z = 0 } = {},
  ) {
    const shape = roundRect(w - bevel * 2, d - bevel * 2, radius);
    const mesh = new Mesh(
      new ExtrudeGeometry(shape, {
        depth: thick,
        bevelEnabled: true,
        bevelSize: bevel,
        bevelThickness: bevel,
        bevelSegments: 2,
        curveSegments: 4,
      }),
      this.kit.mat(color),
    );
    return this.put(mesh, [x, top - thick - bevel, z], [-Math.PI / 2, 0, 0]);
  }
}
export function roundRect(w: number, d: number, r: number): Shape {
  const shape = new Shape();
  const [x, y] = [w / 2, d / 2];
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r);
  shape.quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y);
  shape.quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r);
  shape.quadraticCurveTo(-x, -y, -x + r, -y);
  return shape;
}
