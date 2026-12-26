import { Group, HemisphereLight, type Mesh } from 'three';
import { made } from '../../shared/bits/bits-solid';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { edgeBits } from './picky-bits';
import { CLOTH } from './picky-looks';
import { thingMesh } from './picky-models';
import { MonsterModel } from './picky-monster';
import type { ThingId } from './picky-things';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** From one bite to the next. */
export const BITE_SECONDS = 1.7;
const MENU: readonly ThingId[] = ['banana', 'drum', 'strawberry', 'boots', 'globe', 'candle'];
/** Its mouth, and where the next one waits. */
const MOUTH = { x: 0, y: 0.78 } as const;
const PLATE = { x: 1.62, y: -0.1 } as const;

/** Where a bite is at this share of its time: it waits, flies in a bow, and is gone. */
export function gulpAt(share: number): { x: number; y: number; size: number } {
  const s = Math.max(0, Math.min(1, (share - 0.3) / 0.34));
  const ease = s * s * (3 - 2 * s);
  const pops = Math.min(1, share / 0.16);
  return {
    x: PLATE.x + (MOUTH.x - PLATE.x) * ease,
    y: PLATE.y + (MOUTH.y - PLATE.y) * ease + Math.sin(ease * Math.PI) * 0.75,
    size: s >= 1 ? 0 : pops * (1 - Math.max(0, s - 0.7) * 1.6),
  };
}

/**
 * The loading scene of The Picky Monsters: a hungry one gulps down one thing after the other.
 * Under calm motion it looks at its plate.
 */
export class PickyLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly body = new Group();
  private readonly guest = new MonsterModel(this.kit, 0, this.kit.painted);
  private readonly menu: readonly Mesh[] = MENU.map((id) => thingMesh(this.kit, id));

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill, body, kit, guest } = this;
    sun.position.set(-5, 9, 10);
    sun.intensity = 2;
    fill.intensity = 0.8;
    guest.root.position.z = -0.8;
    guest.hands.position.z = 0.1;
    const table = kit.bake('loader table', () => {
      const into = new Group();
      into.add(kit.blob(kit.mat(CLOTH.base), 2.5, 0.42, 0.5, 0, -0.42, -0.3));
      return into;
    });
    body.add(guest.root, guest.hands, table, ...this.menu);
    for (const n of [-1, 0]) {
      const edge = made(kit, 'edge', () => edgeBits);
      edge.position.set(n * 2, 0, 0);
      body.add(edge);
    }
    scene.add(new HemisphereLight('#ffffff', '#f3dcc0', 1.9), body);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.82) / 4.8, (floor - height * 0.06) / 3.3);
    const far = height / 2 / (room * half);
    camera.position.set(0, far * 0.06, far);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, 0, height / 2 + room * 0.9 - floor, width, height);
  }

  protected update(_: number, t: number) {
    const { calm, guest } = this;
    const now = calm ? 0 : Math.floor(t / BITE_SECONDS);
    const share = calm ? 0.2 : (t / BITE_SECONDS) % 1;
    this.menu.forEach((thing, n) => {
      const { x, y, size } = gulpAt(share);
      thing.visible = n === now % this.menu.length && size > 0;
      thing.scale.setScalar(Math.max(0.001, size * 0.8));
      thing.position.set(x, y, 0.7);
      thing.rotation.z = (PLATE.x - x) * 0.8;
    });
    if (share > 0.64) guest.shows('glad', 'chew');
    else guest.shows('open', share > 0.3 ? 'open' : 'smile');
    guest.looksAt(1 - Math.max(0, share - 0.3) * 2, share < 0.4 ? 0.8 : 0);
    guest.chews(share > 0.64 && !calm ? Math.max(0, Math.sin(t * 22)) : 0);
    guest.root.scale.setScalar(calm ? 1 : 1 + Math.sin(t * 2.4) * 0.012);
  }

  override dispose() {
    super.dispose();
    this.kit.dispose();
  }
}
