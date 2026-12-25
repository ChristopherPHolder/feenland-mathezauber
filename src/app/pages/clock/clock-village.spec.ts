import { InstancedMesh, Mesh } from 'three';
import { ClockVillage, ground } from './clock-village';

describe('the village under the clock tower', () => {
  it('has hills on both sides of the tower, past the edges of a wide screen', () => {
    for (const x of [-30, -15, 15, 30]) expect(ground(x, -14.5)).toBeGreaterThan(-9);
  });

  it('has a window in every house, and each can glow by itself', () => {
    const village = new ClockVillage();
    expect(village.panes.length).toBeGreaterThan(12);
    expect(new Set(village.windows).size).toBe(village.panes.length);
    village.dispose();
  });

  it('is cheap to draw: few objects, for an old iPad', () => {
    const village = new ClockVillage();
    let objects = 0;
    let triangles = 0;
    village.root.traverse((one) => {
      if (!(one instanceof Mesh)) return;
      objects++;
      const { index, attributes } = one.geometry;
      const count = (index ?? attributes['position']).count / 3;
      triangles += count * (one instanceof InstancedMesh ? one.count : 1);
    });
    expect(objects).toBeLessThan(36);
    expect(triangles).toBeLessThan(60_000);
    village.dispose();
  });
});
