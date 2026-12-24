import { CircleGeometry, Group, Mesh, MeshStandardMaterial, PMREMGenerator, Vector3 } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  approach,
  clamp01,
  easeOut,
  easeOutBack,
  impactSquash,
  smooth,
} from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { beadLook, CLOTHS, type BeadId } from './weaver-beads';
import {
  beadGeometry,
  glaze,
  Kit,
  makeBeam,
  makeFoot,
  makeKnob,
  makePost,
  plaque,
  Tilda,
  TONES,
} from './weaver-models';

const DEG = Math.PI / 180;
/** The ribbon Tilda threads while the game loads: one pattern after the other. */
export const PATTERNS: readonly (readonly BeadId[])[] = [
  ['berry', 'star', 'berry', 'star', 'berry'],
  ['leaf', 'bloom', 'bloom', 'leaf', 'bloom'],
  ['drop', 'heart', 'nut', 'drop', 'heart'],
];
export const PEGS = 5;
export const BEAD_SECONDS = 0.5;
/** The finished ribbon cheers for a moment and rolls away. */
export const REST_SECONDS = 1.1;
export const LOOP_SECONDS = PEGS * BEAD_SECONDS + REST_SECONDS;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
const TILT = 10 * DEG;
const PITCH = 0.86;
const RIBBON_Y = 1.05;
const BEAM_Y = 1.95;
const HALF = 2.5;
const FRAME_POINTS: readonly Vector3[] = [
  new Vector3(-3.1, 0, 0.6),
  new Vector3(3.1, 0, 0.6),
  new Vector3(-3.1, 3.35, 0),
  new Vector3(3.1, 3.35, 0),
];

export interface ThreadState {
  /** Which of the patterns is on the loom. */
  readonly pattern: number;
  /** Beads that lie on their pegs, 0 to `PEGS`. */
  readonly threaded: number;
  /** How far the next bead has flown, 0 to 1; 0 while none flies. */
  readonly flight: number;
  /** How far the finished ribbon has rolled away, 0 to 1. */
  readonly away: number;
}

/** What is on the little loom at time `t`: bead after bead, a cheer, and the next pattern. */
export function threadState(t: number): ThreadState {
  const loop = Math.floor(t / LOOP_SECONDS);
  const into = t - loop * LOOP_SECONDS;
  const pattern = ((loop % PATTERNS.length) + PATTERNS.length) % PATTERNS.length;
  if (into >= PEGS * BEAD_SECONDS) {
    const rest = (into - PEGS * BEAD_SECONDS) / REST_SECONDS;
    return { pattern, threaded: PEGS, flight: 0, away: clamp01((rest - 0.7) / 0.3) };
  }
  const threaded = Math.floor(into / BEAD_SECONDS);
  return { pattern, threaded, flight: into / BEAD_SECONDS - threaded, away: 0 };
}

/**
 * The Pattern Weaver's loading scene: Tilda on a little loom, hopping from peg to peg while
 * beads fly up and make a pattern. Under calm motion she sits still over a finished ribbon.
 */
export class WeaverLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly shine = glaze();
  private readonly tilda: Tilda;
  private readonly ribbon = new Group();
  private readonly beads: Mesh[] = [];
  private readonly fx = new ParticleSystem({ capacity: 90 });
  private readonly probe = new Vector3();
  private pattern = -1;
  private seen = 0;
  private x = 0;
  private wings = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 28, shadows: true, shadowSoftness: 3, toneMapping: 'neutral' });
    const { kit, scene } = this;
    this.fill.intensity = 0.7;
    this.sun.color.set('#ffedcb');
    this.sun.intensity = 2.5;
    this.sun.position.set(-4, 9, 8);
    const studio = new PMREMGenerator(this.renderer);
    scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    studio.dispose();
    const shade = this.sun.shadow.camera;
    shade.left = -5;
    shade.right = 5;
    shade.top = 5;
    shade.bottom = -5;

    const lawn = new Mesh(new CircleGeometry(3.1, 48), kit.mat(TONES.grass));
    lawn.rotation.x = -Math.PI / 2;
    lawn.scale.y = 0.5;
    lawn.receiveShadow = true;
    scene.add(lawn);
    for (const side of [-1, 1]) {
      const post = makePost(kit);
      const knob = makeKnob(kit);
      const foot = makeFoot(kit);
      post.scale.y = BEAM_Y + 0.1;
      post.position.x = foot.position.x = side * HALF;
      knob.position.set(side * HALF, BEAM_Y + 0.1, 0);
      scene.add(post, knob, foot);
    }
    for (const y of [BEAM_Y, 0.4]) {
      const beam = makeBeam(kit);
      beam.scale.x = HALF * 2 + 0.4;
      beam.position.y = y;
      scene.add(beam);
    }
    const [cloth] = CLOTHS;
    const wide = PEGS * PITCH + 0.2;
    const edge = new Mesh(
      plaque(wide, 1, 0.2),
      new MeshStandardMaterial({ color: cloth.edge, roughness: 0.6 }),
    );
    const band = new Mesh(
      plaque(wide - 0.14, 0.86, 0.15),
      new MeshStandardMaterial({ color: cloth.band, roughness: 0.8 }),
    );
    band.position.z = 0.04;
    edge.castShadow = band.receiveShadow = true;
    this.ribbon.position.set(0, RIBBON_Y, 0.2);
    this.ribbon.add(edge, band);
    for (let n = 0; n < PEGS; n++) {
      const bead = new Mesh(beadGeometry(kit, 'berry'), this.shine);
      bead.castShadow = true;
      bead.visible = false;
      this.beads.push(bead);
      this.ribbon.add(bead);
    }
    this.tilda = new Tilda(kit);
    scene.add(this.ribbon, this.tilda.root, this.fx);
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
    camera.position.set(0, 1.5 + Math.sin(TILT) * distance, Math.cos(TILT) * distance);
    camera.lookAt(0, 1.5, 0);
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
    const state: ThreadState = calm
      ? { pattern: 0, threaded: PEGS, flight: 0, away: 0 }
      : threadState(t);
    const { beads, tilda, ribbon } = this;
    if (state.pattern !== this.pattern) {
      this.pattern = state.pattern;
      PATTERNS[state.pattern].forEach((id, n) => {
        beads[n].geometry = beadGeometry(this.kit, id);
      });
    }
    if (state.threaded !== this.seen) {
      this.seen = state.threaded;
      if (state.threaded > 0) this.sparkle(state.threaded - 1);
    }
    const cheer = state.threaded === PEGS && !calm ? t % 0.4 : -1;
    beads.forEach((bead, n) => {
      const x = (n - (PEGS - 1) / 2) * PITCH;
      const flying = n === state.threaded && state.flight > 0.15;
      bead.visible = n < state.threaded || flying;
      const k = flying ? clamp01((state.flight - 0.15) / 0.85) : 1;
      const e = easeOut(k);
      bead.position.set(
        x * (0.4 + 0.6 * e),
        (1 - e) * -1.3 + 0.9 * 4 * k * (1 - k) * 0.4,
        0.14 + 1.6 * (1 - e),
      );
      bead.rotation.z = (1 - e) * -2.4;
      bead.scale.setScalar(0.74 * (flying ? easeOutBack(Math.min(1, k * 2)) : 1));
    });
    ribbon.scale.x = Math.max(0.001, 1 - smooth(state.away));

    // Tilda hops along the beam, over the peg that is next.
    const at = Math.min(PEGS - 1, state.threaded);
    const goal = calm ? 0 : (at - (PEGS - 1) / 2) * PITCH;
    this.x = approach(this.x, goal, 11, dt);
    const hop =
      calm || state.threaded === PEGS ? 0 : Math.sin(clamp01(state.flight / 0.5) * Math.PI);
    const jump = cheer >= 0 ? Math.abs(Math.sin(cheer * 7.8)) * 0.22 : 0;
    tilda.root.position.set(this.x, BEAM_Y + 0.15 + hop * 0.18 + jump, 0.02);
    this.wings = approach(this.wings, cheer >= 0 ? 1 : hop * 0.35, 12, dt);
    tilda.setWings(this.wings, cheer >= 0 ? Math.sin(t * 24) * 0.3 : 0);
    tilda.head.rotation.set(cheer >= 0 ? -0.15 : 0.3, calm ? 0 : Math.sin(t * 0.9) * 0.25, 0);
    const land = calm ? 1 : impactSquash(state.flight, 0.5, 0.14, 0.4);
    tilda.body.scale.set(1 / Math.sqrt(land), land, 1 / Math.sqrt(land));
    tilda.setEyes(!calm && t % 3.1 > 2.98 ? 0 : 1);
    this.fx.update(dt);
  }

  private sparkle(peg: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.55;
    spec.size = 0.26;
    spec.grow = -0.5;
    spec.drag = 3;
    spec.color.set(beadLook(PATTERNS[Math.max(0, this.pattern)][peg]).color);
    const x = (peg - (PEGS - 1) / 2) * PITCH;
    for (let n = 0; n < 10; n++) {
      const turn = (n / 10) * Math.PI * 2;
      this.fx.emit(x, RIBBON_Y, 0.6, Math.cos(turn) * 1.8, Math.sin(turn) * 1.8, 0.3);
    }
  }

  override dispose() {
    this.scene.environment?.dispose();
    super.dispose();
    this.shine.dispose();
    this.kit.dispose();
  }
}
