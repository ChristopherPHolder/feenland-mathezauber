import {
  AdditiveBlending,
  CylinderGeometry,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
} from 'three';
import { made } from '../../shared/bits/bits-solid';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { animalBits } from './ray-animals';
import { BEAM } from './ray-beam';
import { LIGHT, LOOK } from './ray-look';
import { buildMirror, buildPlinth, buildStand } from './ray-props';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** The mirror turns, the light goes over to the other animal, and back again. */
export const ROUND_SECONDS = 3.6;
/** So long the mirror takes to turn. */
const TURNS = 0.35;

/** Where the light goes at this moment (left or right), and how far the mirror has turned to it. */
export function swingAt(t: number): { readonly left: boolean; readonly turned: number } {
  const share = (t % ROUND_SECONDS) / (ROUND_SECONDS / 2);
  const left = share < 1;
  return { left, turned: Math.min(1, ((share % 1) * (ROUND_SECONDS / 2)) / TURNS) };
}

/** The loading scene of The Sunbeam Palace: one mirror, one sunbeam, and two animals taking turns. */
export class RayLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly mirror = new Group();
  private readonly arm = new Group();
  private readonly glows: MeshBasicMaterial[] = [];
  private readonly figures: { readonly asleep: Mesh; readonly awake: Mesh; readonly left: boolean }[] = []; // prettier-ignore

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill, kit, mirror, arm } = this;
    sun.position.set(-5, 9, 6);
    sun.intensity = 1.7;
    fill.intensity = 0.7;
    const floor = kit.can(kit.mat(LOOK.tile), 2.25, 0.12, 0, -0.06, 0);
    const edge = kit.can(kit.mat(LOOK.wall2), 2.4, 0.1, 0, -0.1, 0);
    for (const oval of [floor, edge]) {
      oval.scale.z *= 0.62;
      oval.position.z = 0.15;
    }
    mirror.add(kit.bake('mirror', () => buildMirror(kit)));
    const tube = kit.shape('beam', () => new CylinderGeometry(1, 1, 1, 12, 1, true).rotateZ(-Math.PI / 2).translate(0.5, 0, 0)); // prettier-ignore
    const beam = (long: number) => {
      const group = new Group();
      for (const [r, color, opacity] of [
        [0.045, '#ffffff', 0.95],
        [0.09, LIGHT.sun, 0.7],
        [0.17, LIGHT.sun, 0.35],
      ] as const) {
        // prettier-ignore
        const glow = new MeshBasicMaterial({ color, opacity, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }); // prettier-ignore
        this.glows.push(glow);
        const mesh = new Mesh(tube, glow);
        mesh.scale.set(long, r, r);
        mesh.position.y = BEAM;
        group.add(mesh);
      }
      return group;
    };
    // Sunlight comes in from behind.
    const comes = beam(3.4);
    comes.position.z = -3.4;
    comes.rotation.y = -Math.PI / 2;
    arm.add(beam(1.35));
    [
      { animal: 1, left: true },
      { animal: 5, left: false },
    ].forEach(({ animal, left }) => {
      const x = left ? -1.5 : 1.5;
      const plinth = kit.bake('plinth', () => buildPlinth(kit, null));
      plinth.position.x = x;
      const [asleep, awake] = [false, true].map((on) => {
        const mesh = made(kit, `animal ${animal} ${on}`, () => animalBits(animal, on));
        mesh.scale.setScalar(0.28);
        mesh.rotation.x = -0.3;
        mesh.position.set(x, 0.13, 0.1);
        scene.add(mesh);
        return mesh;
      }) as [Mesh, Mesh];
      this.figures.push({ asleep, awake, left });
      scene.add(plinth);
    });
    scene.add(new HemisphereLight('#fff4dc', '#7d9a76', 1.7), floor, edge, mirror, kit.bake('stand', () => buildStand(kit)), comes, arm); // prettier-ignore
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.86) / 5, (floor - height * 0.05) / 3.9);
    const far = height / 2 / (room * half);
    camera.position.set(0, far * 0.66, far * 0.75);
    camera.lookAt(0, 0.3, 0);
    camera.setViewOffset(width, height, 0, height / 2 + room * 1.7 - floor, width, height);
  }

  protected update(_: number, t: number) {
    const { left, turned } = this.calm ? { left: true, turned: 1 } : swingAt(t);
    // Light that comes towards us goes to the left at one lean of the mirror, to the right at the other.
    const [from, to] = left ? [-1, 1] : [1, -1];
    this.mirror.rotation.y = ((from + (to - from) * turned) * Math.PI) / 4;
    this.arm.rotation.y = left ? Math.PI : 0;
    this.arm.visible = turned === 1;
    for (const { asleep, awake, left: side } of this.figures) {
      const on = turned === 1 && side === left;
      asleep.visible = !on;
      awake.visible = on;
      awake.position.y = 0.13 + (this.calm ? 0 : Math.abs(Math.sin(t * 7)) * 0.12);
    }
  }

  override dispose() {
    super.dispose();
    for (const glow of this.glows) glow.dispose();
    this.kit.dispose();
  }
}
