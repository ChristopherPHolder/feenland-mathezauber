import {
  type AmbientLight,
  Color,
  ConeGeometry,
  type DirectionalLight,
  Euler,
  type Fog,
  Group,
  InstancedMesh,
  type HemisphereLight,
  Matrix4,
  Mesh,
  type MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  type Scene,
  Vector3,
} from 'three';
import { approach, clamp01, easeOutBack, smooth } from '../../shared/three/motion';
import { ParticleShape, type ParticleSystem } from '../../shared/three/particles';
import { CABIN, type Cabin, type Kit } from './gondola-models';

/** The share of the time from which the wind picks up. */
const LATE = 0.75;
/** Under the front edge of the station roof, and under the edge of the cabin's own roof. */
const ROOF_ICICLES = 15;
const CABIN_ICICLES = 11;
const DRIFTS = 16;
/** The storm front's puffs: x, y, z and size, a wide bank with a ragged lower edge. */
const PUFFS = [
  [0, 0, 0, 1],
  [0.95, 0.15, 0.1, 0.85],
  [-0.95, 0.1, -0.1, 0.85],
  [0.4, 0.55, 0, 0.75],
  [-0.45, 0.5, 0.15, 0.7],
  [1.7, 0, 0, 0.7],
  [-1.75, -0.02, 0.05, 0.72],
  [2.35, 0.12, 0, 0.5],
  [-2.4, 0.1, 0, 0.5],
  [1.35, 0.6, -0.2, 0.6],
  [-1.3, 0.58, -0.2, 0.62],
  [0.6, -0.25, 0.3, 0.55],
  [-0.7, -0.28, 0.3, 0.52],
] as const;
const CLEAR = new Color('#ffffff');
const CLOUD_DARK = new Color('#66728c');
const SKY_GREY = new Color('#a9b8d2');
const SKY_STORM = new Color('#6d80ab');
const FOG_STORM = new Color('#a7b7d2');
const LIGHT_STORM = new Color('#b9ccff');

const scatter = (n: number): number => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

export interface StormState {
  /** How much of the time is gone, 0 to 1 (0 without a pace). */
  readonly share: number;
  /** The time is up: the storm is over the station. */
  readonly over: boolean;
  /** The turn is right: the sky clears. */
  readonly solved: boolean;
}

/**
 * The snowstorm that comes with the pace: a dark front rolls over the mountain, snow piles up on
 * the roofs and the deck, in the last quarter gusts swing the cabins, and when the time is up
 * the blizzard is there, with icicles and a frozen cocoa. A right answer lets the sun out: the snow
 * slides off the roofs and the icicles drop.
 *
 * It keeps behind the cable and above it: no cabin that may be counted is ever hidden.
 */
export class GondolaStorm {
  readonly root = new Group();
  /** How frozen everybody is, 0 to 1: bunnies and Gusti shiver by it. */
  cold = 0;
  /** How hard the wind blows, 0 to 1. */
  gusts = 0;
  private front = 0;
  private pile = 0;
  private ice = 0;
  private over = false;
  private thawAt = -100;
  private flakes = 0;
  private readonly paint = new MeshStandardMaterial({ color: '#ffffff', roughness: 1 });
  private readonly snow = new MeshStandardMaterial({
    color: '#ffffff',
    roughness: 1,
    emissive: '#c9dcff',
    emissiveIntensity: 0.12,
  });
  private readonly frost = new MeshStandardMaterial({
    color: '#ffffff',
    roughness: 1,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  private readonly icePaint = new MeshStandardMaterial({
    color: '#cfeaff',
    roughness: 0.12,
    metalness: 0.1,
    emissive: '#7fc4ff',
    emissiveIntensity: 0.25,
  });
  private readonly cloud: InstancedMesh;
  private readonly roofLoad: Mesh;
  private readonly roofCone = new ConeGeometry(1, 1, 4);
  private readonly deck = new PlaneGeometry(12.4, 4.5);
  private readonly drifts: InstancedMesh;
  private readonly spikes = new ConeGeometry(1, 1, 7).translate(0, -0.5, 0);
  private readonly roofIcicles: InstancedMesh;
  private readonly cabinIcicles: InstancedMesh;
  /** The load on the cabin at the station; it moves to the cabin of the turn. */
  private readonly cap = new Group();
  private readonly slab: Mesh;
  private readonly dome: Mesh;
  private readonly day: {
    sun: number;
    fill: number;
    world: number;
    color: Color;
    fog: Color;
  };
  private readonly matrix = new Matrix4();
  private readonly at = new Vector3();
  private readonly size = new Vector3();
  private readonly turn = new Quaternion();
  private readonly angles = new Euler();

  constructor(
    kit: Kit,
    private readonly scene: Scene,
    private readonly sun: DirectionalLight,
    private readonly fill: AmbientLight | HemisphereLight,
    private readonly sky: MeshBasicMaterial,
    private readonly fx: ParticleSystem,
  ) {
    this.day = {
      sun: sun.intensity,
      fill: fill.intensity,
      world: scene.environmentIntensity,
      color: sun.color.clone(),
      fog: (scene.fog as Fog).color.clone(),
    };
    this.cloud = new InstancedMesh(kit.ball, this.paint, PUFFS.length);
    this.roofLoad = new Mesh(this.roofCone, this.snow);
    this.roofLoad.rotation.y = Math.PI / 4;
    const frost = new Mesh(this.deck, this.frost);
    frost.rotation.x = -Math.PI / 2;
    frost.position.set(0.8, 0.006, 0);
    frost.receiveShadow = true;
    this.drifts = new InstancedMesh(kit.ball, this.snow, DRIFTS);
    this.drifts.receiveShadow = true;
    this.roofIcicles = new InstancedMesh(this.spikes, this.icePaint, ROOF_ICICLES);
    this.cabinIcicles = new InstancedMesh(this.spikes, this.icePaint, CABIN_ICICLES);
    for (const mesh of [this.cloud, this.drifts, this.roofIcicles, this.cabinIcicles])
      mesh.frustumCulled = false;
    this.slab = new Mesh(kit.cabinRoof, this.snow);
    this.dome = new Mesh(kit.hemisphere, this.snow);
    this.cap.add(this.slab, this.dome, this.cabinIcicles);
    this.root.add(this.cloud, this.roofLoad, frost, this.drifts, this.roofIcicles);
    this.root.visible = this.cap.visible = false;
  }

  /** The cabin at the station carries the snow; without one there is nothing to pile up on. */
  settleOn(cabin: Cabin | undefined) {
    if (!cabin) this.cap.removeFromParent();
    else if (this.cap.parent !== cabin.body) cabin.body.add(this.cap);
  }

  /** How far a cabin hanging at `x` leans in the wind, in radians. */
  lean(t: number, x: number): number {
    return this.gusts * (0.035 + Math.sin(t * 2.7 + x) * 0.07 + Math.sin(t * 4.9 + x * 2) * 0.022);
  }

  /** How far the cable jumps up and down. */
  jump(t: number): number {
    return this.gusts * Math.sin(t * 7.3) * 0.045;
  }

  update(dt: number, t: number, calm: boolean, state: StormState) {
    const { share, over, solved } = state;
    if (this.over && solved) {
      this.thawAt = t;
      if (!calm) this.slide();
    }
    if (over && !solved && !this.over && !calm) this.burst();
    this.over = over && !solved;
    const ease = (from: number, to: number, speed: number) =>
      calm ? to : approach(from, to, speed, dt);
    const near = solved ? 0 : share;
    this.front = ease(this.front, near, solved ? 1.8 : 3);
    this.pile = ease(this.pile, near === 0 ? 0 : clamp01((near - 0.15) / 0.85), solved ? 7 : 2);
    this.cold = ease(this.cold, this.over ? 1 : 0, 3);
    this.ice = calm ? this.cold : clamp01(this.ice + (this.over ? dt * 1.1 : -dt * 2.2));
    const late = solved ? 0 : smooth(clamp01((share - LATE) / 0.2));
    this.gusts = calm ? 0 : approach(this.gusts, this.over ? 0.55 : late, 3, dt);
    this.root.visible = this.front > 0.004 || this.cold > 0.004;
    this.cap.visible = this.pile > 0.02;
    this.light();
    if (this.cap.visible) this.load();
    this.hang(t, calm);
    if (!this.root.visible) return;
    this.roll(t, calm);
    this.cover();
    if (!calm && this.gusts > 0.05) this.blow(dt);
  }

  /** The sky greys over and the light turns cold; everything on the deck stays easy to see. */
  private light() {
    const { front, cold, day } = this;
    const grey = smooth(front);
    this.sky.color.copy(CLEAR).lerp(SKY_GREY, grey).lerp(SKY_STORM, cold);
    this.sun.color.copy(day.color).lerp(LIGHT_STORM, 0.5 * grey + 0.5 * cold);
    this.sun.intensity = day.sun * (1 - 0.3 * grey - 0.26 * cold);
    this.fill.intensity = day.fill * (1 - 0.1 * grey - 0.12 * cold);
    this.scene.environmentIntensity = day.world * (1 - 0.14 * grey - 0.16 * cold);
    (this.scene.fog as Fog).color.copy(day.fog).lerp(FOG_STORM, 0.6 * grey + 0.4 * cold);
  }

  /** The front rolls in from the right, high behind the cable, wider and darker all the time. */
  private roll(t: number, calm: boolean) {
    const { front } = this;
    const come = front * (2 - front);
    const wide = 2.2 + front * 1.7;
    this.paint.color.copy(CLEAR).lerp(CLOUD_DARK, smooth(front) * 0.85 + this.cold * 0.15);
    for (const [nr, [x, y, z, s]] of PUFFS.entries()) {
      const bob = calm ? 0 : Math.sin(t * (0.8 + this.gusts * 2.4) + nr * 1.7) * 0.05;
      this.at.set(24 - come * 21.5 + x * wide, 10.6 + (y + bob) * 1.75, -9.5 + z * 2);
      this.size.set(s * wide * 0.78, s * 1.5, s * 1.7);
      this.cloud.setMatrixAt(nr, this.matrix.compose(this.at, this.turn.identity(), this.size));
    }
    this.cloud.instanceMatrix.needsUpdate = true;
  }

  /** Snow on the station roof grows out over its edges, and drifts lie along the deck. */
  private cover() {
    const { pile } = this;
    this.roofLoad.visible = this.drifts.visible = pile > 0.02;
    const reach = 2.5 + pile * 0.56;
    const tall = 0.42 + pile * 0.74;
    this.roofLoad.scale.set(reach, tall, reach * 0.6);
    this.roofLoad.position.set(-1.7, 4.67 - pile * 0.5 + tall / 2, -0.95);
    // Only a dusting: white bunnies must stand out from it.
    this.frost.opacity = 0.26 * pile;
    if (!this.drifts.visible) return;
    for (let nr = 0; nr < DRIFTS; nr++) {
      // Along the railing at the back, never where a bunny stands.
      const x = -4.7 + (nr / (DRIFTS - 1)) * 11.2 + (scatter(nr) - 0.5) * 0.5;
      const big = pile * (0.7 + scatter(nr + 30) * 0.6);
      this.at.set(x, 0, -2.1 + scatter(nr + 60) * 0.35);
      this.size.set(0.3 + 0.4 * big, 0.02 + 0.34 * big, 0.2 + 0.26 * big);
      this.drifts.setMatrixAt(nr, this.matrix.compose(this.at, this.turn.identity(), this.size));
    }
    this.drifts.instanceMatrix.needsUpdate = true;
  }

  /** The white load on the cabin's roof. */
  private load() {
    const { pile } = this;
    const { width, height, depth } = CABIN;
    this.slab.scale.set(1.01, 0.3 + pile * 1.15, 1.02);
    this.slab.position.set(0, height + 0.02 + pile * 0.13, 0);
    this.dome.scale.set(width * 0.44, 0.16 + pile * 0.4, depth * 0.48);
    this.dome.position.set(0, height + 0.04 + pile * 0.24, 0);
  }

  /** Icicles shoot out of both roof edges one after another; at a right answer they fall. */
  private hang(t: number, calm: boolean) {
    const fall = this.over || calm ? 0 : clamp01((t - this.thawAt) / 0.7);
    const show = this.ice > 0.004;
    this.roofIcicles.visible = this.cabinIcicles.visible = show;
    if (!show) return;
    for (const [mesh, count, wide, y, z, long] of [
      [this.roofIcicles, ROOF_ICICLES, 4.0, 4.12, 0.27, 0.62],
      [this.cabinIcicles, CABIN_ICICLES, 2.5, CABIN.height - 0.24, CABIN.depth / 2 + 0.09, 0.21],
    ] as const) {
      const middle = mesh === this.roofIcicles ? -1.7 : 0;
      for (let nr = 0; nr < count; nr++) {
        const start = scatter(nr + 5) * 0.55;
        const grown = this.over ? easeOutBack(clamp01((this.ice - start) / 0.45)) : 1;
        const tall = Math.max(0.001, long * (0.4 + 0.6 * scatter(nr + 17)) * grown * (1 - fall));
        const x = ((nr + 0.5) / count - 0.5) * wide + (scatter(nr + 40) - 0.5) * 0.12;
        const thick = 0.028 + tall * 0.075;
        this.at.set(middle + x, y - fall * fall * (2.2 + scatter(nr)), z);
        this.angles.set(0, 0, fall * (scatter(nr + 3) - 0.5) * 2);
        mesh.setMatrixAt(
          nr,
          this.matrix.compose(
            this.at,
            this.turn.setFromEuler(this.angles),
            this.size.set(thick, tall, thick),
          ),
        );
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  private flake(x: number, y: number, z: number, speed: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Disc;
    spec.life = 1.7;
    spec.size = 0.1 + Math.random() * 0.12;
    spec.cover = 1;
    spec.alpha = 0.95;
    spec.fadeIn = 0.1;
    spec.curl = 1.1;
    spec.curlRate = 4;
    spec.color.copy(CLEAR);
    this.fx.emit(x, y, z, -speed, -1.6 - Math.random() * 1.6, 0);
  }

  /** Flakes driven across the picture by the gusts. */
  private blow(dt: number) {
    this.flakes += dt * this.gusts * 44;
    while (this.flakes > 1) {
      this.flakes--;
      this.flake(
        -2 + Math.random() * 13,
        2.4 + Math.random() * 6,
        -4 + Math.random() * 6,
        5 + Math.random() * 4,
      );
    }
  }

  /** The storm is here: a wall of snow sweeps over the station. */
  private burst() {
    for (let nr = 0; nr < 80; nr++)
      this.flake(
        4 + Math.random() * 7,
        0.6 + Math.random() * 7,
        -3 + Math.random() * 5,
        8 + Math.random() * 5,
      );
  }

  /** The sun is back: the snow slides off both roofs in a cloud of glitter. */
  private slide() {
    for (let nr = 0; nr < 54; nr++) {
      const spec = this.fx.spec.reset();
      const cabin = nr % 2 === 0;
      spec.shape = nr % 5 === 0 ? ParticleShape.Sparkle : ParticleShape.Smoke;
      spec.life = 0.9 + Math.random() * 0.5;
      spec.size = nr % 5 === 0 ? 0.24 : 0.34;
      spec.grow = 0.7;
      spec.fall = 6;
      spec.drag = 0.8;
      spec.cover = nr % 5 === 0 ? 0 : 1;
      spec.color.set(nr % 5 === 0 ? '#ffe9a8' : '#ffffff');
      const x = -1.7 + (Math.random() - 0.5) * (cabin ? 2.6 : 4);
      this.fx.emit(
        x,
        cabin ? 2.6 : 4.3,
        cabin ? 0.55 : 0.2,
        (x + 1.7) * 0.8,
        0.6 + Math.random() * 0.9,
        0.8,
      );
    }
  }

  dispose() {
    this.cap.removeFromParent();
    for (const part of [
      this.paint,
      this.snow,
      this.frost,
      this.icePaint,
      this.roofCone,
      this.deck,
      this.spikes,
      this.cloud,
      this.drifts,
      this.roofIcicles,
      this.cabinIcicles,
    ])
      part.dispose();
  }
}
