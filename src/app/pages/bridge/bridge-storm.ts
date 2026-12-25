import {
  type AmbientLight,
  Color,
  type DirectionalLight,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  type MeshStandardMaterial,
  type Object3D,
  Quaternion,
  RingGeometry,
  type Scene,
  Vector3,
} from 'three';
import { approach, clamp01, easeOut, easeOutBack } from '../../shared/three/motion';
import { ParticleShape, type ParticleSystem } from '../../shared/three/particles';
import { Rain } from './bridge-fx';
import { type Kit, TONES } from './bridge-models';

/** How far the river rises: with the clouds, in the gusts before the rain, and in the rain. */
export const FLOOD = { clouds: 0.03, gusts: 0.06, rain: 0.12 } as const;
/** How hard it rains all over the river, next to the shower under Benno's cloud. */
const DOWNPOUR = 150;
const RINGS = 40;
const RING_TIME = 0.85;
/** The river on the picture: its back and its front edge. */
const RIVER = { back: -4, front: 0.2 } as const;

/** A number between 0 and 1 for every whole number, always the same one. */
const scatter = (n: number): number => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

export interface Weather {
  /** Share of the cloud's way left, or null without a timer and once the gap is mended. */
  readonly timer: number | null;
  readonly raining: boolean;
  /** Half of the river the camera sees, and how high up its picture ends. */
  readonly edge: number;
  readonly top: number;
}

/** The last quarter before the rain, 0 to 1. */
export const gustiness = ({ timer, raining }: Pick<Weather, 'timer' | 'raining'>): number =>
  raining || timer === null ? 0 : clamp01((0.25 - timer) / 0.2);

/** How high the river stands over its usual level. */
export function riverLevel(weather: Pick<Weather, 'timer' | 'raining'>): number {
  const { timer, raining } = weather;
  if (raining) return FLOOD.clouds + FLOOD.gusts + FLOOD.rain;
  return timer === null ? 0 : FLOOD.clouds * (1 - timer) + FLOOD.gusts * gustiness(weather);
}

/**
 * What the weather does to the whole river, not only under Benno's cloud: the light fades, gusts
 * bend the reeds and chase leaves over the water, and the river rises. When the cloud is there it
 * pours, rings spread on the water, and Benno puts a lily leaf on his head. A mended gap brings
 * the sun back and lets the river fall.
 */
export class BridgeStorm {
  private readonly pour = new Rain(DOWNPOUR, '#dff2ff', 0.62);
  private readonly ringShape = new RingGeometry(0.72, 1, 22).rotateX(-Math.PI / 2);
  private readonly ringPaint = new MeshBasicMaterial({
    color: '#f2fbff',
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });
  private readonly rings = new InstancedMesh(this.ringShape, this.ringPaint, RINGS);
  private readonly hat: Group;
  /** How dark, how gusty and how wet it is, 0 to 1 each. */
  private dark = 0;
  gusts = 0;
  private wet = 0;
  private leafDue = 0;
  private hatOn = 0;
  private readonly light: {
    readonly sun: number;
    readonly fill: number;
    readonly world: number;
    readonly sunColor: Color;
  };
  private readonly cold = new Color('#b9cdea');
  private readonly calmWater = new Color(TONES.water);
  private readonly highWater = new Color('#4d8fb3');
  private readonly matrix = new Matrix4();
  private readonly place = new Vector3();
  private readonly size = new Vector3();
  private readonly flat = new Quaternion();

  constructor(
    kit: Kit,
    private readonly scene: Scene,
    private readonly sun: DirectionalLight,
    private readonly fill: AmbientLight,
    /** Everything that floats on the river, and its colour. */
    private readonly river: readonly Object3D[],
    private readonly water: MeshStandardMaterial,
    /** Bunches of reeds; each bends as one. */
    private readonly reeds: readonly Mesh[],
    head: Group,
    private readonly fx: ParticleSystem,
  ) {
    this.light = {
      sun: sun.intensity,
      fill: fill.intensity,
      world: scene.environmentIntensity,
      sunColor: sun.color.clone(),
    };
    this.pour.long = 2.3;
    this.rings.frustumCulled = false;
    this.rings.renderOrder = 2;
    for (const bunch of reeds) bunch.matrixAutoUpdate = false;
    this.hat = buildLeafHat(kit);
    head.add(this.hat);
    scene.add(this.pour, this.rings);
  }

  update(dt: number, t: number, calm: boolean, weather: Weather) {
    const { timer, raining, edge, top } = weather;
    const ease = (from: number, to: number, speed: number) =>
      calm ? to : approach(from, to, speed, dt);
    this.gusts = calm ? 0 : approach(this.gusts, gustiness(weather), 3, dt);
    this.wet = ease(this.wet, raining ? 1 : 0, raining ? 2.6 : 3.4);
    this.dark = ease(this.dark, raining ? 1 : timer === null ? 0 : (1 - timer) * 0.55, 2);
    const { gusts, wet, dark, light } = this;

    this.sun.intensity = light.sun * (1 - 0.62 * dark);
    this.sun.color.copy(light.sunColor).lerp(this.cold, dark);
    this.fill.intensity = light.fill * (1 - 0.2 * dark);
    this.scene.environmentIntensity = light.world * (1 - 0.4 * dark);
    this.water.color.copy(this.calmWater).lerp(this.highWater, dark);

    const swell = calm ? 0 : (Math.sin(t * 3.1) + Math.sin(t * 5.3)) * 0.012 * (gusts + wet);
    this.level = ease(this.level, riverLevel(weather), 1.6);
    for (const part of this.river) part.position.y = this.level + swell;

    // The reeds stand in the ground, so a gust leans them over from the foot up.
    this.reeds.forEach((bunch, nr) => {
      const wind = calm
        ? 0
        : 0.03 * Math.sin(t * 1.3 + nr) +
          gusts * (0.42 + 0.3 * Math.sin(t * 5 + nr * 1.9)) +
          wet * (0.14 + 0.07 * Math.sin(t * 3 + nr * 1.9));
      const { x } = bunch.position;
      bunch.matrix.set(1, wind, 0, x, 0, 1 - wind * wind * 0.2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
      bunch.matrixWorldNeedsUpdate = true;
    });

    this.pour.fall(calm ? 0 : t, wet, edge * 0.06, top, -1.6, this.level, edge * 1.08, 2.4);
    this.moveRings(t, calm ? 0 : Math.max(wet, gusts * 0.3), edge);
    this.wearHat(dt, t, raining, calm);

    if (gusts < 0.15) return;
    this.leafDue += dt * 11 * gusts;
    while (this.leafDue > 1) {
      this.leafDue -= 1;
      this.blowLeaf(edge);
    }
  }
  private level = 0;

  private moveRings(t: number, much: number, edge: number) {
    const count = Math.round(RINGS * clamp01(much));
    this.rings.count = count;
    this.rings.visible = count > 0;
    if (!count) return;
    for (let nr = 0; nr < count; nr++) {
      const time = t / RING_TIME + nr * 0.618034;
      const lap = Math.floor(time);
      const k = time - lap;
      // Every lap the drop lands somewhere else, spread without dice.
      const x = scatter(nr + lap * 57) * 2 - 1;
      const z = scatter(nr * 3 + lap * 91 + 0.5);
      const wide = (0.06 + 0.24 * easeOut(k)) * (1 - k * k * k);
      this.place.set(x * edge, this.level + 0.035, RIVER.back + (RIVER.front - RIVER.back) * z);
      this.rings.setMatrixAt(
        nr,
        this.matrix.compose(this.place, this.flat, this.size.set(wide, 1, wide)),
      );
    }
    this.rings.instanceMatrix.needsUpdate = true;
  }

  private wearHat(dt: number, t: number, raining: boolean, calm: boolean) {
    this.hatOn = calm ? (raining ? 1 : 0) : approach(this.hatOn, raining ? 1 : 0, 7, dt);
    const { hat, hatOn } = this;
    hat.visible = hatOn > 0.02;
    hat.scale.setScalar(Math.max(0.01, calm ? 1 : easeOutBack(hatOn)));
    hat.position.y = 0.3 + (1 - hatOn) * 0.5;
    hat.rotation.z = -0.1 + (calm ? 0 : Math.sin(t * 7) * 0.025);
  }

  private blowLeaf(edge: number) {
    const spec = this.fx.spec.reset();
    const leaf = Math.random() < 0.6;
    spec.shape = leaf ? ParticleShape.Crumb : ParticleShape.Streak;
    spec.life = 1.5;
    spec.size = leaf ? 0.15 : 0.7;
    spec.cover = leaf ? 1 : 0;
    spec.alpha = leaf ? 1 : 0.2;
    spec.curl = leaf ? 1 : 0;
    spec.curlRate = 6;
    spec.fadeIn = 0.12;
    spec.color.set(leaf ? (Math.random() < 0.5 ? '#e2a63a' : '#8dbb4e') : '#ffffff');
    this.fx.emit(
      -edge - 0.4 + Math.random() * edge * 1.2,
      1.4 + Math.random() * 2.4,
      -3.6 + Math.random() * 2,
      5 + Math.random() * 3,
      -0.2,
      0,
    );
  }

  dispose() {
    this.pour.release();
    this.rings.dispose();
    this.ringShape.dispose();
    this.ringPaint.dispose();
  }
}

/** A big lily leaf with its flower, just right against the rain. */
function buildLeafHat(kit: Kit): Group {
  const hat = new Group();
  const leaf = kit.bake('leaf-hat', () => {
    const group = new Group();
    const green = kit.mat('#5fb767');
    const vein = kit.mat('#8fd38c');
    group.add(kit.blob(green, 0.5, 0.07, 0.46, 0, 0, 0));
    for (let nr = 0; nr < 6; nr++) {
      const turn = (nr / 6) * Math.PI * 2 + 0.3;
      group.add(
        kit.rod(
          vein,
          new Vector3(0, 0.065, 0),
          new Vector3(Math.sin(turn) * 0.42, 0.035, Math.cos(turn) * 0.38),
          0.014,
          0.008,
        ),
      );
    }
    for (let nr = 0; nr < 6; nr++) {
      const turn = (nr / 6) * Math.PI * 2;
      group.add(
        kit.blob(
          kit.mat('#f6a5c0'),
          0.06,
          0.05,
          0.06,
          0.16 + Math.sin(turn) * 0.07,
          0.1,
          0.1 + Math.cos(turn) * 0.07,
        ),
      );
    }
    group.add(kit.blob(kit.mat('#ffe08a'), 0.045, 0.05, 0.045, 0.16, 0.13, 0.1));
    return group;
  });
  leaf.castShadow = true;
  hat.add(leaf);
  hat.visible = false;
  return hat;
}
