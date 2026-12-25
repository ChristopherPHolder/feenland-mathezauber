import { InstancedMesh, Matrix4, Mesh, Vector3 } from 'three';
import { landAt, ScalesLand } from './scales-land';

describe("the valley round Bramble's kitchen", () => {
  it('is flat where he cooks and rises behind him', () => {
    expect(landAt(0, 0)).toBe(0);
    expect(landAt(3, 2)).toBe(0);
    expect(landAt(0, -31)).toBeGreaterThan(5);
  });

  it('goes on past both sides of the kitchen, and keeps its trees off the yard', () => {
    const land = new ScalesLand();
    const xs: number[] = [];
    land.root.traverse((one) => {
      if (!(one instanceof InstancedMesh) || one.count > 40) return;
      const at = new Matrix4();
      const spot = new Vector3();
      for (let n = 0; n < one.count; n++) {
        one.getMatrixAt(n, at);
        spot.setFromMatrixPosition(at);
        xs.push(spot.x);
        expect(Math.hypot(spot.x, spot.z)).toBeGreaterThan(8);
      }
    });
    expect(Math.min(...xs)).toBeLessThan(-20);
    expect(Math.max(...xs)).toBeGreaterThan(20);
    land.dispose();
  });

  it('is cheap to draw: few objects, for an old iPad', () => {
    const land = new ScalesLand();
    let objects = 0;
    let triangles = 0;
    land.root.traverse((one) => {
      if (!(one instanceof Mesh)) return;
      objects++;
      const { index, attributes } = one.geometry;
      const count = (index ?? attributes['position']).count / 3;
      triangles += count * (one instanceof InstancedMesh ? one.count : 1);
    });
    expect(objects).toBeLessThan(22);
    expect(triangles).toBeLessThan(60_000);
    land.dispose();
  });
});
