import { HemisphereLight, Mesh, MeshBasicMaterial, RingGeometry, SphereGeometry } from 'three';
import { made } from '../../shared/bits/bits-solid';
import { clamp01 } from '../../shared/three/motion';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { guestBits } from './hotel-guests';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** Once round the bell in this time; it rings when the ghost comes by in front. */
export const ROUND_SECONDS = 3.6;
const WIDE = 2.7;

/** Where the ghost is on its way: x to the right, z towards us. */
export function floatsAt(t: number): readonly [x: number, z: number] {
  const turn = (t / ROUND_SECONDS) * Math.PI * 2;
  return [Math.sin(turn) * WIDE, Math.cos(turn)];
}
/** How long ago the bell was struck, from 0 to 1. */
export const rings = (t: number): number => (t % ROUND_SECONDS) / ROUND_SECONDS;

/** The loading scene of The Ghost Hotel: a little ghost that floats round a brass bell. */
export class HotelLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly bell: Mesh;
  private readonly knob: Mesh;
  private readonly wave: Mesh;
  private readonly ghost: Mesh;
  private readonly glow = new MeshBasicMaterial({ color: '#ffe9a0', transparent: true });

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill, kit } = this;
    sun.position.set(-5, 9, 12);
    sun.intensity = 1.8;
    fill.intensity = 0.8;
    const foot = new Mesh(kit.cylinder, kit.mat('#5a3f7d'));
    foot.scale.set(1.75, 0.34, 1.75);
    foot.position.y = -0.87;
    this.bell = new Mesh(kit.shape('dome', () => new SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2)), kit.mat('#e3ad3f')); // prettier-ignore
    this.bell.scale.set(1.45, 1.3, 1.45);
    this.bell.position.y = -0.7;
    this.knob = new Mesh(kit.ball, kit.mat('#a87420'));
    this.knob.scale.setScalar(0.26);
    this.wave = new Mesh(kit.shape('wave', () => new RingGeometry(0.93, 1, 48)), this.glow); // prettier-ignore
    this.wave.position.set(0, 0.2, 0.2);
    this.ghost = made(kit, 'loader ghost', () => guestBits(1, 'glad'));
    scene.add(new HemisphereLight('#ffffff', '#cdb4dc', 2), foot, this.bell, this.knob, this.wave, this.ghost); // prettier-ignore
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.86) / (WIDE * 2 + 2.6), (floor - height * 0.05) / 5.4);
    const far = height / 2 / (room * half);
    camera.position.set(0, far * 0.14, far);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, 0, height / 2 + room * 1.9 - floor, width, height);
  }

  protected update(_: number, t: number) {
    const { calm, bell, knob, wave, ghost } = this;
    const at = calm ? ROUND_SECONDS * 0.14 : t;
    const [x, z] = floatsAt(at);
    ghost.position.set(x, -0.1 + (calm ? 0 : Math.sin(t * 2.6) * 0.18), z * 2.4);
    ghost.scale.setScalar(0.52);
    ghost.rotation.set(0, -x * 0.12, x * -0.05);
    const since = calm ? 1 : rings(t);
    const push = Math.max(0, 1 - since * 9);
    knob.position.y = 0.72 - push * 0.14;
    bell.scale.y = 1.3 - push * 0.08;
    wave.visible = since < 0.3;
    wave.scale.setScalar(1.5 + since * 5);
    this.glow.opacity = clamp01(1 - since / 0.3) * 0.7; // prettier-ignore
  }

  override dispose() {
    super.dispose();
    this.kit.dispose();
    this.glow.dispose();
  }
}
