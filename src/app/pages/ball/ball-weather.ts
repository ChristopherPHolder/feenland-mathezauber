import {
  type BufferGeometry,
  Color,
  type Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
} from 'three';
import { made } from '../../shared/bits/bits-solid';
import { approach, clamp01, smooth } from '../../shared/three/motion';
import type { Kit } from '../../shared/three/toy-kit';
import { cloudFront, lightLeft, LIGHTS, lightSpots } from './ball-cloud-way';
import type { BallLayout, Spot } from './ball-layout';
import { GLOW_WORM } from './ball-looks';
import { cloudBits } from './ball-things';

/** It stays over the moon for a moment, and then the wind takes it on to the right. */
const STAYS = 0.6;
const PASSES = 2;

/** The cloud over the moon, and the lights in the garden that go out as it comes. */
export class NightWeather {
  /** How much of the moonlight is gone, 0 to 1. */
  dark = 0;
  private readonly cloud: Mesh;
  private readonly lights: InstancedMesh<BufferGeometry, MeshBasicMaterial>;
  private readonly one = new Object3D();
  private spots: readonly Spot[] = [];
  private front = Number.NaN;
  private away = 0;

  constructor(
    kit: Kit,
    night: Group,
    halo: BufferGeometry,
    shine: MeshBasicMaterial,
    private readonly z: { readonly cloud: number; readonly lights: number },
  ) {
    this.cloud = made(kit, 'cloud', () => cloudBits);
    // The moon shines on it: it is as light as the moon itself.
    this.cloud.material = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    shine.color = new Color(GLOW_WORM);
    this.lights = new InstancedMesh(halo, shine, LIGHTS);
    this.lights.frustumCulled = false;
    night.add(this.cloud, this.lights);
  }
  settle(at: BallLayout) {
    this.spots = lightSpots(at);
    this.away = cloudFront(null, at);
    this.front = Number.NaN;
  }
  /** `since` the time was up last. */
  update(near: number | null, since: number, at: BallLayout, dt: number, t: number, calm: boolean) {
    const { cloud, lights, one, spots } = this;
    const passes = since < PASSES && near === null && !calm;
    if (passes) {
      const right = (at.width - at.cx) / at.cell + 5;
      const over = cloudFront(1, at);
      const way = clamp01((since - STAYS) / (PASSES - STAYS));
      cloud.position.x = over + (right - over) * way * way;
      this.front = this.away;
      this.dark = 1 - smooth(clamp01(way * 2.2));
    } else {
      const goal = cloudFront(near, at);
      if (Number.isNaN(this.front) || calm) this.front = goal;
      // From beyond the edge it hurries to its place; blown away it is quick.
      this.front = approach(this.front, goal, near === null ? 2.6 : 4, dt);
      cloud.position.x = this.front;
      this.dark = calm ? (near ?? 0) : approach(this.dark, near ?? 0, 4, dt);
    }
    cloud.visible = passes || cloud.position.x > this.away + 0.02;
    cloud.position.y = calm ? 0 : Math.sin(t * 0.7) * 0.04;
    cloud.position.z = this.z.cloud;
    const out = passes ? this.dark : near;
    spots.forEach(({ x, y }, n) => {
      const twinkle = calm ? 1 : 0.9 + Math.sin(t * 2.3 + n * 1.9) * 0.14;
      one.position.set(x, -y + (calm ? 0 : Math.sin(t * 1.1 + n) * 0.03), this.z.lights);
      one.scale.setScalar(Math.max(0.0001, lightLeft(n, out) * twinkle * 0.19));
      one.updateMatrix();
      lights.setMatrixAt(n, one.matrix);
    });
    lights.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    (this.cloud.material as MeshBasicMaterial).dispose();
    this.lights.dispose();
  }
}
