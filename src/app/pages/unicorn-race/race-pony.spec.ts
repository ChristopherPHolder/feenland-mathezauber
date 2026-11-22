import { InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Object3D, Vector3 } from 'three';
import { describe, expect, it } from 'vite-plus/test';
import { LUMI } from './horse';
import { GALAXY_STARS, Pony } from './race-pony';

const STAR_COLOUR = 'fff6d8';

function isStar(object: Object3D): boolean {
  return (
    object instanceof Mesh &&
    object.material instanceof MeshBasicMaterial &&
    object.material.color.getHexString() === STAR_COLOUR
  );
}

function stars(pony: Pony): Mesh[] {
  const found: Mesh[] = [];
  pony.root.traverse((object) => {
    if (isStar(object)) found.push(object as Mesh);
  });
  return found;
}

describe('galaxy coat', () => {
  it('draws all its stars as one instanced mesh', () => {
    const found = stars(new Pony('player', null, { ...LUMI, coat: 'galaxy' }));
    expect(found).toHaveLength(1);
    const [mesh] = found;
    expect(mesh).toBeInstanceOf(InstancedMesh);
    expect((mesh as InstancedMesh).count).toBe(GALAXY_STARS);
  });

  it('scatters small stars over the barrel, the same on every horse', () => {
    const place = (pony: Pony) => {
      const mesh = stars(pony)[0] as InstancedMesh;
      const matrix = new Matrix4();
      const at = new Vector3();
      return Array.from({ length: mesh.count }, (_, index) => {
        mesh.getMatrixAt(index, matrix);
        at.setFromMatrixPosition(matrix);
        return { x: at.x, y: at.y, z: at.z, size: new Vector3().setFromMatrixScale(matrix).x };
      });
    };
    const first = place(new Pony('player', null, { ...LUMI, coat: 'galaxy' }));
    const second = place(new Pony('player', null, { ...LUMI, coat: 'galaxy', mane: 'glitter' }));
    expect(second).toEqual(first);
    for (const star of first) {
      expect(star.size).toBeGreaterThanOrEqual(0.012);
      expect(star.size).toBeLessThanOrEqual(0.026);
      // On the barrel: about a body's height off the ground, within its width.
      expect(star.y).toBeGreaterThan(0.8);
      expect(star.y).toBeLessThan(1.6);
      expect(Math.abs(star.x)).toBeLessThan(0.4);
    }
    // Spread round the body, not bunched on one side.
    expect(first.some((star) => star.x > 0.1)).toBe(true);
    expect(first.some((star) => star.x < -0.1)).toBe(true);
  });

  it('leaves other coats plain', () => {
    expect(stars(new Pony('player', null, LUMI))).toHaveLength(0);
  });
});
