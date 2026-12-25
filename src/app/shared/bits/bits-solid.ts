import {
  type BufferGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import { roundRect } from '../three/heap';
import type { Kit } from '../three/toy-kit';
import type { Bit } from './bits';

const DEG = Math.PI / 180;

/** A flat shape made thick, with soft edges. */
export const solid = (shape: Shape, deep: number, bevel: number): BufferGeometry =>
  new ExtrudeGeometry(shape, {
    depth: Math.max(0.01, deep - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 4,
  });

/** Turns a list of simple shapes into solids. */
export function solids(kit: Kit, bits: readonly Bit[], into = new Group()): Group {
  for (const { kind, color, x, y, w, h, r, turn, z, deep, points } of bits) {
    const material = kit.mat(color);
    if (kind === 'line') {
      const front = z + deep - r / 2;
      const [from, to] = [new Vector3(x, -y, front), new Vector3(w, -h, front)];
      into.add(kit.rod(material, from, to, r / 2));
      for (const { x: ex, y: ey } of [from, to])
        into.add(kit.blob(material, r / 2, r / 2, r / 2, ex, ey, front));
      continue;
    }
    let mesh: Mesh;
    if (kind === 'ball') mesh = kit.blob(material, w / 2, h / 2, deep);
    else if (points) {
      const corners = points.map(([px, py]) => new Vector2(px - x, y - py));
      mesh = new Mesh(solid(new Shape(corners), deep, 0), material);
    } else {
      const bevel = Math.min(0.05, deep / 3, w / 5, h / 5);
      mesh = new Mesh(
        solid(roundRect(w - bevel * 2, h - bevel * 2, Math.max(0.005, r - bevel)), deep, bevel),
        material,
      );
    }
    const edge = kind === 'box' ? Math.min(0.05, deep / 3, w / 5, h / 5) : 0;
    mesh.position.set(x, -y, z + edge);
    mesh.rotation.z = -turn * DEG;
    into.add(mesh);
  }
  return into;
}

/** A list of simple shapes, baked into one mesh. The same key is always the same mesh. */
export function made(kit: Kit, key: string, bits: () => readonly Bit[], shade = false): Mesh {
  const mesh = kit.bake(key, () => {
    const root = solids(kit, bits());
    // Small round things need no fine ball.
    const lump = kit.shape('lump', () => new SphereGeometry(1, 14, 9));
    root.traverse((one) => {
      if (one instanceof Mesh && one.geometry === kit.ball && one.scale.x < 0.3)
        one.geometry = lump;
    });
    return root;
  });
  mesh.castShadow = shade;
  mesh.receiveShadow = shade;
  return mesh;
}
