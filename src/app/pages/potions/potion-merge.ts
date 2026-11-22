import { BufferGeometry, Material, Mesh, Object3D } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Bakes the meshes that are direct children of `parent` and never move on their own into one
 * mesh per material, so a cauldron or an owl made of many parts costs a few draw calls instead
 * of dozens. The parts' own geometries are freed; children that are not meshes stay as they are.
 */
export function mergeStatic(parent: Object3D) {
  const groups = new Map<Material, Mesh[]>();
  for (const child of parent.children) {
    if (!(child instanceof Mesh) || child.children.length || Array.isArray(child.material))
      continue;
    const list = groups.get(child.material) ?? [];
    list.push(child);
    groups.set(child.material, list);
  }
  const freed = new Set<BufferGeometry>();
  for (const [material, meshes] of groups) {
    if (meshes.length < 2) continue;
    const parts = meshes.map((mesh) => {
      mesh.updateMatrix();
      const part = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      part.deleteAttribute('uv1');
      return part.applyMatrix4(mesh.matrix);
    });
    const shared = new Set(parts.flatMap((part) => Object.keys(part.attributes)));
    // Every part needs the same attributes to merge; drop the ones some lack.
    for (const name of shared) {
      if (parts.some((part) => !part.attributes[name])) {
        for (const part of parts) part.deleteAttribute(name);
      }
    }
    const merged = mergeGeometries(parts);
    for (const part of parts) part.dispose();
    if (!merged) continue;
    const mesh = new Mesh(merged, material);
    mesh.castShadow = meshes.some((part) => part.castShadow);
    mesh.receiveShadow = meshes.some((part) => part.receiveShadow);
    for (const part of meshes) {
      parent.remove(part);
      freed.add(part.geometry);
    }
    parent.add(mesh);
  }
  for (const geometry of freed) geometry.dispose();
}
