import { Group, Mesh } from 'three';
import { describe, expect, it, vi } from 'vite-plus/test';
import { WILD } from './pasture-dragons';
import { Dweller } from './pasture-dweller';

describe('a dragon on the hill', () => {
  it('leaves nothing on the graphics card when the next one comes', () => {
    const hill = new Group();
    const dweller = new Dweller(WILD[0], 0);
    hill.add(dweller.root);
    const freed = vi.fn();
    const shapes = new Set<unknown>();
    dweller.root.traverse((part) => {
      if (!(part instanceof Mesh) || shapes.has(part.geometry)) return;
      shapes.add(part.geometry);
      part.geometry.addEventListener('dispose', () => freed(part.geometry));
    });
    dweller.dispose();
    expect(hill.children).toHaveLength(0);
    expect(shapes.size).toBeGreaterThan(3);
    expect(new Set(freed.mock.calls.map(([shape]) => shape))).toEqual(shapes);
  });
});
