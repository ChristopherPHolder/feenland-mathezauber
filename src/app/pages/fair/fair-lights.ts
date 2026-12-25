import {
  AdditiveBlending,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
  type Texture,
} from 'three';
import { approach, clamp01, easeOutBack } from '../../shared/three/motion';
import { ParticleShape, type ParticleSystem } from '../../shared/three/particles';
import type { FairFrame } from './fair-frame';
import { BULB_TONES, bulbOrder, isLit, RESTLESS_FROM } from './fair-layout';

const FLIES = 16;
const DARK = new Color('#5a5278');
/** From the middle bulb to the last one when the lights come back on. */
const WAVE = 0.7;
const HIDDEN = new Matrix4().makeScale(0, 0, 0);

export interface Bulb {
  readonly at: Vector3;
  readonly size: number;
}

/**
 * The string lights of a stall that works against the lantern. They go out one after another from
 * both ends to the middle, and evening falls behind the stall. When the time is up the last one
 * pops: it is dark blue night and the fireflies come out. A right answer switches all of them on
 * again in a wave. What stands on the counter is in front of the dusk and stays easy to see.
 */
export class StringLights {
  readonly root = new Group();
  /** How dark it is, 0 to 1. */
  dusk = 0;
  /** When the last bulb popped, or -10. */
  outAt = -10;
  private bulbs?: InstancedMesh;
  private halos?: InstancedMesh;
  private readonly flies: InstancedMesh;
  private readonly veil: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly ball = new SphereGeometry(1, 12, 10);
  private readonly card = new PlaneGeometry(1, 1);
  private readonly paint = new MeshBasicMaterial({ toneMapped: false });
  private readonly shine: MeshBasicMaterial;
  private readonly glimmer: MeshBasicMaterial;
  private spots: readonly Bulb[] = [];
  private order: readonly number[] = [];
  private levels = new Float32Array(0);
  private waveAt = -10;
  private wasSolved = false;
  private readonly flyRoom = { x: 1, low: 0, high: 1, z: 0, size: 1 };
  private readonly matrix = new Matrix4();
  private readonly tint = new Color();
  private readonly tones = BULB_TONES.map((tone) => new Color(tone));

  constructor(
    private readonly fx: ParticleSystem,
    glow: Texture | null,
  ) {
    const light = { map: glow, transparent: true, depthWrite: false, toneMapped: false } as const;
    this.shine = new MeshBasicMaterial({ ...light, blending: AdditiveBlending });
    this.glimmer = new MeshBasicMaterial({
      ...light,
      color: '#e6ff8a',
      blending: AdditiveBlending,
    });
    this.veil = new Mesh(
      this.card,
      new MeshBasicMaterial({
        color: '#0b1038',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.flies = new InstancedMesh(this.card, this.glimmer, FLIES);
    this.flies.frustumCulled = false;
    this.flies.renderOrder = 1;
    // Before everything else that lets light through; the moon stays over it.
    this.veil.renderOrder = -2;
    this.root.add(this.veil, this.flies);
    this.root.visible = false;
  }

  /** Hangs the bulbs (from left to right) and says where the dusk and the fireflies are. */
  hang(
    spots: readonly Bulb[],
    veil: { at: Vector3; width: number; height: number },
    flies: { x: number; low: number; high: number; z: number; size: number },
  ) {
    if (this.bulbs?.count !== spots.length) {
      this.drop();
      this.bulbs = new InstancedMesh(this.ball, this.paint, spots.length);
      this.halos = new InstancedMesh(this.card, this.shine, spots.length);
      this.bulbs.frustumCulled = this.halos.frustumCulled = false;
      this.root.add(this.bulbs, this.halos);
      this.levels = new Float32Array(spots.length).fill(1);
      this.order = bulbOrder(spots.length);
    }
    this.spots = spots;
    this.veil.position.copy(veil.at);
    this.veil.scale.set(veil.width, veil.height, 1);
    Object.assign(this.flyRoom, flies);
    spots.forEach(({ at, size }, n) => {
      this.matrix.makeScale(size, size * 1.2, size).setPosition(at);
      this.bulbs!.setMatrixAt(n, this.matrix);
    });
    this.bulbs!.instanceMatrix.needsUpdate = true;
  }

  update(frame: FairFrame, dt: number, t: number, calm: boolean) {
    this.root.visible = frame.timed;
    const { bulbs, halos, spots } = this;
    if (!frame.timed || !bulbs || !halos) {
      this.dusk = 0;
      this.outAt = -10;
      return;
    }
    const over = frame.gone;
    if (over !== this.outAt > -10) {
      this.outAt = over ? t : -10;
      if (over && !calm) this.pop();
    }
    if (frame.solved && !this.wasSolved) this.waveAt = t;
    this.wasSolved = frame.solved;
    const gone = frame.timer === null ? 0 : 1 - frame.timer;
    // Evening falls slowly; the night comes with the pop, and goes with the wave of light.
    const goal = over ? 1 : gone * 0.55;
    this.dusk = calm ? goal : approach(this.dusk, goal, over ? 7 : 3.5, dt);
    this.veil.material.opacity = this.dusk * 0.74;

    const count = spots.length;
    const restless = calm || over ? 0 : clamp01((gone - RESTLESS_FROM) / (1 - RESTLESS_FROM));
    const age = t - this.waveAt;
    for (let n = 0; n < count; n++) {
      const rank = this.order[n];
      // The wave runs outwards from the middle, where the last bulb hangs.
      const turn = age - ((count - 1 - rank) / count) * WAVE;
      const waiting = !calm && turn < 0 && this.levels[n] < 0.5;
      const on = !over && isLit(rank, count, gone) && !waiting;
      this.levels[n] = calm ? +on : approach(this.levels[n], +on, on ? 16 : 9, dt);
      let level = this.levels[n];
      if (restless && level > 0.5) {
        // The ones that are left flicker, each in its own time.
        const beat = Math.sin(t * (17 + (n % 5) * 3) + n * 2.4) + Math.sin(t * 7.3 + n);
        if (beat > 1.5 - restless) level *= 0.35;
      }
      const flash = !calm && turn > 0 && turn < 0.5 ? 1 + (0.5 - turn) * 2.4 : 1;
      this.tint.copy(DARK).lerp(this.tones[n % this.tones.length], level);
      bulbs.setColorAt(n, this.tint);
      const { at, size } = spots[n];
      const wide =
        size * (4.6 + 2.4 * this.dusk) * level * flash * (0.94 + 0.06 * easeOutBack(level));
      this.matrix.makeScale(wide, wide, 1).setPosition(at.x, at.y, at.z + size * 1.2);
      halos.setMatrixAt(n, wide > 0.001 ? this.matrix : HIDDEN);
      halos.setColorAt(n, this.tint.copy(this.tones[n % this.tones.length]).multiplyScalar(0.62));
    }
    bulbs.instanceColor!.needsUpdate = true;
    halos.instanceColor!.needsUpdate = true;
    halos.instanceMatrix.needsUpdate = true;
    this.moveFlies(over, dt, t, calm);
  }
  private shown = 0;

  /** They drift about behind the counter, in front of the dark fair, never over what counts. */
  private moveFlies(over: boolean, dt: number, t: number, calm: boolean) {
    this.shown = calm ? +over : approach(this.shown, +over, over ? 1.4 : 5, dt);
    this.flies.visible = this.shown > 0.01;
    if (!this.flies.visible) return;
    const { x, low, high, z, size } = this.flyRoom;
    const now = calm ? 0 : t;
    for (let n = 0; n < FLIES; n++) {
      const across = ((n * 0.618034) % 1) * 2 - 1;
      const up = (n * 0.754877) % 1;
      const blink = calm ? 1 : 0.55 + 0.45 * Math.sin(now * (1.7 + (n % 4) * 0.4) + n * 2.1);
      const wide = size * (0.7 + (n % 3) * 0.2) * this.shown * blink;
      this.matrix
        .makeScale(wide, wide, 1)
        .setPosition(
          across * x + Math.sin(now * 0.5 + n * 1.9) * x * 0.07,
          low + up * (high - low) + Math.sin(now * 0.8 + n * 2.7) * (high - low) * 0.07,
          z,
        );
      this.flies.setMatrixAt(n, this.matrix);
    }
    this.flies.instanceMatrix.needsUpdate = true;
  }

  /** The middle bulb bursts into sparks. */
  private pop() {
    const { at, size } = this.spots[this.order.indexOf(this.spots.length - 1)];
    for (let n = 0; n < 26; n++) {
      const spec = this.fx.spec.reset();
      const a = (n / 26) * Math.PI * 2;
      const speed = 1.6 + (n % 4) * 0.7;
      spec.shape = n % 3 ? ParticleShape.Sparkle : ParticleShape.Glow;
      spec.life = 0.55 + (n % 4) * 0.14;
      spec.size = size * (n % 3 ? 2 : 3.4);
      spec.drag = 1.8;
      spec.fall = 5;
      spec.color.set(n % 2 ? '#ffe9a0' : '#ffb347');
      this.fx.emit(at.x, at.y, at.z + 0.1, Math.cos(a) * speed, Math.sin(a) * speed + 0.6, 0.3);
    }
    const flash = this.fx.spec.reset();
    flash.shape = ParticleShape.Glow;
    flash.life = 0.32;
    flash.size = size * 22;
    flash.color.set('#fff0c0');
    this.fx.emit(at.x, at.y, at.z + 0.1, 0, 0, 0);
  }

  private drop() {
    for (const mesh of [this.bulbs, this.halos]) {
      mesh?.removeFromParent();
      mesh?.dispose();
    }
  }
  dispose() {
    this.drop();
    this.flies.dispose();
  }
}
