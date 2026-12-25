import {
  type AmbientLight,
  CanvasTexture,
  Color,
  type DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  type Scene,
  SRGBColorSpace,
} from 'three';
import { approach, easeOutBack, impactSquash, smooth } from '../../shared/three/motion';
import { ParticleShape, type ParticleSystem } from '../../shared/three/particles';
import type { GardenPose } from './garden-layout';
import { type GardenKit, hash } from './garden-models';

/** The light through the evening: a golden sun, the garden's own twilight, the dark. */
const LIGHT = {
  gold: { sun: new Color('#ffb35c'), sunPower: 3.5, fill: new Color('#ffd3a0'), fillPower: 2 },
  dusk: { sun: new Color('#e4a8c8'), sunPower: 1.7, fill: new Color('#a9a4ec'), fillPower: 1.5 },
  dark: { sun: new Color('#7f97ff'), sunPower: 1.15, fill: new Color('#8f9cf2'), fillPower: 1.45 },
} as const;

const CRICKETS = 3;
/** Seconds between one cricket coming in and the next. */
const AFTER = 0.22;
const HOP = 0.62;

export interface EveningState {
  /** How much of the evening is gone, 0 to 1; null without a timer. */
  readonly gone: number | null;
  /** The last firefly has left: it is night until the turn is solved. */
  readonly dark: boolean;
}

interface Cricket {
  readonly root: Group;
  readonly body: Group;
  readonly wings: Object3D;
  /** Where it sits, and the way it came from. */
  x: number;
  z: number;
  fromX: number;
}

/** Tree tops along the front edge of a long shadow, soft enough to creep over the stones. */
function shadeTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d');
  if (c) {
    // Drawn small steps wide instead of blurred: Safari ignores a canvas filter.
    for (let step = 0; step < 14; step++) {
      const grow = 14 - step * 2;
      c.fillStyle = 'rgba(255,255,255,0.16)';
      c.beginPath();
      c.rect(0, 0, 176 + grow, 256);
      for (let k = 0; k < 6; k++) {
        const r = 26 + hash(k, 71) * 14 + grow;
        c.moveTo(180 + r, k * 46 + 12);
        c.arc(180 + hash(k, 72) * 16, k * 46 + 12, r, 0, Math.PI * 2);
      }
      c.fill();
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/**
 * The evening that comes over the garden while the fireflies wait: a golden low sun, the long
 * shadow of the trees creeping across the stones, and night once the last firefly has left. Then
 * three crickets hop up beside the cut-out and sing until the turn is solved. Without a timer
 * nothing of it is there.
 */
export class GardenEvening {
  private readonly shadeMap = shadeTexture();
  private readonly shade: Mesh<GardenKit['flat'], MeshBasicMaterial>;
  private readonly crickets: Cricket[] = [];
  /** How far the evening's light has replaced the garden's own, 0 to 1. */
  private there = 0;
  private gone = 0;
  private night = 0;
  private cameAt = -100;
  private leftAt = -100;
  private singing = 0;
  private readonly sunColor = new Color();
  private readonly fillColor = new Color();

  constructor(
    kit: GardenKit,
    scene: Scene,
    private readonly fx: ParticleSystem,
  ) {
    this.shade = new Mesh(
      kit.flat,
      new MeshBasicMaterial({
        map: this.shadeMap,
        color: '#0b1238',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    // Over the blank stones and under every stone that shows a number: those stay bright.
    this.shade.position.y = 0.096;
    this.shade.renderOrder = 2;
    this.shade.visible = false;
    scene.add(this.shade);
    for (let index = 0; index < CRICKETS; index++) {
      const cricket = buildCricket(kit);
      cricket.root.visible = false;
      this.crickets.push(cricket);
      scene.add(cricket.root);
    }
  }

  /** How dark it is, for what shines at night: the numbered stones and the pool of moonlight. */
  get darkness(): number {
    return this.night;
  }

  /** The crickets come up around `spots`, places where no number lies. */
  fall(spots: readonly { readonly x: number; readonly z: number }[], t: number) {
    this.cameAt = t;
    this.leftAt = -100;
    const middle = spots.reduce((sum, spot) => sum + spot.x, 0) / spots.length;
    this.crickets.forEach((cricket, index) => {
      const spot = spots[index % spots.length]!;
      cricket.x = spot.x;
      cricket.z = spot.z;
      cricket.fromX = spot.x + (spot.x < middle ? -2.4 : 2.4);
    });
  }

  /** Solved after all: the crickets spring away and the light comes back. */
  clear(t: number) {
    if (this.cameAt > this.leftAt) this.leftAt = t;
  }

  update(
    dt: number,
    t: number,
    calm: boolean,
    state: EveningState,
    view: GardenPose & { readonly half: number },
    sun: DirectionalLight,
    fill: AmbientLight,
  ) {
    const on = state.gone !== null;
    const pace = calm ? 30 : 3;
    this.there = approach(this.there, on ? 1 : 0, pace, dt);
    this.gone = approach(this.gone, state.gone ?? 0, pace, dt);
    this.night = approach(this.night, state.dark ? 1 : 0, calm ? 30 : 2.6, dt);
    this.light(sun, fill);
    this.creep(t, calm, view);
    this.sing(dt, t, calm);
  }

  private light(sun: DirectionalLight, fill: AmbientLight) {
    const { there, gone, night } = this;
    if (there < 0.004) return;
    const { gold, dusk, dark } = LIGHT;
    const late = smooth(gone);
    this.sunColor.copy(gold.sun).lerp(dusk.sun, late).lerp(dark.sun, night);
    this.fillColor.copy(gold.fill).lerp(dusk.fill, late).lerp(dark.fill, night);
    const mix = (from: number, mid: number, to: number) =>
      from + (mid - from) * late + (to - (from + (mid - from) * late)) * night;
    const sunPower = mix(gold.sunPower, dusk.sunPower, dark.sunPower);
    const fillPower = mix(gold.fillPower, dusk.fillPower, dark.fillPower);
    sun.color.lerp(this.sunColor, there);
    sun.intensity += (sunPower - sun.intensity) * there;
    fill.color.lerp(this.fillColor, there);
    fill.intensity += (fillPower - fill.intensity) * there;
  }

  /** The trees' shadow: in from the left, half over at the end, and all over at nightfall. */
  private creep(t: number, calm: boolean, view: GardenPose & { readonly half: number }) {
    const shade = this.shade;
    const shown = this.there * (0.3 + 0.16 * this.gone + 0.04 * this.night);
    shade.visible = shown > 0.01;
    if (!shade.visible) return;
    const wide = view.half * 6;
    // In the last quarter the wind shakes the trees.
    const restless = calm ? 0 : Math.max(0, this.gone - 0.75) * 4 * (1 - this.night);
    const sway = Math.sin(t * 7.3) * 0.12 + Math.sin(t * 11.9) * 0.07;
    const front = view.half * (-1.05 + 1.15 * this.gone + 2 * this.night) + restless * sway;
    // The texture's front edge lies at about four fifths of its width.
    shade.position.x = view.x + front - wide * 0.3;
    shade.position.z = view.z;
    shade.scale.set(wide, 1, view.half * 4.2);
    shade.material.opacity = shown;
  }

  private sing(dt: number, t: number, calm: boolean) {
    const leaving = this.leftAt > this.cameAt;
    this.crickets.forEach((cricket, index) => {
      const here = (t - this.cameAt - index * AFTER) / HOP;
      const away = leaving ? (t - this.leftAt - index * 0.08) / HOP : 0;
      const root = cricket.root;
      root.visible = this.cameAt > 0 && here > 0 && away < 1;
      if (calm) root.visible = this.cameAt > 0 && !leaving;
      if (!root.visible) return;
      const come = calm ? 1 : smooth(here);
      const go = calm ? 0 : Math.max(0, smooth(away));
      const side = Math.sign(cricket.fromX - cricket.x);
      root.position.set(
        cricket.x + (cricket.fromX - cricket.x) * (1 - come) + side * go * 3.2,
        0.17 +
          (come < 1 ? Math.sin(come * Math.PI) * 1.1 : 0) +
          (go > 0 ? Math.sin(go * Math.PI * 0.6) * 1.8 : 0),
        cricket.z,
      );
      // They sit up a little, so their faces show from above.
      root.rotation.set(-0.45, -side * 0.45 + (go > 0 ? side * 1.4 : 0), 0);
      root.scale.setScalar(1.25 * (calm ? 1 : Math.max(0.001, easeOutBack(Math.min(1, here * 2)))));
      cricket.body.scale.y = calm ? 1 : impactSquash(t, this.cameAt + index * AFTER + HOP, 0.3);
      // They sing in turns: the wings whirr and the body bobs.
      const song = !calm && here > 1.4 && Math.sin(t * 2.6 + index * 2.1) > 0.1;
      cricket.wings.rotation.z = song ? Math.sin(t * 46) * 0.2 : 0;
      cricket.body.rotation.x = song ? -0.16 + Math.sin(t * 23) * 0.04 : 0;
    });
    if (calm || this.cameAt < 0 || leaving || t - this.cameAt < 1.2) return;
    this.singing -= dt;
    if (this.singing > 0) return;
    this.singing = 0.42;
    const cricket = this.crickets[Math.floor(t * 2.4) % CRICKETS]!;
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Note;
    spec.life = 1.5;
    spec.size = 0.34;
    spec.fadeIn = 0.15;
    spec.curl = 0.5;
    spec.curlRate = 4;
    spec.cover = 0.7;
    spec.color.set('#d9ff8a');
    const side = Math.sign(cricket.fromX - cricket.x);
    this.fx.emit(cricket.x + side * 0.25, 0.65, cricket.z, side * 0.35, 0.75, -0.3);
  }

  dispose() {
    this.shadeMap.dispose();
    this.shade.material.dispose();
  }
}

/** A round green cricket looking up at the camera, with long feelers and folded back legs. */
function buildCricket(kit: GardenKit): Cricket {
  const green = kit.mat('#8fce3f', { emissive: '#3c6a14', emissiveIntensity: 0.55 });
  const pale = kit.mat('#d6f08c', { emissive: '#5d7a20', emissiveIntensity: 0.4 });
  const dark = kit.mat('#2c3b1c');
  const white = kit.mat('#ffffff', { emissive: '#8890a0', emissiveIntensity: 0.4 });
  const root = new Group();
  const body = new Group();
  root.add(body);
  body.add(kit.blob(green, 0.17, 0.15, 0.27, 0, 0.17, -0.1));
  body.add(kit.blob(pale, 0.12, 0.09, 0.16, 0, 0.13, 0.04));
  body.add(kit.blob(green, 0.2, 0.18, 0.17, 0, 0.29, 0.17));
  for (const side of [-1, 1]) {
    body.add(kit.blob(white, 0.082, 0.09, 0.06, side * 0.095, 0.38, 0.27));
    body.add(kit.blob(dark, 0.045, 0.052, 0.03, side * 0.085, 0.39, 0.32));
    const thigh = new Mesh(kit.cylinder, green);
    thigh.scale.set(0.045, 0.34, 0.045);
    thigh.position.set(side * 0.2, 0.22, -0.14);
    thigh.rotation.set(-0.75, 0, side * -0.25);
    const shin = new Mesh(kit.cylinder, dark);
    shin.scale.set(0.02, 0.36, 0.02);
    shin.position.set(side * 0.25, 0.17, -0.2);
    shin.rotation.set(0.5, 0, side * 0.2);
    const feeler = new Mesh(kit.cylinder, dark);
    feeler.scale.set(0.012, 0.42, 0.012);
    feeler.position.set(side * 0.13, 0.52, 0.1);
    feeler.rotation.set(-0.45, 0, side * -0.45);
    body.add(thigh, shin, feeler);
  }
  for (const side of [-1, 1])
    body.add(kit.blob(kit.mat('#ff9fb8'), 0.03, 0.02, 0.02, side * 0.13, 0.28, 0.31));
  const wings = new Group();
  for (const side of [-1, 1]) {
    const wing = kit.blob(pale, 0.09, 0.02, 0.24, side * 0.06, 0.32, -0.16);
    wing.rotation.z = side * -0.35;
    wings.add(wing);
  }
  body.add(wings);
  return { root, body, wings, x: 0, z: 0, fromX: 0 };
}
