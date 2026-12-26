import { InstancedMesh, Object3D } from 'three';
import { made } from '../../shared/bits/bits-solid';
import { approach } from '../../shared/three/motion';
import type { Kit } from '../../shared/three/toy-kit';
import { biteBits } from './popup-bits';
import { biteAt, BITES, biteSize, bitten, type PopupLayout, RIM_TOP } from './popup-layout';

/** What the worm has nibbled out of the upper edge of the book, one bite after the other. */
export class WormBites {
  readonly mesh: InstancedMesh;
  private readonly sizes = Array.from({ length: BITES }, () => 0);
  private readonly one = new Object3D();
  private up = 0;

  constructor(kit: Kit) {
    const { geometry, material } = made(kit, 'bite', () => biteBits);
    this.mesh = new InstancedMesh(geometry, material, BITES);
    this.mesh.frustumCulled = false;
  }
  settle({ back }: PopupLayout) {
    this.up = back + RIM_TOP;
  }
  /** `crawl`: how far the worm is; null: there is none, and the book is whole again. */
  update(crawl: number | null, dt: number, calm: boolean) {
    const { mesh, one, sizes } = this;
    const count = crawl === null ? 0 : bitten(crawl);
    mesh.visible = count > 0 || sizes[0]! > 0.02;
    if (!mesh.visible) return;
    for (let n = 0; n < BITES; n++) {
      const goal = n < count ? 1 : 0;
      sizes[n] = calm ? goal : approach(sizes[n]!, goal, 9, dt);
      one.position.set(biteAt(n), this.up, 0.02);
      one.scale.setScalar(Math.max(0.0001, sizes[n]! * biteSize(n)));
      one.updateMatrix();
      mesh.setMatrixAt(n, one.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    this.mesh.dispose();
  }
}
