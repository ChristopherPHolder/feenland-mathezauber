import { BufferGeometry, Material, Matrix4, Mesh, MeshStandardMaterial, Object3D } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** One key per look, so meshes painted alike with separate materials can share one. */
function look(material: Material): string {
  if (!(material instanceof MeshStandardMaterial) || material.map || material.emissiveMap)
    return material.uuid;
  return [
    material.color.getHexString(),
    material.emissive.getHexString(),
    material.emissiveIntensity,
    material.roughness,
    material.metalness,
    material.side,
    material.transparent,
    material.opacity,
  ].join('|');
}

const relative = new Matrix4();
const inverse = new Matrix4();

/**
 * Bakes the meshes that never move on their own into one mesh per look, so a model built from
 * many soft shapes costs a handful of draw calls instead of a hundred.
 *
 * `moving` lists the parts that animate (a head, wing hinges, tail links, eyes, flickering
 * flames): each moving group keeps its own merged meshes, so it still turns as one, and a
 * moving mesh stays as it is. Mirrored meshes are left alone, since baking a mirror flips
 * their faces inside out.
 */
export function mergeStatic(root: Object3D, moving: ReadonlySet<Object3D> = new Set()) {
  root.updateMatrixWorld(true);
  const seen = new Set<Material>();
  root.traverse((object) => {
    if (object instanceof Mesh) seen.add(object.material as Material);
  });
  const containers = [root, ...[...moving].filter((object) => !(object instanceof Mesh))];
  for (const container of containers) mergeUnder(container, moving);
  // Free the materials only the merged-away meshes used.
  const used = new Set<Material>();
  root.traverse((object) => {
    if (object instanceof Mesh) used.add(object.material as Material);
  });
  for (const material of seen) if (!used.has(material)) material.dispose();
}

function mergeUnder(container: Object3D, moving: ReadonlySet<Object3D>) {
  const groups = new Map<string, Mesh[]>();
  const collect = (object: Object3D) => {
    for (const child of object.children) {
      if (moving.has(child)) continue;
      if (
        child instanceof Mesh &&
        !('isInstancedMesh' in child) &&
        !Array.isArray(child.material) &&
        child.matrixWorld.determinant() > 0
      ) {
        const geometry = child.geometry as BufferGeometry;
        const key = [
          look(child.material as Material),
          geometry.index ? 'i' : 'n',
          Object.keys(geometry.attributes).sort().join(','),
          child.castShadow,
          child.receiveShadow,
        ].join('#');
        const list = groups.get(key);
        if (list) list.push(child);
        else groups.set(key, [child]);
      }
      collect(child);
    }
  };
  collect(container);
  inverse.copy(container.matrixWorld).invert();
  for (const meshes of groups.values()) {
    if (meshes.length < 2) continue;
    const parts = meshes.map((mesh) => {
      relative.multiplyMatrices(inverse, mesh.matrixWorld);
      const part = (mesh.geometry as BufferGeometry).clone().applyMatrix4(relative);
      part.clearGroups();
      return part;
    });
    const geometry = mergeGeometries(parts);
    for (const part of parts) part.dispose();
    if (!geometry) continue;
    const first = meshes[0]!;
    const merged = new Mesh(geometry, first.material);
    merged.castShadow = first.castShadow;
    merged.receiveShadow = first.receiveShadow;
    container.add(merged);
    for (const mesh of meshes) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
  }
}
