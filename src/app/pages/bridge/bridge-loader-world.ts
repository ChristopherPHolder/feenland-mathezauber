import { CircleGeometry, Group, Mesh, MeshStandardMaterial, PMREMGenerator, Vector3 } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { approach, bounce, clamp01, easeOut, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { BENCH_TOP, LOG } from './bridge-layout';
import { barkMaterial, barkTexture, Benno, Kit, makeBench, Piece, TONES } from './bridge-models';

const DEG = Math.PI / 180;
/** Benno gnaws a log into this many pieces, then a fresh log drops onto his dam. */
export const CUTS = 3;
/** One cut: he gnaws for the first share of it, then the piece flies into the pond. */
export const CUT_SECONDS = 1.15;
export const GNAW_SHARE = 0.5;
/** The fresh log takes this long to drop in and settle. */
export const DROP_SECONDS = 0.8;
export const LOOP_SECONDS = CUTS * CUT_SECONDS + DROP_SECONDS;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
const TILT = 20 * DEG;
/** How long one piece is, where Benno stands, and where the scene's middle is on his dam. */
const LENGTH = 0.85;
const BENNO_X = -0.3;
const MIDDLE_Z = 1.5;
/** Where a cut piece lands in the pond, from the scene's middle. */
const SPLASH = new Vector3(-2.1, 0, 0.9);
const FRAME_POINTS: readonly Vector3[] = [
  new Vector3(-2.85, 0, 1.9),
  new Vector3(2.85, 0, 1.9),
  new Vector3(-2.85, 2.2, 0),
  new Vector3(2.85, 2.2, 0),
];

export interface GnawState {
  /** How many pieces are off the log, 0 to `CUTS`. */
  readonly cuts: number;
  /** How far he is through gnawing the next cut, 0 to 1; 0 while he is not gnawing. */
  readonly gnaw: number;
  /** How far the piece he last cut has flown, 0 to 1; 1 with no piece in the air. */
  readonly toss: number;
  /** How far the fresh log has dropped in, 0 to 1; 1 while a log lies on the dam. */
  readonly drop: number;
}

/** What Benno is doing at time `t` of the loop: gnaw, toss, gnaw, toss… and a fresh log. */
export function gnawState(t: number): GnawState {
  const into = ((t % LOOP_SECONDS) + LOOP_SECONDS) % LOOP_SECONDS;
  if (into >= CUTS * CUT_SECONDS) {
    return { cuts: 0, gnaw: 0, toss: 1, drop: (into - CUTS * CUT_SECONDS) / DROP_SECONDS };
  }
  const cut = Math.floor(into / CUT_SECONDS);
  const k = into / CUT_SECONDS - cut;
  if (k < GNAW_SHARE) return { cuts: cut, gnaw: k / GNAW_SHARE, toss: 1, drop: 1 };
  return { cuts: cut + 1, gnaw: 0, toss: (k - GNAW_SHARE) / (1 - GNAW_SHARE), drop: 1 };
}

/**
 * Beaver Bridge's loading scene: Benno on a corner of his dam in a little pond, gnawing a log
 * into pieces. Each piece flips into the water with a splash, and after the last one a fresh
 * log drops in. Under calm motion he stands still with his paws on a whole log.
 */
export class BridgeLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly benno: Benno;
  private readonly stock: Piece;
  private readonly flyer: Piece;
  private readonly fx = new ParticleSystem({ capacity: 160 });
  private readonly probe = new Vector3();
  private seen = 0;
  private chips = 0;
  private gnawing = 0;
  private cheer = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 30, shadows: true, shadowSoftness: 3, toneMapping: 'neutral' });
    const { kit, scene } = this;
    this.fill.intensity = 0.7;
    this.sun.color.set('#fff1d6');
    this.sun.intensity = 2.5;
    this.sun.position.set(-5, 10, 8);
    const studio = new PMREMGenerator(this.renderer);
    scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    studio.dispose();
    const shade = this.sun.shadow.camera;
    shade.left = -5;
    shade.right = 5;
    shade.top = 5;
    shade.bottom = -5;

    // The pond: a round of water with a paler shore.
    const shore = new Mesh(new CircleGeometry(2.92, 48), kit.mat('#c9ecf3'));
    const pond = new Mesh(
      new CircleGeometry(2.78, 48),
      new MeshStandardMaterial({ color: TONES.water, roughness: 0.35 }),
    );
    for (const [disc, y] of [
      [shore, -0.012],
      [pond, 0],
    ] as const) {
      disc.rotation.x = -Math.PI / 2;
      disc.scale.y = 0.76;
      disc.position.set(0, y, 0.3);
      disc.receiveShadow = true;
      scene.add(disc);
    }
    for (const [x, z, size] of [
      [1.75, 1.75, 0.24],
      [2.2, 1.3, 0.15],
      [-0.9, 2.0, 0.18],
    ])
      scene.add(kit.blob(kit.mat('#7fcf6a'), size, 0.012, size * 0.9, x, 0.012, z));

    // A corner of the dam, moved so its middle is the scene's middle.
    const dam = new Group();
    dam.position.set(0.12, 0, -MIDDLE_Z);
    dam.add(makeBench(kit, 1.7));
    for (const side of [-1, 1])
      dam.add(kit.blob(kit.mat(TONES.mud), 0.42, 0.34, 0.92, side * 1.7, 0, LOG.z - 0.05));
    scene.add(dam);

    const bark = barkMaterial(barkTexture());
    this.stock = new Piece(bark, LOG.radius);
    this.flyer = new Piece(bark, LOG.radius);
    this.flyer.setLength(LENGTH);
    this.flyer.root.rotation.order = 'ZYX';
    this.flyer.root.visible = false;
    dam.add(this.stock.root, this.flyer.root);

    this.benno = new Benno(kit);
    this.benno.root.position.set(BENNO_X, BENCH_TOP, LOG.z - 0.72);
    dam.add(this.benno.root);
    scene.add(this.fx);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    // As big as fits above the loader's "Loading…" pill.
    const { width, height } = this;
    const floor = height / 2 + PILL_CLEAR;
    const room = { x: width * 0.88, y: floor - height * 0.08 };
    let distance = 7;
    let box = this.aim(distance);
    while ((box.right - box.left > room.x || box.bottom - box.top > room.y) && distance < 90) {
      distance *= 1.04;
      box = this.aim(distance);
    }
    const centre = (box.left + box.right) / 2 - width / 2;
    this.camera.setViewOffset(width, height, centre, box.bottom - floor, width, height);
  }

  private aim(distance: number) {
    const camera = this.camera;
    camera.position.set(0, 0.9 + Math.sin(TILT) * distance, 0.4 + Math.cos(TILT) * distance);
    camera.lookAt(0, 0.9, 0.4);
    camera.updateMatrixWorld();
    const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    for (const point of FRAME_POINTS) {
      const { x, y } = this.probe.copy(point).project(camera);
      const px = ((x + 1) / 2) * this.width;
      const py = ((1 - y) / 2) * this.height;
      box.left = Math.min(box.left, px);
      box.right = Math.max(box.right, px);
      box.top = Math.min(box.top, py);
      box.bottom = Math.max(box.bottom, py);
    }
    return box;
  }

  protected update(dt: number, t: number) {
    const calm = this.calm;
    const state: GnawState = calm ? { cuts: 0, gnaw: 0, toss: 1, drop: 1 } : gnawState(t);
    const { stock, flyer, benno } = this;

    // What is left of the log: its left end waits at Benno's teeth for the next cut.
    const left = CUTS - state.cuts;
    stock.root.visible = left > 0;
    if (left > 0) {
      if (Math.abs(stock.length - left * LENGTH) > 1e-3) stock.setLength(left * LENGTH);
      const pull = state.toss < 1 ? smooth((state.toss - 0.3) / 0.7) : 1;
      const end = BENNO_X - LENGTH * pull;
      const fall = state.drop < 1 ? (1 - bounce(state.drop)) * 2.6 : 0;
      stock.root.position.set(end + (left * LENGTH) / 2, LOG.y + fall, LOG.z);
    }

    // The piece he cut: up, over, and into the pond.
    const flying = state.toss < 1 && state.cuts > 0;
    flyer.root.visible = flying && state.toss < 0.92;
    if (flying) {
      const k = clamp01(state.toss / 0.86);
      const from = BENNO_X - LENGTH / 2;
      flyer.root.position.set(
        from + (SPLASH.x - from) * k,
        LOG.y + (SPLASH.y - 0.1 - LOG.y) * k + 1.5 * 4 * k * (1 - k),
        LOG.z + (SPLASH.z + MIDDLE_Z - LOG.z) * k,
      );
      flyer.root.rotation.set(k * 5, 0, Math.PI * 2 * smooth(k));
    }
    if (state.cuts !== this.seen) {
      this.seen = state.cuts;
      if (state.cuts > 0) this.burst(BENNO_X, LOG.y + LOG.radius, LOG.z - MIDDLE_Z, 14);
    }
    if (flying && state.toss >= 0.86 && state.toss - dt / (CUT_SECONDS * (1 - GNAW_SHARE)) < 0.86)
      this.splash();

    // Benno: gnaw, a spin to flip the piece away, and a cheer for the fresh log.
    this.gnawing = approach(this.gnawing, state.gnaw > 0 ? 1 : 0, 18, dt);
    this.cheer = approach(this.cheer, state.drop < 1 ? 1 : 0, 10, dt);
    const g = this.gnawing;
    const chew = Math.sin(t * 46) * g;
    const spin = flying && state.toss < 0.7 ? Math.PI * 2 * easeOut(state.toss / 0.7) : 0;
    benno.root.rotation.y = spin;
    benno.root.position.y = BENCH_TOP + Math.abs(Math.sin(t * 9)) * 0.14 * this.cheer;
    benno.lean.rotation.x = 0.05 + 0.2 * g + (calm ? 0 : Math.sin(t * 2.1) * 0.012);
    benno.head.rotation.x = 0.1 * g + chew * 0.06 - 0.14 * this.cheer;
    benno.head.position.y = 1.16 + chew * 0.012;
    benno.arms.forEach((arm, index) => {
      const side = index === 0 ? -1 : 1;
      const wave = Math.sin(t * 13 + index) * 0.2 * this.cheer;
      arm.rotation.set(-0.12 * g - 0.5 * this.cheer, 0, side * (2.45 * this.cheer + wave));
    });
    benno.tail.rotation.z = 0.62 + (calm ? 0 : -0.3 * Math.max(0, Math.sin(t * 1.6)) ** 12);
    benno.setEyes(!calm && t % 3.1 > 2.98 ? 0 : 1);
    if (state.gnaw > 0) {
      this.chips += dt;
      while (this.chips > 0.05) {
        this.chips -= 0.05;
        this.burst(BENNO_X, LOG.y + LOG.radius, LOG.z - MIDDLE_Z + 0.05, 2);
      }
    }
    this.fx.update(dt);
  }

  private burst(x: number, y: number, z: number, count: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Crumb;
    spec.life = 0.6;
    spec.size = 0.07;
    spec.fall = 9;
    spec.drag = 0.5;
    spec.cover = 1;
    for (let index = 0; index < count; index++) {
      spec.color.set(index % 2 ? '#f6e2b6' : '#dcb780');
      this.fx.emit(
        x + (Math.random() - 0.5) * 0.12,
        y,
        z,
        (Math.random() - 0.5) * 3,
        1.6 + Math.random() * 2.2,
        0.4 + Math.random() * 1.2,
      );
    }
  }

  private splash() {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Puff;
    spec.life = 0.7;
    spec.size = 0.15;
    spec.fall = 10;
    spec.cover = 0.6;
    spec.color.set('#effbff');
    for (let index = 0; index < 18; index++)
      this.fx.emit(
        SPLASH.x + (Math.random() - 0.5) * 0.9,
        0.05,
        SPLASH.z + (Math.random() - 0.5) * 0.3,
        (Math.random() - 0.5) * 2.2,
        2.4 + Math.random() * 2.6,
        (Math.random() - 0.5) * 1,
      );
  }

  override dispose() {
    this.scene.environment?.dispose();
    super.dispose();
    this.kit.dispose();
  }
}
