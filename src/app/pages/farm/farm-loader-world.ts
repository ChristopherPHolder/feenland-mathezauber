import { Group, HemisphereLight, Mesh } from 'three';
import { made } from '../../shared/bits/bits-solid';
import { clamp01, easeOutBack } from '../../shared/three/motion';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { LOOK } from './farm-look';
import { beastBits, goodBits } from './farm-pictures';
import { buildStraw } from './farm-props';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** So many hens sit there, and one after the other lays an egg. */
export const HENS = 3;
const EVERY = 0.7;
/** One round: everybody has laid, everything lies there a moment, and then it starts again. */
export const ROUND = HENS * EVERY + 1.4;
/** How far a hen is up in the air at this moment, and how big her egg is. */
export function layAt(n: number, t: number): { readonly hop: number; readonly egg: number } {
  const now = (t % ROUND) - n * EVERY;
  const gone = clamp01(((t % ROUND) - (ROUND - 0.3)) / 0.3);
  return {
    hop: now > 0 && now < 0.45 ? Math.sin((now / 0.45) * Math.PI) : 0,
    egg: now > 0.2 ? easeOutBack(clamp01((now - 0.2) / 0.35)) * (1 - gone) : 0,
  };
}

/** The loading scene of The Growing Farm: three hens lay their eggs, one after the other. */
export class FarmLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly hens: { readonly hen: Mesh; readonly egg: Mesh }[] = [];

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill, kit } = this;
    sun.position.set(-4, 9, 6);
    sun.intensity = 1.9;
    fill.intensity = 0.5;
    for (let n = 0; n < HENS; n++) {
      const group = new Group();
      const straw = kit.bake(`straw ${n}`, () => buildStraw(kit, n));
      straw.scale.setScalar(1.25);
      const hen = made(kit, 'hen', () => beastBits('hen'));
      hen.scale.setScalar(0.26);
      hen.rotation.x = -0.25;
      const egg = made(kit, 'egg', () => goodBits('egg'));
      egg.position.set(0.3, 0.17, 0.5);
      group.add(straw, hen, egg);
      group.position.x = (n - (HENS - 1) / 2) * 1.35;
      this.hens.push({ hen, egg });
      scene.add(group);
    }
    scene.add(new HemisphereLight('#fff8e6', LOOK.grass, 1.6));
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.9) / 4.4, (floor - height * 0.05) / 2.6);
    const far = height / 2 / (room * half);
    camera.position.set(0, far * 0.5, far * 0.86);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, 0, height / 2 + room * 0.95 - floor, width, height);
  }

  protected update(_: number, t: number) {
    this.hens.forEach(({ hen, egg }, n) => {
      const { hop, egg: size } = this.calm ? { hop: 0, egg: 1 } : layAt(n, t);
      hen.position.y = hop * 0.36;
      hen.rotation.z = Math.sin(hop * Math.PI * 2) * 0.12;
      hen.rotation.y = this.calm ? 0 : Math.sin(t * 1.3 + n) * 0.2;
      egg.scale.setScalar(Math.max(0.001, size * 0.42));
      egg.rotation.y = size * 5;
    });
  }

  override dispose() {
    super.dispose();
    this.kit.dispose();
  }
}
