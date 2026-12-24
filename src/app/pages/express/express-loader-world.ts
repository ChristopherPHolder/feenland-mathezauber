import { Group, PMREMGenerator, Vector3 } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { roundedSquare, SoftParts } from '../../shared/archipelago/soft-parts';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { CAR_COLORS } from './express-map';
import { buildTree } from './express-scenery';
import { buildCar, buildEngine, type EngineModel, type Rolling, shaded } from './express-train';

const DEG = Math.PI / 180;
/** Once round the loop. */
export const LAP_SECONDS = 5;
const RX = 1.62;
const RZ = 0.95;
const SMALL = 0.44;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
const TILT = 27 * DEG;
const FRAME_POINTS: readonly Vector3[] = [
  new Vector3(-2.2, 0, 1.3),
  new Vector3(2.2, 0, 1.3),
  new Vector3(-2.2, 1, -0.9),
  new Vector3(2.2, 1, -0.9),
];

/** How far behind the engine each vehicle runs, as a share of the loop. */
export const TRAIL = [0, 0.092, 0.166, 0.24] as const;

export interface LoopSpot {
  readonly x: number;
  readonly z: number;
  /** Which way it looks, as a turn about y; a vehicle is built with its front towards -x. */
  readonly turn: number;
}
/** Where on the oval something is, `share` of the way round; the front of the loop runs left. */
export function loopSpot(share: number): LoopSpot {
  const angle = share * Math.PI * 2;
  const dx = -Math.cos(angle) * RX;
  const dz = -Math.sin(angle) * RZ;
  return { x: -Math.sin(angle) * RX, z: Math.cos(angle) * RZ, turn: Math.atan2(dz, -dx) };
}

/**
 * The express's loading scene: the little train goes round its loop on a green island, past a
 * tree and a pond, with steam. Under calm motion it stands at the front of the loop.
 */
export class ExpressLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly engine: EngineModel;
  private readonly train: { root: Group; roll: Rolling['roll'] }[];
  private readonly fx = new ParticleSystem({ capacity: 120 });
  private readonly probe = new Vector3();
  private puffs = 0;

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

    const ground = kit.bake('loop', () => {
      const p = new SoftParts(kit);
      const flat = [-Math.PI / 2, 0, 0] as const;
      const board = new Group();
      p.slab('#9bd873', roundedSquare(3.2, 1.5), 0.24, [0, 0, 0], flat, 0.08);
      p.slab('#b98552', roundedSquare(2.9, 1.4), 0.46, [0, -0.3, 0], flat, 0.16);
      p.group.scale.set(1.42, 1, 0.92);
      p.group.position.y = -0.14;
      const line = new SoftParts(kit);
      const oval = (rx: number, rz: number) =>
        Array.from({ length: 28 }, (_, n): [number, number] => [
          Math.cos((n / 28) * Math.PI * 2) * rx,
          Math.sin((n / 28) * Math.PI * 2) * rz,
        ]);
      line.band('#c4a688', oval(RX, RZ), 0.42, 0.005, true);
      for (let n = 0; n < 40; n++) {
        const { x, z, turn } = loopSpot(n / 40);
        line.box('#77563d', [x, 0.012, z], [0.06, 0.02, 0.36], [0, turn, 0]);
      }
      for (const side of [-0.13, 0.13])
        line.band('#6a5a52', oval(RX + side, RZ + side), 0.035, 0.03, true);
      line.patch('#4fb3d0', [-0.35, 0.012, 0.05], 0.42, 0.26);
      line.patch('#8fdcea', [-0.42, 0.016, 0.02], 0.24, 0.12);
      for (const [x, z, c] of [
        [0.3, 0.42, '#ff7f9f'],
        [0.5, 0.36, '#ffd84a'],
        [2.05, 0.7, '#b58cf0'],
        [-2, 0.75, '#ff7f9f'],
      ] as const)
        line
          .rod('#4f9a3e', [x, 0, z], [x, 0.12, z], 0.015)
          .ball(c, [x, 0.14, z], [0.06, 0.04, 0.06]);
      board.add(p.group, line.group);
      return board;
    });
    ground.receiveShadow = true;
    for (const [x, z, size] of [
      [0.55, -0.12, 0.62],
      [0.95, 0.14, 0.44],
    ] as const) {
      const tree = shaded(buildTree(kit, 'round'));
      tree.position.set(x, 0, z);
      tree.scale.setScalar(size);
      scene.add(tree);
    }
    this.engine = buildEngine(kit);
    this.train = [
      this.engine,
      ...[0, 1, 2].map((car) =>
        buildCar(kit, CAR_COLORS[car]!, ['#8e2219', '#1f4d8c', '#9a6c00'][car]!),
      ),
    ];
    for (const { root } of this.train) root.scale.setScalar(SMALL);
    scene.add(ground, ...this.train.map((one) => one.root), this.fx);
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
    camera.position.set(0, 0.4 + Math.sin(TILT) * distance, Math.cos(TILT) * distance);
    camera.lookAt(0, 0.4, 0);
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
    const { calm, fx, engine } = this;
    const share = calm ? 0.12 : t / LAP_SECONDS;
    this.train.forEach(({ root, roll }, index) => {
      const { x, z, turn } = loopSpot(share - TRAIL[index]!);
      root.position.set(x, 0.035, z);
      root.rotation.y = turn;
      roll(calm ? 0 : (t * 8.2) / SMALL / LAP_SECONDS);
    });
    if (calm) return;
    this.puffs += dt * 6;
    while (this.puffs > 1) {
      this.puffs--;
      engine.root.updateMatrixWorld();
      const at = engine.root.localToWorld(this.probe.set(...engine.chimney));
      const spec = fx.spec.reset();
      spec.shape = ParticleShape.Smoke;
      spec.life = 1.2;
      spec.size = 0.12;
      spec.grow = 2;
      spec.drag = 0.8;
      spec.alpha = 0.85;
      spec.cover = 1;
      fx.emit(at.x, at.y, at.z, (Math.random() - 0.5) * 0.12, 0.6, 0);
    }
    fx.update(dt);
  }

  override dispose() {
    this.scene.environment?.dispose();
    super.dispose();
    this.kit.dispose();
  }
}
