import {
  BufferGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Material,
  Matrix3,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  MeshStandardMaterialParameters,
  Object3D,
  OctahedronGeometry,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
} from 'three';
import { TextLabel } from './labels';

/*
 * A kit of soft, rounded toy shapes for a world's characters and props: shared primitive
 * geometries, one material per colour, baked (merged) parts and text labels. One kit per world,
 * so `dispose()` frees everything at once. The Fairy Market and the hero (`hero/`) build with it.
 */

const UP = new Vector3(0, 1, 0);

/** Merges every mesh under `root` into one geometry, with each mesh's colour in its vertices. */
function mergeColored(root: Object3D): BufferGeometry {
  root.updateMatrixWorld(true);
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const point = new Vector3();
  const normal = new Vector3();
  const normalMatrix = new Matrix3();
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const geometry = object.geometry as BufferGeometry;
    const position = geometry.getAttribute('position');
    const normalAttribute = geometry.getAttribute('normal');
    const color = (object.material as MeshStandardMaterial).color;
    normalMatrix.getNormalMatrix(object.matrixWorld);
    const offset = positions.length / 3;
    for (let index = 0; index < position.count; index++) {
      point.fromBufferAttribute(position, index).applyMatrix4(object.matrixWorld);
      normal.fromBufferAttribute(normalAttribute, index).applyMatrix3(normalMatrix).normalize();
      positions.push(point.x, point.y, point.z);
      normals.push(normal.x, normal.y, normal.z);
      colors.push(color.r, color.g, color.b);
    }
    const index = geometry.getIndex();
    if (index) for (let at = 0; at < index.count; at++) indices.push(offset + index.getX(at));
    else for (let at = 0; at < position.count; at++) indices.push(offset + at);
  });
  const merged = new BufferGeometry();
  merged.setAttribute('position', new Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  merged.setAttribute('color', new Float32BufferAttribute(colors, 3));
  merged.setIndex(indices);
  return merged;
}

/** Shapes, materials and labels one world shares between all its characters and props. */
export class Kit {
  readonly ball = new SphereGeometry(1, 20, 14);
  readonly smallBall = new SphereGeometry(1, 10, 8);
  readonly hemisphere = new SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  readonly cylinder = new CylinderGeometry(1, 1, 1, 24);
  readonly cone = new ConeGeometry(1, 1, 12);
  readonly sparkle = new OctahedronGeometry(1);
  readonly disc = new CircleGeometry(1, 28);
  readonly plane = new PlaneGeometry(1, 1);
  private readonly owned = new Set<BufferGeometry>([
    this.ball,
    this.smallBall,
    this.hemisphere,
    this.cylinder,
    this.cone,
    this.sparkle,
    this.disc,
    this.plane,
  ]);
  private readonly materials = new Map<string, MeshStandardMaterial>();
  private readonly baked = new Map<string, BufferGeometry>();
  private readonly shapes = new Map<string, BufferGeometry>();
  private readonly labels = new Map<string, { label: TextLabel; material: MeshBasicMaterial }>();
  /** The material for baked parts: their colours live in the vertices. */
  readonly painted = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.7,
    side: DoubleSide,
  });

  /**
   * One mesh for a group of parts that never move apart: `build` makes them once per key, and
   * their shapes and colours are merged into a single geometry. One draw instead of twenty.
   */
  bake(key: string, build: () => Object3D): Mesh {
    let geometry = this.baked.get(key);
    if (!geometry) {
      const parts = build();
      geometry = mergeColored(parts);
      parts.traverse((object) => {
        if (object instanceof Mesh && !this.owned.has(object.geometry)) object.geometry.dispose();
      });
      this.baked.set(key, geometry);
    }
    return new Mesh(geometry, this.painted);
  }

  /**
   * A geometry made outside `bake` (a wing blade, say), built once per key and freed with the
   * rest: every hero in the world shares it.
   */
  shape(key: string, build: () => BufferGeometry): BufferGeometry {
    let geometry = this.shapes.get(key);
    if (!geometry) {
      geometry = build();
      this.shapes.set(key, geometry);
      this.owned.add(geometry);
    }
    return geometry;
  }

  /** A shared material for these settings; the same settings always give the same material. */
  mat(color: string, extra: MeshStandardMaterialParameters = {}): MeshStandardMaterial {
    const key = `${color}|${JSON.stringify(extra)}`;
    let material = this.materials.get(key);
    if (!material) {
      material = new MeshStandardMaterial({ color, roughness: 0.75, ...extra });
      this.materials.set(key, material);
    }
    return material;
  }

  /** A shared see-through material showing `text`, drawn once per key. */
  label(key: string, text: string, style: ConstructorParameters<typeof TextLabel>[1]) {
    let entry = this.labels.get(key);
    if (!entry) {
      const label = new TextLabel(text, style);
      const material = new MeshBasicMaterial({ map: label.texture, transparent: true });
      entry = { label, material };
      this.labels.set(key, entry);
    }
    return entry.material;
  }

  /** An ellipsoid from the shared ball. */
  blob(material: Material, rx: number, ry: number, rz: number, x = 0, y = 0, z = 0) {
    const mesh = new Mesh(this.ball, material);
    mesh.scale.set(rx, ry, rz);
    mesh.position.set(x, y, z);
    return mesh;
  }

  /** A tapered rod from one point to another. */
  rod(
    material: Material,
    from: Vector3,
    to: Vector3,
    startRadius: number,
    endRadius = startRadius,
  ) {
    const direction = to.clone().sub(from);
    const length = direction.length();
    const mesh = new Mesh(new CylinderGeometry(endRadius, startRadius, length, 10), material);
    mesh.position.copy(from).addScaledVector(direction, 0.5);
    mesh.quaternion.setFromUnitVectors(UP, direction.normalize());
    return mesh;
  }

  /** A cylinder from the shared one: radius, height, centred at a point. */
  can(material: Material, radius: number, height: number, x = 0, y = 0, z = 0) {
    const mesh = new Mesh(this.cylinder, material);
    mesh.scale.set(radius, height, radius);
    mesh.position.set(x, y, z);
    return mesh;
  }

  dispose() {
    for (const geometry of this.owned) geometry.dispose();
    for (const material of this.materials.values()) material.dispose();
    this.materials.clear();
    for (const geometry of this.baked.values()) geometry.dispose();
    this.baked.clear();
    for (const { label, material } of this.labels.values()) {
      label.texture.dispose();
      material.dispose();
    }
    this.labels.clear();
    this.painted.dispose();
  }
}
