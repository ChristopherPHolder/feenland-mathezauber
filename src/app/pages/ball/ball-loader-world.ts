import { Group, HemisphereLight, type Mesh } from 'three';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { HEDGE } from './ball-looks';
import { ButterflyModel, made, makeMoon } from './ball-models';
import { flowerBits } from './ball-things';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** Once round for all three. */
export const ROUND_SECONDS = 4.8;

/** Where the dancer is on its way round, and how it leans into the turn. */
export function roundAt(n: number, t: number) {
  const angle = ((t / ROUND_SECONDS + n / 3) % 1) * Math.PI * 2;
  return {
    x: Math.cos(angle) * 0.86,
    y: Math.sin(angle) * 0.46,
    // Nearer to us on the lower half of the round.
    z: 0.5 - Math.sin(angle) * 0.35,
    lean: Math.cos(angle) * 0.25,
  };
}

/**
 * The loading scene of The Butterfly Ball: three butterflies go round and round in front of the moon.
 * Under calm motion they sit still beside each other.
 */
export class BallLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly body = new Group();
  private readonly moon: Mesh;
  private readonly dancers = (
    [
      [0, 0, 0, 0],
      [1, 1, 1, 0],
      [2, 2, 2, 0],
    ] as const
  ).map((wing) => new ButterflyModel(this.kit, wing));

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill, body, kit } = this;
    sun.position.set(-5, 9, 10);
    sun.intensity = 2;
    fill.intensity = 0.8;
    this.moon = makeMoon(kit);
    this.moon.scale.set(1.5, 1.5, 1);
    this.moon.position.set(0, 0.1, -0.6);
    const ground = kit.bake('loader hedge', () => {
      const into = new Group();
      for (let n = 0; n < 7; n++) {
        const color = n % 2 ? HEDGE.front : HEDGE.back;
        into.add(kit.blob(kit.mat(color), 0.62, 0.42, 0.4, -2.1 + n * 0.7, -1.35, (n % 2) * 0.2));
      }
      return into;
    });
    body.add(this.moon, ground);
    for (const x of [-1.5, 1.5]) {
      const flower = made(kit, 'flower', () => flowerBits);
      flower.position.set(x, -1, 0.5);
      flower.scale.setScalar(0.8);
      body.add(flower);
    }
    for (const { root } of this.dancers) body.add(root);
    scene.add(new HemisphereLight('#efeaff', '#8b86c9', 1.9), body);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.82) / 4.6, (floor - height * 0.06) / 3.4);
    const far = height / 2 / (room * half);
    camera.position.set(0, far * 0.06, far);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, 0, height / 2 + room * 1.6 - floor, width, height);
  }

  protected update(_: number, t: number) {
    const { calm } = this;
    this.dancers.forEach((dancer, n) => {
      const { root } = dancer;
      if (calm) {
        root.position.set((n - 1) * 0.95, 0.05, 0.5);
        dancer.flap(0.12);
        return;
      }
      const { x, y, z, lean } = roundAt(n, t);
      root.position.set(x, 0.1 - y, z);
      root.rotation.z = lean;
      dancer.flap(0.3 + Math.sin(t * 13 + n * 2) * 0.45);
    });
  }

  override dispose() {
    super.dispose();
    this.kit.dispose();
  }
}
