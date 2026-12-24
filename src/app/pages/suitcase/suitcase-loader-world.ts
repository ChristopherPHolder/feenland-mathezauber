import { CircleGeometry, Group, Mesh, PMREMGenerator, Vector3 } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { approach, clamp01, easeOutBack, smooth, Spring } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit, middleOf, thingMesh } from './suitcase-models';
import { buildCase, CASE, type CaseModel, LID_OPEN } from './suitcase-room';
import { type Thing, thing } from './suitcase-things';

const THINGS: readonly Thing[] = [thing('teddy'), thing('ball'), thing('sunglasses'), thing('hat')];
/** One thing hops into the case every so many seconds, then the lid snaps shut on them. */
export const HOP_SECONDS = 0.62;
export const SHUT_SECONDS = 1.5;
export const LOOP_SECONDS = THINGS.length * HOP_SECONDS + SHUT_SECONDS;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;

export interface PackState {
  /** How far each thing has flown, 0 on the floor to 1 in the case. */
  readonly flown: readonly number[];
  readonly open: boolean;
  /** How far the things have popped back up beside the case, for the next round. */
  readonly back: number;
}

/** What is going on at time `t` of the loop: in they hop, clap!, and out again. */
export function packState(t: number): PackState {
  const into = ((t % LOOP_SECONDS) + LOOP_SECONDS) % LOOP_SECONDS;
  const shut = into - THINGS.length * HOP_SECONDS;
  return {
    flown: THINGS.map((_, index) => clamp01((into - index * HOP_SECONDS) / (HOP_SECONDS * 0.9))),
    open: shut < 0.12 || shut > 1,
    back: clamp01((shut - 1.02) / 0.42),
  };
}

/**
 * Pack My Suitcase's loading scene: four things hop into an open suitcase, the lid claps shut,
 * and up they pop for another go. Under calm motion the case stands open and full.
 */
export class SuitcaseLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly luggage: CaseModel;
  private readonly things: { readonly pivot: Group; readonly middle: number }[] = [];
  private readonly lid = new Spring(LID_OPEN, { frequency: 2.6, damping: 0.4 });
  private readonly squash = new Spring(1, { frequency: 3.4, damping: 0.3 });
  private readonly fx = new ParticleSystem({ capacity: 120 });
  private readonly from = new Vector3();
  private readonly to = new Vector3();
  private wasOpen = true;
  private sway = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 26, shadows: true, shadowSoftness: 3, toneMapping: 'neutral' });
    const { kit, scene } = this;
    this.fill.intensity = 0.7;
    this.sun.color.set('#fff0d8');
    this.sun.intensity = 2.3;
    this.sun.position.set(-4, 9, 8);
    const studio = new PMREMGenerator(this.renderer);
    scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.55;
    studio.dispose();
    const shade = this.sun.shadow.camera;
    shade.left = -4;
    shade.right = 4;
    shade.top = 4;
    shade.bottom = -4;

    const rug = new Mesh(new CircleGeometry(2.5, 56), kit.mat('#f7b3c4', { roughness: 0.95 }));
    const inner = new Mesh(new CircleGeometry(2.2, 56), kit.mat('#fff1d6', { roughness: 0.95 }));
    rug.position.y = -0.012;
    for (const disc of [rug, inner]) {
      disc.rotation.x = -Math.PI / 2;
      disc.scale.y = 0.62;
      disc.receiveShadow = true;
      scene.add(disc);
    }
    this.luggage = buildCase(kit);
    scene.add(this.luggage.root, this.fx);
    for (const one of THINGS) {
      const mesh = thingMesh(kit, one);
      const middle = middleOf(mesh);
      mesh.position.y = -middle;
      const pivot = new Group();
      pivot.add(mesh);
      scene.add(pivot);
      this.things.push({ pivot, middle });
    }
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    // As big as fits above the loader's "Loading…" pill.
    const { width, height, camera } = this;
    const floor = height / 2 + PILL_CLEAR;
    const pixels = Math.min((width * 0.9) / 5.1, (floor - height * 0.1) / 2.9);
    const distance = height / (2 * Math.tan((camera.fov * Math.PI) / 360) * pixels);
    camera.position.set(0, 0.7 + distance * 0.27, distance * 0.963);
    camera.lookAt(0, 0.7, 0);
    // The rug's front edge stands on the floor line.
    camera.setViewOffset(width, height, 0, height / 2 + pixels * 1.15 - floor, width, height);
  }

  protected update(dt: number, t: number) {
    const calm = this.calm;
    const state: PackState = calm
      ? { flown: THINGS.map(() => 1), open: true, back: 0 }
      : packState(t);
    const { root, lid, body } = this.luggage;
    body.position.y = (CASE.base + CASE.lid) / 2;
    if (state.open) {
      if (!this.wasOpen) this.squash.kick(2.4);
      lid.rotation.x = Math.min(0, this.lid.step(dt, LID_OPEN));
    } else {
      const value = approach(this.lid.value, 0, 22, dt);
      if (this.lid.value < -0.12 && value >= -0.12) {
        this.squash.kick(-2.8);
        this.clap();
      }
      this.lid.snap(value);
      lid.rotation.x = value;
    }
    this.wasOpen = state.open;
    const tall = this.squash.step(dt, 1);
    root.scale.set(1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall));
    this.sway = calm ? 0 : Math.sin(t * 1.7) * 0.03;
    root.rotation.y = this.sway;

    this.things.forEach(({ pivot, middle }, index) => {
      const k = state.flown[index];
      const side = index % 2 ? 1 : -1;
      const near = index < 2;
      this.from.set(side * (near ? 1.72 : 1.35), middle * 0.72, near ? 0.15 : 0.95);
      this.to.set((index - 1.5) * 0.4, 0.5, index % 2 ? -0.1 : 0.1);
      const shown = state.back > 0 ? easeOutBack(state.back) : 1;
      if (state.back > 0) {
        pivot.position.copy(this.from);
        pivot.scale.setScalar(0.72 * Math.max(0.01, shown));
        pivot.rotation.y = 0;
      } else {
        const go = smooth(k);
        pivot.position.lerpVectors(this.from, this.to, go);
        pivot.position.y += Math.sin(Math.PI * k) * 1.15;
        pivot.scale.setScalar(0.72 - 0.16 * go);
        pivot.rotation.y = go * Math.PI * 2;
      }
      // Under the lid nothing shows.
      pivot.visible = state.back > 0 || state.open || this.lid.value < -0.5;
    });
    this.fx.update(dt);
  }

  /** The lid claps shut: a puff out of both sides. */
  private clap() {
    const spec = this.fx.spec;
    for (let index = 0; index < 22; index++) {
      spec.reset();
      const star = index % 3 === 0;
      spec.shape = star ? ParticleShape.Star : ParticleShape.Puff;
      spec.life = 0.7;
      spec.size = star ? 0.2 : 0.18;
      spec.drag = 1.6;
      spec.fall = star ? 3 : 0;
      spec.cover = star ? 0.4 : 0.7;
      spec.color.set(star ? '#ffc93c' : '#fff3df');
      const side = index % 2 ? 1 : -1;
      this.fx.emit(
        side * (0.3 + Math.random() * 0.6),
        0.5,
        0.6,
        side * (0.6 + Math.random() * 1.8),
        0.6 + Math.random() * 1.8,
        0.4,
      );
    }
  }

  override dispose() {
    this.luggage.dispose();
    this.scene.environment?.dispose();
    super.dispose();
    this.kit.dispose();
  }
}
