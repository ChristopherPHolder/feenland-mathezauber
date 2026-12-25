import {
  type BufferGeometry,
  CatmullRomCurve3,
  type Curve,
  ExtrudeGeometry,
  LatheGeometry,
  type Material,
  Mesh,
  Shape,
  SplineCurve,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/*
 * Shapes the shared toy kit does not have, for the things, the case and the room. Each call makes
 * its own geometry, so use them inside `kit.bake`, which merges and frees them.
 */

type Place = readonly [x: number, y: number, z: number];
const ORIGIN: Place = [0, 0, 0];

export function put(geometry: BufferGeometry, material: Material, at: Place = ORIGIN): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(...at);
  return mesh;
}

/** A box with soft edges, centred at a point. */
export function box(
  material: Material,
  w: number,
  h: number,
  d: number,
  at?: Place,
  radius = 0.05,
) {
  const r = Math.min(radius, w / 2.01, h / 2.01, d / 2.01);
  return put(new RoundedBoxGeometry(w, h, d, 3, r), material, at);
}

/** A flat outline with a soft edge, `depth` thick, centred on z = 0. */
export function slab(material: Material, shape: Shape, depth: number, bevel = 0.05, at?: Place) {
  const core = Math.max(0.005, depth - bevel * 2);
  const geometry = new ExtrudeGeometry(shape, {
    depth: core,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 4,
    curveSegments: 14,
  });
  geometry.translate(0, 0, -core / 2);
  return put(geometry, material, at);
}

/** A round tube along points; `radius` may change on the way (0 at the start, 1 at the end). */
export function tube(
  material: Material,
  points: readonly Place[],
  radius: number | ((share: number) => number),
  closed = false,
) {
  const curve: Curve<Vector3> = new CatmullRomCurve3(
    points.map((point) => new Vector3(...point)),
    closed,
  );
  const steps = Math.max(12, points.length * 6);
  if (typeof radius === 'number')
    return put(new TubeGeometry(curve, steps, radius, 10, closed), material);
  const geometry = new TubeGeometry(curve, steps, 1, 12, closed);
  const position = geometry.getAttribute('position');
  const centre = new Vector3();
  const point = new Vector3();
  for (let ring = 0; ring <= steps; ring++) {
    curve.getPointAt(ring / steps, centre);
    for (let side = 0; side <= 12; side++) {
      const index = ring * 13 + side;
      point.fromBufferAttribute(position, index).sub(centre);
      point.multiplyScalar(radius(ring / steps)).add(centre);
      position.setXYZ(index, point.x, point.y, point.z);
    }
  }
  return put(geometry, material);
}

/**
 * A turned shape: a profile of radius and height pairs swung round the y axis. `soft` runs a
 * curve through the points instead of straight lines.
 */
export function turned(
  material: Material,
  profile: readonly (readonly [number, number])[],
  soft = false,
) {
  const points = profile.map(([radius, y]) => new Vector2(radius, y));
  const line = soft ? new SplineCurve(points).getPoints(32) : points;
  for (const point of line) point.x = Math.max(0, point.x);
  return put(new LatheGeometry(line, 32), material);
}

/** A ring facing the camera. */
export function hoop(
  material: Material,
  radius: number,
  thick: number,
  at?: Place,
  arc = Math.PI * 2,
) {
  return put(new TorusGeometry(radius, thick, 12, 40, arc), material, at);
}

/** An outline through points, straight from one to the next. */
export function outline(points: readonly (readonly [number, number])[]): Shape {
  const shape = new Shape();
  points.forEach(([x, y], index) => (index ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  return shape;
}

export function starShape(outer: number, inner = outer * 0.48): Shape {
  return outline(
    Array.from({ length: 10 }, (_, index) => {
      const angle = Math.PI / 2 + (index * Math.PI) / 5;
      const r = index % 2 ? inner : outer;
      return [Math.cos(angle) * r, Math.sin(angle) * r] as const;
    }),
  );
}
