import { Mesh, MeshLambertMaterial } from 'three';
import { describe, expect, it, vi } from 'vite-plus/test';

// jsdom has no canvas paths; the module draws its heart textures with one.
vi.stubGlobal('Path2D', class {});
const { buildTree } = await import('./castle-models');

/** The colours of a round tree's three clumps of leaves (the first mesh is the trunk). */
function leaves(seed: number): number[] {
  return buildTree('round', seed)
    .children.slice(1)
    .map((clump) => ((clump as Mesh).material as MeshLambertMaterial).color.getHex());
}

describe('Castle trees', () => {
  it('gives the trees left of the castle, with negative seeds, green leaves too', () => {
    const greens = new Set([0, 1, 2, 3].flatMap(leaves));
    for (let seed = -20; seed < 0; seed++) {
      for (const colour of leaves(seed)) expect(greens).toContain(colour);
    }
  });
});
