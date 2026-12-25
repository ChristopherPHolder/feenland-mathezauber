import { Group, HemisphereLight, Mesh } from 'three';
import { made, solid } from '../../shared/bits/bits-solid';
import { roundRect } from '../../shared/three/heap';
import { clamp01, easeOutBack, smooth } from '../../shared/three/motion';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { landOf } from './popup-lands';
import { COVER, PAPER } from './popup-looks';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** From one page to the next. */
export const PAGE_SECONDS = 2.1;
const SHOWN = [1, 3, 13, 12, 9, 7];
const [WIDE, HIGH, DEEP] = [10, 5.2, 4.4];

/** A page at this share of its time: how far it is turned, and how far its landscape stands up. */
export function pageAt(share: number): { turn: number; stands: number } {
  return {
    turn: smooth(clamp01(share / 0.3)),
    stands:
      share < 0.88
        ? easeOutBack(clamp01((share - 0.27) / 0.3))
        : 1 - smooth(clamp01((share - 0.88) / 0.12)),
  };
}

/**
 * The loading scene of The Pop-up Book: page after page is turned, and every time another landscape
 * stands up. Under calm motion the book is open at its first page.
 */
export class PopupLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly body = new Group();
  private readonly leaf = new Group();
  private readonly lands: readonly Group[];

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill, body, leaf, kit } = this;
    sun.position.set(-5, 9, 10);
    sun.intensity = 2;
    fill.intensity = 0.8;
    const slab = (color: string, w: number, h: number, thick: number) =>
      new Mesh(solid(roundRect(w, h, 0.14), thick, 0.03), kit.mat(color));
    // The back page stands and leans a little, the front page lies before it.
    const back = new Group();
    back.rotation.x = -0.32;
    const behind = slab(COVER.cloth, WIDE + 0.7, HIGH + 0.4, 0.2);
    behind.position.set(0, HIGH / 2, -0.4);
    const paper = slab('#cfeaf7', WIDE, HIGH, 0.2);
    paper.position.set(0, HIGH / 2, -0.2);
    back.add(behind, paper);
    const under = slab(COVER.cloth, WIDE + 0.7, DEEP + 0.4, 0.2);
    under.position.set(0, -0.4, DEEP / 2);
    const front = slab(PAPER.page, WIDE, DEEP, 0.2);
    front.position.set(0, -0.2, DEEP / 2);
    for (const one of [under, front]) one.rotation.x = -Math.PI / 2;
    this.lands = SHOWN.map((land) => {
      const all = new Group();
      landOf(land).layers.forEach((bits, n) => {
        const layer = made(kit, `land ${land} ${n}`, () => bits, true);
        layer.position.z = 0.25 + n * 0.5;
        all.add(layer);
      });
      back.add(all);
      return all;
    });
    const page = slab(PAPER.edge, WIDE, DEEP - 0.1, 0.06);
    page.position.y = DEEP / 2;
    leaf.add(page);
    leaf.position.z = 0.1;
    body.add(back, under, front, leaf);
    body.position.y = -1.6;
    scene.add(new HemisphereLight('#ffffff', '#f3dcc0', 1.9), body);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.84) / 12.6, (floor - height * 0.05) / 8.6);
    const far = height / 2 / (room * half);
    camera.position.set(0, far * 0.42, far * 0.91);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, 0, height / 2 + room * 3.7 - floor, width, height);
  }

  protected update(_: number, t: number) {
    const { calm, leaf, lands } = this;
    const now = calm ? 0 : Math.floor(t / PAGE_SECONDS);
    const { turn, stands } = pageAt(calm ? 0.7 : (t / PAGE_SECONDS) % 1);
    lands.forEach((land, n) => {
      land.visible = n === now % lands.length && stands > 0;
      const up = Math.max(0.001, stands);
      land.scale.set(1, up, up);
    });
    // From lying in front to leaning on the back page.
    leaf.rotation.x = Math.PI / 2 - turn * (Math.PI / 2 + 0.32);
    leaf.visible = turn < 1;
  }

  override dispose() {
    super.dispose();
    this.kit.dispose();
  }
}
