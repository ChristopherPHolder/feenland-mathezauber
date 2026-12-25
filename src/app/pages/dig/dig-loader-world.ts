import { HemisphereLight, Group, type Mesh } from 'three';
import { easeOutBack, smooth } from '../../shared/three/motion';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { box } from '../../shared/bits/bits';
import { solids } from '../../shared/bits/bits-solid';
import { SAND, WALL } from './dig-looks';
import { KatModel } from './dig-models';
import { GLAZES } from './dig-pictures';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** The brush goes over four stones, they shine for a moment, and the wind covers them again. */
export const SWEEP_SECONDS = 4.6;
export const STONES = 4;
const FIRST = 0.08;
const EACH = 0.12;
const COVERS = 0.84;

/** How much sand is left on every stone, from 1 to 0. */
export function sweepAt(t: number): readonly number[] {
  const share = (((t / SWEEP_SECONDS) % 1) + 1) % 1;
  return Array.from({ length: STONES }, (_, n) => {
    if (share > COVERS) return smooth((share - COVERS) / (1 - COVERS));
    return 1 - smooth((share - FIRST - n * EACH) / 0.07);
  });
}

/**
 * The loading scene of The Meerkat Dig: a meerkat brushes the sand off four stones, throws its arms
 * up, and the wind covers them again. Under calm motion the stones lie free.
 */
export class DigLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly kat = new KatModel(this.kit, 0);
  private readonly body = new Group();
  private readonly crusts: readonly Mesh[];

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill, body, kat, kit } = this;
    sun.position.set(-4, 8, 9);
    sun.intensity = 2;
    fill.intensity = 0.8;
    const glazes = [GLAZES.r, GLAZES.y, GLAZES.g, GLAZES.b];
    const wall = kit.bake('loader wall', () =>
      solids(kit, [
        box(WALL.stone, 0, 0, STONES + 0.7, 1.7, { r: 0.24, z: -0.4, deep: 0.4 }),
        ...glazes.map((color, n) =>
          box(color, n - (STONES - 1) / 2, 0, 0.86, 0.86, { r: 0.14, deep: 0.16 }),
        ),
      ]),
    );
    wall.position.set(0, -0.15, 0);
    this.crusts = glazes.map((_, n) => {
      const crust = kit.bake('loader sand', () =>
        solids(kit, [box(SAND.base, 0, 0, 0.98, 0.98, { r: 0.22, z: 0.02, deep: 0.3 })]),
      );
      crust.position.set(n - (STONES - 1) / 2, -0.15, 0);
      return crust;
    });
    // It looks over the wall.
    kat.root.position.set(0, 0.35, -0.9);
    kat.root.scale.setScalar(1.35);
    body.add(wall, kat.root, ...this.crusts);
    scene.add(new HemisphereLight('#fff6e4', '#b07a48', 1.5), body);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.8) / 5.4, (floor - height * 0.06) / 4.9);
    camera.position.set(0, 0, height / 2 / (room * half));
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, 0, height / 2 + room * 1.25 - floor, width, height);
  }

  protected update(_: number, t: number) {
    const { calm, kat, crusts, body } = this;
    const left = calm ? crusts.map(() => 0) : sweepAt(t);
    crusts.forEach((crust, n) => {
      const share = left[n]!;
      crust.visible = share > 0.01;
      crust.scale.setScalar(Math.max(0.01, share));
      crust.position.y = -0.15 - (1 - share) * 0.7;
    });
    const free = left.filter((share) => share < 0.5).length;
    const glad = free === STONES;
    kat.face(glad ? 'cheer' : 'watch');
    const [arm, other] = kat.arms;
    const up = glad ? easeOutBack(1) * (calm ? 1 : 0.92 + Math.sin(t * 12) * 0.08) : 0;
    arm.rotation.z = glad ? -2.6 * up : Math.sin(t * 20) * 0.35 - 0.5;
    other.rotation.z = glad ? 2.6 * up : 0.5 - Math.sin(t * 20) * 0.35;
    kat.head.rotation.y = glad || calm ? 0 : ((free - 1.5) / STONES) * 0.8;
    body.rotation.y = calm ? -0.12 : Math.sin(t * 0.7) * 0.18;
  }

  override dispose() {
    super.dispose();
    this.kit.dispose();
  }
}
