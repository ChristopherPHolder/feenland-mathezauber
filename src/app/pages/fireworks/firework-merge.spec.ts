import { BoxGeometry, Color, Group, Mesh, MeshStandardMaterial } from 'three';
import { describe, expect, it } from 'vite-plus/test';
import { mergeByColour } from './firework-merge';

describe('baking a crowd', () => {
  it('makes one mesh of parts in different colours, and leaves the moving groups alone', () => {
    const root = new Group();
    const arm = new Group();
    const red = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: '#f00' }));
    const blue = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: '#00f' }));
    blue.position.x = 5;
    root.add(red, blue, arm);
    const old = mergeByColour(root, new MeshStandardMaterial({ vertexColors: true }), 0.5);
    expect(old.size).toBe(2);
    expect(root.children).toHaveLength(2);
    expect(root.children).toContain(arm);
    const baked = root.children.find((child) => child instanceof Mesh) as Mesh<BoxGeometry>;
    const color = baked.geometry.getAttribute('color');
    expect(color.count).toBe(72);
    expect(new Color(color.getX(0), color.getY(0), color.getZ(0)).r).toBeCloseTo(0.5);
    expect(color.getZ(71)).toBeCloseTo(0.5);
    baked.geometry.computeBoundingBox();
    expect(baked.geometry.boundingBox!.max.x).toBeCloseTo(5.5);
  });
});
