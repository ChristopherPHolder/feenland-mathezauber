import { CylinderGeometry, Group, HemisphereLight, Mesh } from 'three';
import { made } from '../../shared/bits/bits-solid';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { dancerBits, hamsterBits } from './cog-animals';
import { type Cog, run } from './cog-gears';
import { LOOK } from './cog-look';
import { buildCog, COG } from './cog-props';
import { phasesOf } from './cog-turn';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** The big cog goes round once in so many seconds. */
export const ROUND_SECONDS = 4.2;
/** The hamster's cog, and the bear's. */
export const PAIR: readonly Cog[] = [
  { x: -1, y: 0, size: 2 },
  { x: 2, y: 0, size: 1 },
];
const NOW = run(PAIR);
const PHASES = phasesOf(PAIR, NOW);
/** How far a cog is turned at this moment. */
export const turnedAt = (cog: 0 | 1, t: number): number =>
  PHASES[cog]! + NOW.turns[cog]! * (t / ROUND_SECONDS) * Math.PI * 2;

/** The loading scene of The Music Box: a hamster runs on a big cog, and a bear dances on a small one. */
export class CogLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly wheels: Group[] = [];
  private readonly poses: Mesh[] = [];
  private readonly bear = new Group();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill, kit } = this;
    sun.position.set(-4, 9, 6);
    sun.intensity = 1.7;
    fill.intensity = 0.7;
    // Rounder than the kit's own discs: this one fills the picture.
    const round = kit.shape('table', () => new CylinderGeometry(1, 1, 1, 72));
    const oval = (color: string, r: number, high: number, y: number) => {
      const mesh = new Mesh(round, kit.mat(color));
      mesh.scale.set(r, high, r * 0.72);
      mesh.position.y = y;
      return mesh;
    };
    scene.add(oval(LOOK.velvet, 3.5, 0.16, 0), oval(LOOK.frame, 3.7, 0.12, -0.04));
    PAIR.forEach(({ x, y, size }) => {
      const wheel = new Group();
      wheel.add(kit.bake(`cog ${size}`, () => buildCog(kit, size)));
      wheel.position.set(x, 0, y);
      this.wheels.push(wheel);
      scene.add(wheel);
    });
    for (const look of ['a', 'b'] as const) {
      const mesh = made(kit, `hamster ${look}`, () => hamsterBits(look));
      mesh.scale.setScalar(0.48);
      mesh.rotation.x = -0.3;
      mesh.position.set(-1, COG.high, 0.85);
      this.poses.push(mesh);
      scene.add(mesh);
    }
    this.bear.add(made(kit, 'bear', () => dancerBits(0, 'dances')));
    this.bear.scale.setScalar(0.5);
    this.bear.position.set(2, COG.high + 0.08, 0);
    scene.add(new HemisphereLight('#fff0dc', '#b07a92', 1.7), this.bear);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.86) / 7.6, (floor - height * 0.05) / 4.9);
    const far = height / 2 / (room * half);
    camera.position.set(0, far * 0.62, far * 0.78);
    camera.lookAt(0, 0.3, 0);
    camera.setViewOffset(width, height, 0, height / 2 + room * 2.2 - floor, width, height);
  }

  protected update(_: number, t: number) {
    const now = this.calm ? 0 : t;
    this.wheels.forEach((wheel, n) => (wheel.rotation.y = -turnedAt(n as 0 | 1, now)));
    this.bear.rotation.y = -(turnedAt(1, now) - PHASES[1]!);
    const pose = this.calm ? 0 : Math.floor(t * 9) % 2;
    this.poses.forEach((mesh, n) => (mesh.visible = n === pose));
  }

  override dispose() {
    super.dispose();
    this.kit.dispose();
  }
}
