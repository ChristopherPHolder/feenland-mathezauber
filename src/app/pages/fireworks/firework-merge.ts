import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Bakes the meshes that hang directly off `root` (and meshes nested inside them) into one mesh
 * per material, so a character drawn from many little parts costs a few draw calls. Child
 * groups are left alone: they are the parts that move (a head, an arm, a tail) and get merged
 * on their own. Sprites and lights are kept as they are. Returns the parts' old geometries, for
 * the caller to free once every model is merged (several models may share one).
 */
export function mergeByMaterial(root: Object3D) {
  const byMaterial = new Map<Material, BufferGeometry[]>();
  const order: Material[] = [];
  const meshes: Mesh[] = [];
  const local = new Matrix4();

  const collect = (object: Object3D, parent: Matrix4) => {
    object.updateMatrix();
    const matrix = new Matrix4().multiplyMatrices(parent, object.matrix);
    if (object instanceof Mesh && !Array.isArray(object.material)) {
      const material = object.material as Material;
      const geometry = (object.geometry as BufferGeometry).clone().applyMatrix4(matrix);
      // Indexed and non-indexed parts cannot merge; make them all non-indexed.
      const flat = geometry.index ? geometry.toNonIndexed() : geometry;
      if (flat !== geometry) geometry.dispose();
      for (const name of Object.keys(flat.attributes))
        if (name !== 'position' && name !== 'normal' && name !== 'uv') flat.deleteAttribute(name);
      if (!byMaterial.has(material)) {
        byMaterial.set(material, []);
        order.push(material);
      }
      byMaterial.get(material)!.push(flat);
      meshes.push(object);
      for (const child of object.children) if (child instanceof Mesh) collect(child, matrix);
    }
  };
  for (const child of [...root.children])
    if (child instanceof Mesh) collect(child, local.identity());

  const used = new Set<BufferGeometry>();
  for (const mesh of meshes) {
    used.add(mesh.geometry as BufferGeometry);
    mesh.removeFromParent();
  }
  for (const material of order) {
    const parts = byMaterial.get(material)!;
    const merged = mergeGeometries(parts, false);
    for (const part of parts) part.dispose();
    if (merged) root.add(new Mesh(merged, material));
  }
  return used;
}

/**
 * Bakes the still meshes that hang directly off `root` into one mesh whatever their colours: each
 * part's colour goes into its corners, `gain` times as bright to stand in for a glow of its own.
 * For a crowd, where a draw call per colour and guest would add up. `material` needs
 * `vertexColors`.
 */
export function mergeByColour(root: Object3D, material: Material, gain = 1) {
  const parts: BufferGeometry[] = [];
  const old = new Set<BufferGeometry>();
  const color = new Color();
  for (const mesh of [...root.children]) {
    if (!(mesh instanceof Mesh)) continue;
    const from = mesh.material as MeshStandardMaterial | MeshBasicMaterial;
    const shape = mesh.geometry as BufferGeometry;
    mesh.updateMatrix();
    const flat = shape.index ? shape.toNonIndexed() : shape.clone();
    flat.applyMatrix4(mesh.matrix);
    for (const name of Object.keys(flat.attributes))
      if (name !== 'position' && name !== 'normal') flat.deleteAttribute(name);
    color.copy(from.color).multiplyScalar(gain);
    const count = flat.getAttribute('position').count;
    const paint = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) color.toArray(paint, i * 3);
    flat.setAttribute('color', new BufferAttribute(paint, 3));
    parts.push(flat);
    old.add(shape);
    mesh.removeFromParent();
    from.dispose();
  }
  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  if (merged) root.add(new Mesh(merged, material));
  return old;
}
