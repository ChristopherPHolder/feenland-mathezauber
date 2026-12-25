import {
  type AmbientLight,
  Color,
  type DirectionalLight,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  type Scene,
  Shape,
  Vector2,
  type Vector3,
} from 'three';
import { approach, clamp01, easeOutBack, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { BRONZE } from './clock-frame';
import { type Kit, PIP_LID, type PipModel } from './clock-models';

/** Where the candle stands: on its shelf left of the face, below the bell. */
const CANDLE = { x: -1.32, y: -0.84, z: 0.36 };
const WAX_HEIGHT = 0.7;
/** The burn share from which the flame gutters and Pip fights the sleep. */
const LATE = 0.75;
const FIREFLIES = 8;
/** One of Pip's nods, from drooping to the start awake, in seconds. */
export const NOD = 2.3;
const FLAME_NEW = new Color('#ffb347');
const FLAME_LOW = new Color('#ff5a36');
const HALO = new Color('#ffb861');
const EMBER = new Color('#ff4a24');
const PANE = new Color('#ffcf66');
const FIREFLY = new Color('#e8ff8a');
/** What the evening multiplies onto the sky of the hour, and the colours of its light. */
const SKY_DUSK = new Color('#ff9f86');
const SKY_DARK = new Color('#3b3f86');
const LIGHT_DUSK = new Color('#ffb98a');
const LIGHT_DARK = new Color('#8f9cf0');
const WHITE = new Color('#ffffff');

const scatter = (n: number): number => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

/** How much wax is left for a burn share: a stub stays when it is out. */
export const waxShare = (burn: number): number =>
  burn < 0 ? 1 : 0.14 + 0.86 * (1 - clamp01(burn));

/** How far Pip's head has sunk in a nod, 0 to 1: slowly down, then up with a start. */
export const nodAt = (t: number): number => {
  const k = (t % NOD) / NOD;
  return k < 0.8 ? smooth(k / 0.8) : 1 - easeOutBack((k - 0.8) / 0.2);
};

/** The light of the hour, before the candle has its say. */
export interface HourLight {
  sun: number;
  fill: number;
  readonly fillColor: Color;
  /** 0 by day, 1 at night: the sky is dark already then. */
  stars: number;
}

export interface EveningState {
  /** How far the candle has burnt down (0 … 1, 1 is out), or -1 without one. */
  readonly burn: number;
  /** The time on the clock is right: the candle is lit again. */
  readonly solved: boolean;
  readonly turn: number;
}

/**
 * The candle's evening over the Clock Tower. The whole scene follows the candle: as it burns down
 * the light turns warm and low, in the last quarter the flame gutters, and when it goes out the
 * tower lies in the dark, with stars, fireflies and Pip asleep. A right time lights the candle again
 * and, house by house, the whole village.
 *
 * No moon comes up: in this game the moon means "at night", and the evening is not a hint.
 */
export class ClockEvening {
  readonly root = new Group();
  /** 0 is the light of the hour, 1 the dark once the candle is out. */
  dark = 0;
  private readonly candle = new Group();
  private readonly wax: Mesh;
  private readonly waxPaint = new MeshStandardMaterial({
    color: '#fff1d6',
    roughness: 0.55,
    emissive: '#ff9a3c',
    emissiveIntensity: 0,
  });
  private readonly top = new Group();
  private readonly flame = new Group();
  private readonly flamePaint = new MeshBasicMaterial({ color: FLAME_NEW, toneMapped: false });
  private readonly corePaint = new MeshBasicMaterial({ color: '#fff6c4', toneMapped: false });
  private readonly tongue: LatheGeometry;
  private readonly lamp = new PointLight('#ffad55', 0, 6, 1.4);
  private readonly snores = new Group();
  private readonly snore: ExtrudeGeometry;
  private readonly snorePaint = new MeshBasicMaterial({
    color: '#e9dcff',
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  /** Pinned: the candle's halo, the ember, one glow per village window, the fireflies. */
  private readonly fx: ParticleSystem;
  private share = 1;
  private turn = -1;
  private out = false;
  private outAt = -100;
  private litAt = -100;
  private villageAt = -1;
  private wisp = 0;
  private spark = 0;
  private readonly glow: number[];

  constructor(
    kit: Kit,
    private readonly scene: Scene,
    private readonly sun: DirectionalLight,
    private readonly fill: AmbientLight,
    private readonly sky: MeshBasicMaterial,
    /** The middle of every village window. */
    private readonly panes: readonly Vector3[],
  ) {
    this.world = scene.environmentIntensity;
    this.sunColor = sun.color.clone();
    this.glow = panes.map(() => 0);
    this.fx = new ParticleSystem({ capacity: 90, pinned: 2 + panes.length + FIREFLIES });

    const shelf = new Mesh(kit.box, kit.mat('#8a5a3c'));
    shelf.scale.set(0.66, 0.07, 0.36);
    shelf.position.set(0.04, -0.06, -0.04);
    const bronze = kit.mat(BRONZE, { metalness: 0.6, roughness: 0.35 });
    const dish = new Mesh(kit.cylinder, bronze);
    dish.scale.set(0.24, 0.05, 0.24);
    const grip = kit.blob(bronze, 0.05, 0.05, 0.03, 0.26, 0.02, 0);
    this.wax = new Mesh(kit.cylinder, this.waxPaint);
    // The soft rim of the wax with a few drips, and the wick: they sink with the wax.
    this.top.add(kit.blob(this.waxPaint, 0.128, 0.035, 0.128));
    for (const [x, long, z] of [
      [-0.09, 0.09, 0.08],
      [0.03, 0.06, 0.115],
      [0.1, 0.075, 0.06],
    ] as const)
      this.top.add(kit.blob(this.waxPaint, 0.026, long, 0.026, x, -long * 0.6, z));
    const wick = new Mesh(kit.cylinder, kit.mat('#3b2c2a'));
    wick.scale.set(0.012, 0.08, 0.012);
    wick.position.y = 0.06;
    this.tongue = new LatheGeometry(
      [
        [0, 0],
        [0.5, 0.12],
        [0.62, 0.28],
        [0.46, 0.52],
        [0.2, 0.78],
        [0, 1],
      ].map(([x, y]) => new Vector2(x, y)),
      14,
    );
    const outer = new Mesh(this.tongue, this.flamePaint);
    outer.scale.set(0.12, 0.29, 0.1);
    const core = new Mesh(this.tongue, this.corePaint);
    core.scale.set(0.065, 0.16, 0.06);
    core.position.set(0, 0.015, 0.05);
    this.flame.add(outer, core);
    this.flame.position.y = 0.07;
    this.top.add(wick, this.flame);
    this.candle.add(shelf, dish, grip, this.wax, this.top);
    this.candle.position.set(CANDLE.x, CANDLE.y, CANDLE.z);
    this.lamp.position.set(CANDLE.x + 0.1, CANDLE.y, CANDLE.z + 0.55);

    const z = new Shape();
    for (const [index, [x, y]] of [
      [0, 1],
      [0.8, 1],
      [0.8, 0.82],
      [0.3, 0.2],
      [0.8, 0.2],
      [0.8, 0],
      [0, 0],
      [0, 0.18],
      [0.5, 0.8],
      [0, 0.8],
    ].entries())
      if (index) z.lineTo(x!, y!);
      else z.moveTo(x!, y!);
    this.snore = new ExtrudeGeometry(z, { depth: 0.1, bevelEnabled: false });
    for (let nr = 0; nr < 3; nr++) this.snores.add(new Mesh(this.snore, this.snorePaint));
    this.candle.visible = this.snores.visible = this.fx.visible = false;
    this.root.add(this.candle, this.lamp, this.snores, this.fx);
  }
  private readonly world: number;
  private readonly sunColor: Color;

  update(dt: number, t: number, calm: boolean, state: EveningState, hour: HourLight) {
    const { burn, solved, turn } = state;
    const timed = burn >= 0;
    const out = timed && burn >= 1 && !solved;
    if (turn !== this.turn) {
      this.turn = turn;
      this.share = waxShare(burn);
      this.villageAt = -1;
    }
    if (out && !this.out) {
      this.outAt = t;
      this.wisp = 0;
    }
    if (solved && this.villageAt < 0 && timed && (this.out || this.dark > 0.3)) this.villageAt = t;
    if (this.out && !out && timed) {
      this.litAt = t;
      if (!calm) this.flare();
    }
    this.out = out;
    const dusk = solved || !timed ? 0 : 0.55 * smooth(clamp01((burn - 0.25) / 0.7));
    const goal = out ? 1 : dusk;
    this.dark = calm ? goal : approach(this.dark, goal, out ? 3 : 2.6, dt);
    if (this.dark < 0.002) this.dark = 0;
    const late = timed && !out && !solved ? clamp01((burn - LATE) / 0.2) : 0;
    this.light(t, calm, late, hour);
    this.burnDown(dt, t, calm, burn, late, timed && !out);
    this.shine(dt, t, calm, timed);
    if (!calm && out) this.curl(dt, t);
    this.fx.update(dt);
    this.fx.visible = timed || this.dark > 0;
  }

  /** House by house, the village has its lights on after a right time in the dark. */
  windowLit(index: number, t: number, calm: boolean): boolean {
    return this.villageAt >= 0 && (calm || t - this.villageAt > 0.35 + index * 0.13);
  }

  /** Pip: wide awake by day, nodding off over the last of the candle, asleep in the dark. */
  sleep(pip: PipModel, dt: number, t: number, calm: boolean, burn: number, ringAge: number) {
    const asleep = this.out && ringAge > 0.8;
    const tired =
      asleep || burn < 0 || ringAge < 0.8 || !this.candle.visible
        ? 0
        : smooth(clamp01((burn - 0.55) / 0.35));
    const nod = calm ? 0.6 : nodAt(t);
    const blink = !calm && t % 4.2 > 4.05;
    const shut = asleep || blink ? 1 : tired * (0.35 + 0.6 * nod);
    for (const lid of pip.lids) {
      lid.scale.y = shut > 0.02 ? PIP_LID : 0.001;
      lid.position.y = 0.02 + (1 - shut) * 0.3;
    }
    pip.cap.visible = asleep;
    pip.head.rotation.x = approach(
      pip.head.rotation.x,
      asleep ? 0.34 : tired * nod * 0.4,
      asleep ? 4 : 14,
      dt,
    );
    const breath = asleep && !calm ? Math.sin(t * 1.9) : 0;
    pip.root.rotation.z = approach(pip.root.rotation.z, asleep ? 0.1 : 0, 4, dt);
    pip.root.scale.y = pip.root.scale.x * (1 + breath * 0.025);

    this.snores.visible = asleep;
    if (!asleep) return;
    const { x, y, z } = pip.root.position;
    this.snores.children.forEach((letter, nr) => {
      const k = calm ? 0.25 + nr * 0.28 : ((t - this.outAt) / 3.4 + nr / 3) % 1;
      const size = (0.09 + 0.13 * k) * (calm ? 1 : smooth(clamp01(Math.min(k, 1 - k) * 6)));
      letter.scale.setScalar(Math.max(0.001, size));
      letter.position.set(
        x + 0.12 + k * 0.34 + (calm ? 0 : Math.sin(k * 8 + nr) * 0.04),
        y + 0.62 + k * 0.72,
        z + 0.2,
      );
      letter.rotation.z = -0.14 + (calm ? 0 : Math.sin(k * 6 + nr) * 0.16);
    });
  }

  /** The light sinks with the candle; the face and its numbers stay easy to read. */
  private light(t: number, calm: boolean, late: number, hour: HourLight) {
    const { dark } = this;
    const dusk = clamp01(dark / 0.55);
    const night = smooth(clamp01((dark - 0.55) / 0.45));
    // At night the sky is dark as it is.
    const day = 1 - 0.75 * hour.stars;
    this.sky.color
      .copy(WHITE)
      .lerp(SKY_DUSK, dusk * day)
      .lerp(SKY_DARK, night * day);
    this.sun.color.copy(this.sunColor).lerp(LIGHT_DUSK, dusk).lerp(LIGHT_DARK, night);
    // A gutter of the flame, slow enough that it never flashes.
    const gutter = calm ? 0 : late * (0.5 + 0.5 * Math.sin(t * 8) * Math.sin(t * 5.3));
    const level = 1 - (0.22 * dusk + 0.36 * night + 0.1 * gutter) * (1 - 0.5 * hour.stars);
    this.sun.intensity = hour.sun * level;
    this.fill.color.copy(hour.fillColor).lerp(LIGHT_DARK, 0.7 * night);
    this.fill.intensity = hour.fill * level;
    this.scene.environmentIntensity = this.world * (1 - 0.18 * dusk - 0.3 * night);
    this.lamp.intensity = this.flameSize(t) * (0.7 + 3.4 * dusk) * (1 - 0.35 * gutter);
    this.lamp.color.copy(FLAME_NEW).lerp(FLAME_LOW, late * 0.5);
  }

  private flameSize(t: number): number {
    if (!this.candle.visible || this.out) return 0;
    return Math.max(0, easeOutBack(clamp01((t - this.litAt) / 0.5)));
  }

  /** The wax sinks; the flame flickers, and near the end it leaps, ducks and spits sparks. */
  private burnDown(dt: number, t: number, calm: boolean, burn: number, late: number, lit: boolean) {
    this.candle.visible = burn >= 0;
    if (burn < 0) return;
    this.share = calm ? waxShare(burn) : approach(this.share, waxShare(burn), 3, dt);
    const height = WAX_HEIGHT * this.share;
    this.wax.scale.set(0.125, height, 0.125);
    this.wax.position.y = height / 2;
    this.top.position.y = height;
    this.waxPaint.emissiveIntensity = lit ? 0.12 + 0.3 * this.dark : 0;
    this.flame.visible = lit;
    this.lamp.position.y = CANDLE.y + height + 0.2;
    if (!lit) return;
    const size = calm ? 1 : this.flameSize(t);
    const leap = calm
      ? 0
      : Math.sin(t * 13) * 0.07 + late * (Math.sin(t * 9) * Math.sin(t * 5.7) * 0.42 + 0.1);
    this.flame.scale.set(size * (1 - leap * 0.4), size * (1 + leap), size);
    this.flame.rotation.z = calm ? 0 : Math.sin(t * 3.1) * 0.05 + late * Math.sin(t * 7.3) * 0.3;
    this.flamePaint.color.copy(FLAME_NEW).lerp(FLAME_LOW, late);
    if (calm || late < 0.05) return;
    this.spark += dt * late * 7;
    while (this.spark > 1) {
      this.spark--;
      const spec = this.fx.spec.reset();
      spec.life = 0.7;
      spec.size = 0.055;
      spec.fall = 1.8;
      spec.color.copy(FLAME_NEW);
      const side = Math.random() - 0.5;
      this.fx.emit(
        CANDLE.x,
        CANDLE.y + height + 0.2,
        CANDLE.z + 0.1,
        side * 1.3,
        0.7 + Math.random() * 0.6,
        0.2,
      );
    }
  }

  /** The halo round the flame, the ember on the wick, the lit windows and the fireflies. */
  private shine(dt: number, t: number, calm: boolean, timed: boolean) {
    const { fx, dark } = this;
    if (!timed && dark === 0) {
      fx.hide();
      return;
    }
    const wick = CANDLE.y + WAX_HEIGHT * this.share + 0.1;
    const size = calm ? (this.out ? 0 : 1) : this.flameSize(t);
    const beat = calm ? 1 : 1 + Math.sin(t * 9) * 0.05;
    fx.pin(
      0,
      CANDLE.x,
      wick + 0.1,
      CANDLE.z + 0.12,
      (0.8 + dark * 1.7) * beat,
      HALO,
      size * (0.35 + dark * 0.6),
    );
    const ember = this.out ? clamp01(1 - (t - this.outAt) / 5) : 0;
    fx.pin(1, CANDLE.x, wick, CANDLE.z + 0.05, 0.16, EMBER, calm ? 0 : ember);
    for (const [nr, pane] of this.panes.entries())
      fx.pin(2 + nr, pane.x, pane.y, pane.z + 0.5, 2.6, PANE, this.glow[nr]! * 0.75);
    const night = smooth(clamp01((dark - 0.7) / 0.3));
    for (let nr = 0; nr < FIREFLIES; nr++) {
      const side = nr % 2 ? 1 : -1;
      const go = calm ? 0 : t * 0.5;
      fx.pin(
        2 + this.panes.length + nr,
        side * (1.75 + scatter(nr + 2) * 1.5) + Math.sin(go + nr * 2) * 0.3,
        -1.15 + scatter(nr + 7) * 2.3 + Math.sin(go * 1.7 + nr) * 0.2,
        0.5,
        0.2,
        FIREFLY,
        night * (calm ? 0.8 : 0.45 + 0.45 * Math.sin(t * 1.6 + nr * 1.9)),
      );
    }
  }

  /** The glow of village window `index`: only the dark lets it show. */
  paneGlow(index: number, lit: boolean, dt: number) {
    const goal = lit ? Math.max(this.dark, this.villageAt >= 0 ? 0.7 : 0) : 0;
    this.glow[index] = approach(this.glow[index]!, goal, 9, dt);
  }

  /** Smoke from the wick: a puff as it goes out, then a thin curl. */
  private curl(dt: number, t: number) {
    const since = t - this.outAt;
    if (since > 6) return;
    this.wisp += dt * (since < 0.35 ? 30 : 7 * (1 - since / 6));
    while (this.wisp > 1) {
      this.wisp--;
      const spec = this.fx.spec.reset();
      spec.shape = ParticleShape.Smoke;
      spec.life = 2.1;
      spec.size = since < 0.35 ? 0.24 : 0.13;
      spec.grow = 1.9;
      spec.alpha = 0.5;
      spec.fadeIn = 0.15;
      spec.cover = 0.8;
      spec.drag = 0.6;
      spec.curl = 0.16;
      spec.curlRate = 3;
      spec.color.set('#c9c4d6');
      const push = since < 0.35 ? 0.5 : 0.05;
      this.fx.emit(
        CANDLE.x,
        CANDLE.y + WAX_HEIGHT * this.share + 0.12,
        CANDLE.z + 0.08,
        (Math.random() - 0.5) * push,
        0.5 + Math.random() * 0.15,
        0.05,
      );
    }
  }

  /** Lit again: the flame springs up with a ring of sparks. */
  private flare() {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.9;
    spec.size = 0.16;
    spec.fall = 0.8;
    spec.drag = 1.5;
    spec.color.copy(PANE);
    for (let nr = 0; nr < 16; nr++) {
      const turn = (nr / 16) * Math.PI * 2;
      const push = nr % 2 ? 1.5 : 1;
      this.fx.emit(
        CANDLE.x,
        CANDLE.y + 0.25,
        CANDLE.z + 0.2,
        Math.cos(turn) * push,
        Math.sin(turn) * push,
        0.1,
      );
    }
  }

  dispose() {
    this.fx.dispose();
    this.lamp.dispose();
    this.tongue.dispose();
    this.snore.dispose();
    for (const paint of [this.waxPaint, this.flamePaint, this.corePaint, this.snorePaint])
      paint.dispose();
  }
}
