import {
  BoxGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  PMREMGenerator,
  Vector3,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { approach, clamp01, easeOutBack, smooth } from '../../shared/three/motion';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { drape, GOLD, VELVET } from './theatre-house';
import type { PuppetKind } from './theatre-plays';
import { buttonPaint, Puppet } from './theatre-puppets';

const DEG = Math.PI / 180;
/** Who looks out from behind the curtain, one after the other. */
export const PEEPERS: readonly PuppetKind[] = ['fox', 'frog', 'rabbit'];
/** One look out: the curtain opens a crack, a head comes out, looks round and is gone. */
export const PEEP_SECONDS = 2.1;
export const LOOP_SECONDS = PEEPERS.length * PEEP_SECONDS;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
const TILT = 6 * DEG;
const HALF = 2.3;
const TOP = 3.05;
const FRAME_POINTS: readonly Vector3[] = [
  new Vector3(-2.65, -0.42, 0.6),
  new Vector3(2.65, -0.42, 0.6),
  new Vector3(-2.65, 3.35, 0),
  new Vector3(2.65, 3.35, 0),
];

export interface PeepState {
  readonly who: number;
  /** How far the head is out, 0 to 1. */
  readonly out: number;
  /** Where it looks: -1 left, 1 right. */
  readonly look: number;
}

/** What happens at time `t` of the loop. */
export function peepState(t: number): PeepState {
  const into = ((t % LOOP_SECONDS) + LOOP_SECONDS) % LOOP_SECONDS;
  const who = Math.min(PEEPERS.length - 1, Math.floor(into / PEEP_SECONDS));
  const k = into / PEEP_SECONDS - who;
  const out = k < 0.22 ? smooth(k / 0.22) : k > 0.8 ? 1 - smooth((k - 0.8) / 0.18) : 1;
  const look = k < 0.3 ? 0 : k < 0.5 ? -1 : k < 0.72 ? 1 : 0;
  return { who, out: clamp01(out), look };
}

/**
 * The theatre's loading scene: a closed curtain with lamps in front of it, and one puppet after
 * the other that cannot wait and looks out. Under calm motion the fox stands in the gap.
 */
export class TheatreLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly buttons = buttonPaint();
  private readonly velvet = new MeshStandardMaterial({
    color: VELVET,
    roughness: 0.78,
    side: DoubleSide,
  });
  private readonly halves: Group[] = [];
  private readonly puppets: Puppet[] = [];
  private readonly probe = new Vector3();
  private gap = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 28, shadows: true, shadowSoftness: 4, toneMapping: 'neutral' });
    const { kit, scene } = this;
    this.fill.intensity = 0.7;
    this.sun.color.set('#fff1d6');
    this.sun.intensity = 2.5;
    this.sun.position.set(-3, 6, 9);
    const shade = this.sun.shadow.camera;
    shade.left = -4;
    shade.right = 4;
    shade.top = 4;
    shade.bottom = -4;
    const studio = new PMREMGenerator(this.renderer);
    scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    studio.dispose();

    const boards = new Group();
    const wood = new Mesh(new BoxGeometry(5.1, 0.16, 1.7), kit.mat('#c58a52'));
    wood.position.set(0, -0.08, 0.1);
    const lip = new Mesh(new BoxGeometry(5.2, 0.26, 0.1), kit.mat(GOLD));
    lip.position.set(0, -0.16, 0.98);
    boards.add(wood, lip);
    for (let lamp = -2; lamp <= 2; lamp++) {
      const bulb = new Mesh(
        kit.smallBall,
        kit.mat('#fff3c4', { emissive: '#ffd97a', emissiveIntensity: 1.2 }),
      );
      bulb.scale.setScalar(0.09);
      bulb.position.set(lamp * 1.02, 0.09, 0.82);
      boards.add(bulb);
    }
    scene.add(boards);

    for (const side of [-1, 1]) {
      const group = new Group();
      const from = side < 0 ? 0 : -HALF - 0.12;
      const half = new Mesh(
        drape(from, from + HALF + 0.12, TOP, () => 0.02, 0.5, 0.1),
        this.velvet,
      );
      half.castShadow = true;
      const hem = new Mesh(
        drape(from, from + HALF + 0.12, 0.24, () => 0.02, 0.5, 0.11),
        kit.mat(GOLD, { side: DoubleSide }),
      );
      hem.position.z = 0.02;
      group.position.x = side * HALF;
      group.add(half, hem);
      scene.add(group);
      this.halves.push(group);
      const pole = kit.can(kit.mat('#f6dfb4'), 0.13, 3.2, side * 2.45, 1.55, 0.25);
      const knob = kit.blob(kit.mat(GOLD), 0.2, 0.2, 0.2, side * 2.45, 3.25, 0.25);
      const foot = kit.can(kit.mat(GOLD), 0.2, 0.14, side * 2.45, 0.07, 0.25);
      pole.castShadow = true;
      scene.add(pole, knob, foot);
    }
    const valance = new Mesh(
      drape(
        -2.4,
        2.4,
        TOP + 0.12,
        (x) => 2.68 - 0.2 * Math.abs(Math.sin((x / 1.2) * Math.PI)),
        0.26,
        0.05,
      ),
      this.velvet,
    );
    valance.position.z = 0.24;
    scene.add(valance);

    PEEPERS.forEach((kind, index) => {
      const puppet = new Puppet(kit, kind, this.buttons, index);
      puppet.root.visible = false;
      scene.add(puppet.root);
      this.puppets.push(puppet);
    });
    scene.traverse((object) => {
      if (object instanceof Mesh) object.receiveShadow = true;
    });
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    // As big as fits above the loader's "Loading…" pill.
    const { width, height } = this;
    const floor = height / 2 + PILL_CLEAR;
    const room = { x: width * 0.88, y: floor - height * 0.08 };
    let distance = 6;
    let box = this.aim(distance);
    while ((box.right - box.left > room.x || box.bottom - box.top > room.y) && distance < 90) {
      distance *= 1.04;
      box = this.aim(distance);
    }
    const centre = (box.left + box.right) / 2 - width / 2;
    this.camera.setViewOffset(width, height, centre, box.bottom - floor, width, height);
  }

  private aim(distance: number) {
    const { camera } = this;
    camera.position.set(0, 1.5 + Math.sin(TILT) * distance, Math.cos(TILT) * distance);
    camera.lookAt(0, 1.5, 0);
    camera.updateMatrixWorld();
    const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    for (const point of FRAME_POINTS) {
      const { x, y } = this.probe.copy(point).project(camera);
      box.left = Math.min(box.left, ((x + 1) / 2) * this.width);
      box.right = Math.max(box.right, ((x + 1) / 2) * this.width);
      box.top = Math.min(box.top, ((1 - y) / 2) * this.height);
      box.bottom = Math.max(box.bottom, ((1 - y) / 2) * this.height);
    }
    return box;
  }

  protected update(dt: number, t: number) {
    const { calm } = this;
    const state: PeepState = calm ? { who: 0, out: 1, look: 0 } : peepState(t);
    this.gap = calm ? 1 : approach(this.gap, state.out > 0.02 ? 1 : 0, 9, dt);
    this.halves.forEach((half, index) => {
      half.scale.x = 1 - 0.17 * this.gap;
      half.rotation.y = calm ? 0 : (index ? 1 : -1) * 0.012 * Math.sin(t * 3 + index);
    });
    this.puppets.forEach((puppet, index) => {
      const mine = index === state.who && state.out > 0.01;
      puppet.root.visible = mine;
      if (!mine) return;
      const out = calm ? 1 : easeOutBack(state.out);
      puppet.root.position.set(0, 0, -0.85 + 1.1 * out);
      puppet.root.rotation.z = calm ? 0 : -0.05 * state.look;
      puppet.play(dt, t, state.look ? 'wonder' : 'idle', state.look, 0, calm);
    });
  }

  override dispose() {
    this.scene.environment?.dispose();
    this.velvet.dispose();
    this.buttons.dispose();
    super.dispose();
    this.kit.dispose();
  }
}
