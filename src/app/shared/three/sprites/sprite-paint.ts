import { type Material, Mesh, MeshStandardMaterial, SphereGeometry } from 'three';

export function paint(
  color: string,
  extra: Partial<ConstructorParameters<typeof MeshStandardMaterial>[0]> = {},
) {
  return new MeshStandardMaterial({ color, roughness: 0.55, ...extra });
}

export function ball(
  material: Material,
  r: number,
  x: number,
  y: number,
  z: number,
  scale: readonly [number, number, number] = [1, 1, 1],
) {
  const mesh = new Mesh(new SphereGeometry(r, 22, 16), material);
  mesh.position.set(x, y, z);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.castShadow = true;
  return mesh;
}
