import { describe, expect, it } from 'vite-plus/test';
import { Mesh } from 'three';
import { pathPoint } from './meadow-frame';
import { MeadowScenery } from './meadow-scenery';

describe('the valley round the meadow', () => {
  it('is baked into a handful of draws', () => {
    const scenery = new MeadowScenery();
    let meshes = 0;
    let triangles = 0;
    scenery.root.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      meshes++;
      const { index, attributes } = object.geometry;
      triangles += (index?.count ?? attributes['position'].count) / 3;
    });
    expect(meshes).toBeLessThan(24);
    expect(triangles).toBeLessThan(100_000);
    scenery.dispose();
  });

  it('turns the sails only when motion is welcome', () => {
    const scenery = new MeadowScenery();
    const sails = () =>
      scenery.root.children.map(({ rotation }) => rotation.z).find((z) => z !== 0) ?? 0;
    scenery.update(4, true);
    expect(sails()).toBeCloseTo(0);
    scenery.update(4, false);
    expect(sails()).not.toBeCloseTo(0);
    scenery.dispose();
  });

  it('lets the path run on past both ends of the walk', () => {
    expect(pathPoint(-0.5).x).toBeLessThan(pathPoint(-0.1).x);
    expect(pathPoint(1.5).x).toBeGreaterThan(pathPoint(1.1).x);
  });
});
