import { Group, type Mesh, PMREMGenerator, Vector3 } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { approach, clamp01, smooth } from '../../shared/three/motion';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { buildEnvelope, PostDragon } from './post-dragon';
import { shaded } from './post-houses';
import { SoftParts, roundedSquare } from '../../shared/archipelago/soft-parts';
import { buildCloud } from './post-scenery';

const DEG = Math.PI / 180;
/** Once round the letterbox. In front of it the dragon posts a letter. */
export const LAP_SECONDS = 3.2;
export const POST_SECONDS = 1.1;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
const TILT = 16 * DEG;
const RADIUS = 1.35;
const SLOT = { y: 1.02, z: 0.42 };
const FRAME_POINTS: readonly Vector3[] = [
  new Vector3(-2, 0, 0.9),
  new Vector3(2, 0, 0.9),
  new Vector3(-2, 2.35, 0),
  new Vector3(2, 2.35, 0),
];

export interface LapState {
  /** Where on its round the dragon is, in radians: 0 is in front of the letterbox. */
  readonly angle: number;
  /** A letter on its way into the slot, 0 to 1. */
  readonly posted: number;
}
/** What happens at time `t` of the loop. */
export function lapState(t: number): LapState {
  const into = ((t % LAP_SECONDS) + LAP_SECONDS) % LAP_SECONDS;
  return { angle: (into / LAP_SECONDS) * Math.PI * 2, posted: clamp01(into / POST_SECONDS) };
}

/**
 * The post's loading scene: a yellow letterbox on a little island in the clouds, and the dragon
 * flying round it, posting a letter each time. Under calm motion it stands beside the box.
 */
export class PostLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly dragon: PostDragon;
  private readonly box = new Group();
  private readonly letter: Mesh;
  private readonly clouds: Mesh[] = [];
  private readonly probe = new Vector3();
  private gulp = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 28, shadows: true, shadowSoftness: 4, toneMapping: 'neutral' });
    const { kit, scene } = this;
    this.fill.intensity = 0.7;
    this.sun.color.set('#fff1d6');
    this.sun.intensity = 2.4;
    this.sun.position.set(-3, 8, 6);
    const shade = this.sun.shadow.camera;
    shade.left = -4;
    shade.right = 4;
    shade.top = 4;
    shade.bottom = -4;
    const studio = new PMREMGenerator(this.renderer);
    scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    studio.dispose();

    const ground = kit.bake('island', () => {
      const p = new SoftParts(kit);
      const flat = [-Math.PI / 2, 0, 0] as const;
      p.slab('#9bd873', roundedSquare(3.5, 1.3), 0.24, [0, -0.12, 0], flat, 0.08);
      p.slab('#b98552', roundedSquare(3.1, 1.2), 0.5, [0, -0.42, 0], flat, 0.18);
      for (const [x, z, c] of [
        [-1.25, 0.7, '#ff7f9f'],
        [-1.05, 0.95, '#ffffff'],
        [1.2, 0.8, '#ffd84a'],
        [1.35, -0.5, '#b58cf0'],
      ] as const) {
        p.rod('#4f9a3e', [x, 0, z], [x, 0.17, z], 0.02);
        p.ball(c, [x, 0.2, z], [0.08, 0.05, 0.08]).ball('#ffb52e', [x, 0.235, z], 0.032);
      }
      return p.group;
    });
    ground.receiveShadow = true;
    this.box.add(
      shaded(
        kit.bake('letterbox', () => {
          const p = new SoftParts(kit);
          p.rod('#8a5a33', [0, 0, 0], [0, 0.56, 0], 0.1, 0.09);
          p.block('#ffcb3d', [0, 0.9, 0], [0.86, 0.78, 0.6], undefined, 0.07);
          p.block('#c8202f', [0, 1.34, 0], [1, 0.14, 0.74], undefined, 0.05);
          p.block('#6b4200', [0, SLOT.y + 0.06, 0.3], [0.56, 0.07, 0.03], undefined, 0.012);
          p.can('#c8202f', [0, 0.78, 0.31], 0.14, 0.03, [Math.PI / 2, 0, 0]);
          p.ring('#fff6e0', [0, 0.78, 0.33], 0.075, 0.022);
          return p.group;
        }),
      ),
    );
    this.dragon = new PostDragon(kit);
    this.letter = buildEnvelope(kit);
    this.letter.scale.setScalar(0.55);
    scene.add(ground, this.box, this.dragon.root, this.letter);
    for (const [kind, x, y, z] of [
      [0, -2, -0.75, 0.7],
      [2, 1.9, -0.8, 0.5],
      [1, 0, -0.95, 1.2],
    ] as const) {
      const cloud = buildCloud(kit, kind);
      cloud.position.set(x, y, z);
      cloud.scale.setScalar(0.8);
      this.clouds.push(cloud);
      scene.add(cloud);
    }
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    // As big as fits above the loader's "Loading…" pill.
    const { width, height } = this;
    const floor = height / 2 + PILL_CLEAR;
    const room = { x: width * 0.84, y: floor - height * 0.08 };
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
    camera.position.set(0, 1 + Math.sin(TILT) * distance, Math.cos(TILT) * distance);
    camera.lookAt(0, 1, 0);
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
    const { calm, dragon, letter } = this;
    const { angle, posted } = lapState(t);
    if (calm) dragon.root.position.set(1.15, 0, 0.5);
    else
      dragon.root.position.set(
        Math.sin(angle) * RADIUS,
        0.75 + Math.sin(t * 5) * 0.05,
        Math.cos(angle) * RADIUS * 0.8,
      );
    const facing = calm ? -0.5 : angle + Math.PI / 2;
    dragon.root.rotation.y = facing;
    dragon.animate(
      dt,
      t,
      facing,
      {
        beat: 2.4,
        swing: calm ? 0 : 1,
        spread: calm ? 0.12 : 1,
        pitch: -0.08,
        roll: calm ? 0 : 0.22,
        nod: 0,
        look: calm ? 0 : 0.35,
        tilt: 0,
        shut: false,
        standing: calm,
      },
      calm,
    );
    dragon.letter.visible = false;
    // The letter flies from its paws into the slot, and the box gulps.
    const k = smooth(posted);
    letter.visible = !calm && posted < 0.98;
    letter.position.set(
      (1 - k) * 0.25,
      0.85 + (SLOT.y - 0.8) * k + Math.sin(k * Math.PI) * 0.35,
      1.3 + (SLOT.z - 1.3) * k,
    );
    letter.rotation.set(-0.3 - k * 1.1, (1 - k) * 0.8, 0);
    letter.scale.setScalar(0.55 * (1 - 0.35 * k));
    this.gulp = approach(this.gulp, !calm && posted > 0.9 && posted < 1 ? 1 : 0, 14, dt);
    this.box.scale.set(1 + this.gulp * 0.12, 1 - this.gulp * 0.1, 1 + this.gulp * 0.12);
    this.clouds.forEach((cloud, index) => {
      cloud.position.y = -0.8 - index * 0.08 + (calm ? 0 : Math.sin(t * 0.9 + index * 2) * 0.05);
    });
  }

  override dispose() {
    this.scene.environment?.dispose();
    super.dispose();
    this.kit.dispose();
  }
}
