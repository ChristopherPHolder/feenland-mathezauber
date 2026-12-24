import { ExtrudeGeometry, Mesh, Shape } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Parts, type Xyz } from '../../shared/archipelago/parts';
import type { Kit } from '../../shared/three/toy-kit';

/**
 * The map's builder with rounder shapes, for a village that is seen from close by: balls keep
 * their outline, and there are blocks with soft edges and slabs cut from an outline.
 */
export class PostParts extends Parts {
  constructor(private readonly toys: Kit) {
    super(toys);
  }

  private lay(mesh: Mesh, at: Xyz, turn?: Xyz) {
    mesh.position.set(...at);
    if (turn) mesh.rotation.set(...turn);
    this.group.add(mesh);
    return this;
  }

  override ball(color: string, at: Xyz, radius: number | Xyz, turn?: Xyz) {
    const size: Xyz = typeof radius === 'number' ? [radius, radius, radius] : radius;
    const shape = Math.max(...size) < 0.11 ? this.toys.smallBall : this.toys.ball;
    const mesh = new Mesh(shape, this.toys.mat(color));
    mesh.scale.set(...size);
    return this.lay(mesh, at, turn);
  }

  /** A block with soft edges. */
  block(color: string, at: Xyz, size: Xyz, turn?: Xyz, round = 0.05) {
    const soft = Math.min(round, Math.min(...size) / 2.01);
    return this.lay(
      new Mesh(new RoundedBoxGeometry(...size, 2, soft), this.toys.mat(color)),
      at,
      turn,
    );
  }

  /** An outline in the x–y plane, cut from a board `depth` thick, with its middle at `at`. */
  slab(
    color: string,
    outline: readonly (readonly [number, number])[] | Shape,
    depth: number,
    at: Xyz,
    turn?: Xyz,
    bevel = 0.025,
  ) {
    const geometry = new ExtrudeGeometry(outline instanceof Shape ? outline : cut(outline), {
      depth: Math.max(0.001, depth - bevel * 2),
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      curveSegments: 10,
    });
    geometry.translate(0, 0, -depth / 2 + bevel);
    return this.lay(new Mesh(geometry, this.toys.mat(color)), at, turn);
  }
}

function cut(points: readonly (readonly [number, number])[]): Shape {
  const shape = new Shape();
  points.forEach(([x, y], index) => (index ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  return shape;
}

/** A door or a window: straight sides under a round top. */
export function arch(width: number, height: number): Shape {
  const half = width / 2;
  const shape = new Shape();
  shape.moveTo(-half, 0);
  shape.lineTo(half, 0);
  shape.lineTo(half, height - half);
  shape.absarc(0, height - half, half, 0, Math.PI, false);
  shape.closePath();
  return shape;
}

export function roundedSquare(size: number, corner: number): Shape {
  const h = size / 2;
  const shape = new Shape();
  shape.moveTo(-h + corner, -h);
  shape.lineTo(h - corner, -h);
  shape.absarc(h - corner, -h + corner, corner, -Math.PI / 2, 0, false);
  shape.lineTo(h, h - corner);
  shape.absarc(h - corner, h - corner, corner, 0, Math.PI / 2, false);
  shape.lineTo(-h + corner, h);
  shape.absarc(-h + corner, h - corner, corner, Math.PI / 2, Math.PI, false);
  shape.lineTo(-h, -h + corner);
  shape.absarc(-h + corner, -h + corner, corner, Math.PI, Math.PI * 1.5, false);
  return shape;
}
