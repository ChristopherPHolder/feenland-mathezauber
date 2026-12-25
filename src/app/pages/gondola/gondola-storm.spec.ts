import {
  AmbientLight,
  DirectionalLight,
  Fog,
  type InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Scene,
  Vector3,
} from 'three';
import { describe, expect, it } from 'vite-plus/test';
import { ParticleSystem } from '../../shared/three/particles';
import { Cabin, Kit } from './gondola-models';
import { GondolaStorm } from './gondola-storm';

function mountain(calm = false) {
  const kit = new Kit();
  const scene = new Scene();
  scene.fog = new Fog('#e2f0fc', 26, 88);
  const sun = new DirectionalLight('#ffffff', 2.6);
  const sky = new MeshBasicMaterial();
  const fx = new ParticleSystem({ capacity: 200 });
  const storm = new GondolaStorm(kit, scene, sun, new AmbientLight(), sky, fx);
  let t = 0;
  const go = (seconds: number, share: number, solved = false) => {
    for (const end = t + seconds; t < end; t += 1 / 30) {
      storm.update(1 / 30, t, calm, { share, over: share >= 1, solved });
      fx.update(1 / 30);
    }
  };
  const [cloud, roofLoad, , drifts, icicles] = storm.root.children;
  return {
    kit,
    storm,
    sun,
    sky,
    fx,
    go,
    cloud: cloud as InstancedMesh,
    roofLoad: roofLoad!,
    drifts: drifts as InstancedMesh,
    icicles: icicles!,
  };
}

describe('the snowstorm over the gondola', () => {
  it.each([false, true])('comes, stays until the turn is right, and clears (calm: %s)', (calm) => {
    const { storm, sun, sky, fx, go, roofLoad, icicles } = mountain(calm);
    go(3, 0.6);
    const snow = roofLoad.scale.x;
    expect(storm.root.visible).toBe(true);
    expect([icicles.visible, storm.cold, storm.gusts]).toEqual([false, 0, 0]);
    go(2, 0.97);
    expect(storm.gusts > 0.8).toBe(!calm);
    go(4, 1);
    expect(roofLoad.scale.x).toBeGreaterThan(snow);
    expect([icicles.visible, storm.cold > 0.99]).toEqual([true, true]);
    // Grey, but the bunnies can still be counted.
    expect(sun.intensity).toBeGreaterThan(1);
    expect(fx.live > 0).toBe(!calm);
    go(8, 1, true);
    expect([storm.root.visible, icicles.visible, storm.cold < 0.01]).toEqual([false, false, true]);
    expect(sun.intensity).toBeCloseTo(2.6, 1);
    expect(sky.color.r).toBeCloseTo(1, 1);
  });

  it('is not there without a pace', () => {
    const { storm, sun, sky, fx, go } = mountain();
    go(3, 0);
    go(1, 0, true);
    expect([
      storm.root.visible,
      storm.gusts,
      Math.abs(storm.lean(1, 2)),
      Math.abs(storm.jump(1)),
    ]).toEqual([false, 0, 0, 0]);
    expect([sun.intensity, sky.color.getHexString(), fx.live]).toEqual([2.6, 'ffffff', 0]);
  });

  it('keeps behind the cabins on the cable, and off the spots where bunnies stand', () => {
    const { go, cloud, drifts } = mountain();
    go(4, 1);
    const matrix = new Matrix4();
    const at = new Vector3();
    for (let nr = 0; nr < cloud.count; nr++) {
      cloud.getMatrixAt(nr, matrix);
      const size = new Vector3().setFromMatrixScale(matrix);
      at.setFromMatrixPosition(matrix);
      expect(at.y - size.y).toBeGreaterThan(7.4);
      expect(at.z + size.z).toBeLessThan(-6);
    }
    for (let nr = 0; nr < drifts.count; nr++) {
      drifts.getMatrixAt(nr, matrix);
      expect(at.setFromMatrixPosition(matrix).z).toBeLessThan(-1.5);
    }
  });

  it('moves its snow to the cabin of the turn', () => {
    const { kit, storm, go } = mountain();
    const [first, second] = ['#e0457b', '#3d8fe0'].map((color) => new Cabin(kit, { color }));
    storm.settleOn(first);
    go(2, 0.9);
    const parts = second!.body.children.length;
    storm.settleOn(second);
    expect(second!.body.children).toHaveLength(parts + 1);
    storm.settleOn(undefined);
    expect(second!.body.children).toHaveLength(parts);
  });
});
