import {
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  Vector2,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  approach,
  clamp01,
  easeOutBack,
  impactSquash,
  Spring,
  squashStretch,
} from '../../shared/three/motion';
import { mergeStatic } from './potion-merge';

/** How long a cheer lasts: crouch, hop, land. */
const CHEER = 0.95;
/** The foam lands on Olli this long after the cauldron boiled over. */
const SPLAT = 0.3;
/** Blobs of foam on the head (a hat and a beard) and on the body: x, y, z and size. */
const HAT = [
  [0, 0.46, 0.05, 0.27],
  [-0.26, 0.4, 0.08, 0.2],
  [0.27, 0.38, 0.06, 0.21],
  [0.08, 0.66, 0.02, 0.18],
  [-0.12, 0.42, 0.3, 0.15],
  [0.16, 0.41, 0.29, 0.13],
  [-0.12, -0.2, 0.44, 0.12],
  [0.1, -0.22, 0.45, 0.13],
  [0, -0.32, 0.42, 0.11],
] as const;
const COAT = [
  [-0.46, 0.92, 0.12, 0.17],
  [0.48, 0.88, 0.14, 0.18],
  [0.3, 0.5, 0.42, 0.13],
  [-0.28, 0.32, 0.42, 0.14],
  [0.5, 0.06, 0.16, 0.15],
  [-0.46, 0.06, 0.2, 0.17],
] as const;

/**
 * Olli the owl on its stump: an egg-shaped body that is all one with the head, a heart-shaped
 * face disc with big amber eyes, ear tufts, a hooked beak, folded wings, tail feathers and
 * talons round the stump. Olli breathes, blinks, glances about and turns its head (springing,
 * as owls do) to watch a picked bottle and the pour; it hops and flaps for a right brew and
 * tilts its head kindly at a fizzle, never toward an answer.
 */
export class Owl {
  readonly group = new Group();
  private readonly body = new Group();
  private readonly head = new Group();
  /** Both eyes in one group, so a blink squashes them together. */
  private readonly eyes = new Group();
  private readonly wings: Group[] = [];
  private readonly yaw = new Spring(0, { frequency: 2.2, damping: 0.55 });
  private readonly tilt = new Spring(0, { frequency: 2, damping: 0.35 });
  private readonly flap = new Spring(0, { frequency: 3.2, damping: 0.25 });
  private cheeredAt = -10;
  private comfortedAt = -10;
  private splashedAt = -10;
  private splashed = false;
  private foamed = 0;
  private readonly foam: Mesh[] = [];

  constructor() {
    const feathers = new MeshStandardMaterial({ color: '#a7774d', roughness: 0.85 });
    const dark = new MeshStandardMaterial({ color: '#7d5634', roughness: 0.85 });
    const cream = new MeshStandardMaterial({ color: '#f1dfbd', roughness: 0.8 });
    const amber = new MeshStandardMaterial({
      color: '#f4a62a',
      roughness: 0.3,
      emissive: '#5a3000',
    });
    const black = new MeshStandardMaterial({ color: '#1d140c', roughness: 0.2 });
    const shine = new MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff' });
    const horn = new MeshStandardMaterial({ color: '#f2b13c', roughness: 0.5 });

    // The stump, with a pale cut top and a root on each side.
    const wood = new MeshStandardMaterial({ color: '#7a4f2a', roughness: 0.9 });
    const stump = new Mesh(new CylinderGeometry(0.5, 0.62, 0.9, 20), wood);
    stump.position.y = -0.45;
    stump.castShadow = true;
    stump.receiveShadow = true;
    const top = new Mesh(
      new CylinderGeometry(0.49, 0.49, 0.02, 20),
      new MeshStandardMaterial({ color: '#d8b07a', roughness: 0.9 }),
    );
    top.position.y = 0.005;
    const rootShape = new ConeGeometry(0.14, 0.5, 8);
    for (const angle of [0.6, 2.6, 4.4]) {
      const root = new Mesh(rootShape, wood);
      root.position.set(Math.cos(angle) * 0.6, -0.78, Math.sin(angle) * 0.6);
      root.rotation.set(Math.sin(angle) * 1.1, 0, -Math.cos(angle) * 1.1);
      this.group.add(root);
    }
    this.group.add(stump, top, this.body);

    // Body: an egg, widest low down, that runs straight into the head (owls show no neck).
    const egg = [
      [0, 0],
      [0.38, 0.06],
      [0.55, 0.3],
      [0.58, 0.6],
      [0.5, 0.92],
      [0.36, 1.12],
      [0, 1.2],
    ].map(([x, y]) => new Vector2(x, y));
    const torso = new Mesh(new LatheGeometry(egg, 24), feathers);
    torso.scale.z = 0.88;
    torso.position.y = 0.12;
    torso.castShadow = true;
    const belly = new Mesh(new SphereGeometry(0.42, 20, 14), cream);
    belly.scale.set(0.9, 1.1, 0.42);
    belly.position.set(0, 0.6, 0.36);
    const tail = new Mesh(new ConeGeometry(0.22, 0.4, 10), dark);
    tail.scale.z = 0.35;
    tail.position.set(0, 0.12, -0.42);
    tail.rotation.x = -2.5;
    this.body.add(torso, belly, tail);

    // Talons gripping the stump's edge.
    const toe = new CapsuleGeometry(0.035, 0.12, 4, 8);
    for (const side of [-1, 1]) {
      for (const spread of [-0.35, 0, 0.35]) {
        const claw = new Mesh(toe, horn);
        claw.position.set(side * 0.18 + spread * 0.12, 0.04, 0.32);
        claw.rotation.set(Math.PI / 2 - 0.3, spread, 0);
        this.body.add(claw);
      }
    }

    // Wings hang from the shoulders, so a flap swings them from the top.
    const wingShape = [
      [0, 0],
      [0.12, 0.1],
      [0.2, 0.35],
      [0.18, 0.6],
      [0, 0.7],
    ].map(([x, y]) => new Vector2(x, y));
    const wingGeometry = new LatheGeometry(wingShape, 14);
    wingGeometry.translate(0, -0.7, 0);
    for (const side of [-1, 1]) {
      const shoulder = new Group();
      shoulder.position.set(side * 0.47, 0.98, -0.04);
      const wing = new Mesh(wingGeometry, dark);
      wing.scale.set(0.42, 1, 1.2);
      wing.rotation.z = side * 0.12;
      wing.castShadow = true;
      shoulder.add(wing);
      this.wings.push(shoulder);
      this.body.add(shoulder);
    }

    // Head: a wide round head sitting on the body, turning on its own.
    this.head.position.y = 1.12;
    const skull = new Mesh(new SphereGeometry(0.5, 24, 18), feathers);
    skull.scale.set(1.08, 0.92, 0.95);
    skull.castShadow = true;
    this.head.add(skull);
    // The heart-shaped face: two pale discs meeting over the beak.
    for (const side of [-1, 1]) {
      const disc = new Mesh(new SphereGeometry(0.25, 20, 14), cream);
      disc.scale.set(1, 1.05, 0.35);
      disc.position.set(side * 0.2, 0.02, 0.37);
      disc.rotation.z = side * -0.25;
      this.head.add(disc);
      const iris = new Mesh(new SphereGeometry(0.13, 18, 12), amber);
      iris.scale.z = 0.45;
      iris.position.x = side * 0.2;
      const pupil = new Mesh(new SphereGeometry(0.075, 14, 10), black);
      pupil.scale.z = 0.4;
      pupil.position.set(side * 0.2, 0, 0.045);
      const glint = new Mesh(new SphereGeometry(0.025, 8, 6), shine);
      glint.position.set(side * 0.2 + 0.035, 0.04, 0.08);
      this.eyes.add(iris, pupil, glint);
      // Brow feathers over each eye, and an ear tuft.
      const brow = new Mesh(new CapsuleGeometry(0.022, 0.1, 4, 8), dark);
      brow.position.set(side * 0.22, 0.27, 0.38);
      brow.rotation.z = Math.PI / 2 - side * 0.4;
      const tuft = new Mesh(new ConeGeometry(0.09, 0.3, 8), feathers);
      tuft.position.set(side * 0.34, 0.42, 0.02);
      tuft.rotation.z = -side * 0.45;
      this.head.add(brow, tuft);
    }
    const beak = new Mesh(new ConeGeometry(0.06, 0.2, 10), horn);
    beak.rotation.x = Math.PI + 0.35;
    beak.position.set(0, -0.08, 0.5);
    this.eyes.position.set(0, 0.04, 0.44);
    this.head.add(beak, this.eyes);
    this.body.add(this.head);
    // Parts that never move apart become one mesh per material.
    mergeStatic(this.eyes);
    mergeStatic(this.head);
    mergeStatic(this.body);
    mergeStatic(this.group);

    // The foam that lands on Olli when the cauldron boils over.
    const white = new MeshStandardMaterial({
      color: '#e4fbbd',
      emissive: '#4f9a1a',
      emissiveIntensity: 0.3,
      roughness: 0.4,
    });
    for (const [spots, home] of [
      [HAT, this.head],
      [COAT, this.body],
    ] as const) {
      const parts = spots.map(([x, y, z, r]) => new SphereGeometry(r, 14, 10).translate(x, y, z));
      const foam = new Mesh(mergeGeometries(parts)!, white);
      for (const part of parts) part.dispose();
      foam.visible = false;
      this.foam.push(foam);
      home.add(foam);
    }
  }

  /** The cauldron boils over, or the mess is gone: Olli jumps and wears the foam meanwhile. */
  splash(over: boolean, t: number) {
    if (over === this.splashed) return;
    this.splashed = over;
    this.splashedAt = t;
  }

  /** A right brew: a crouch, a hop with flapping wings, a soft landing. */
  cheer(t: number) {
    this.cheeredAt = t;
  }

  /** A fizzle: a kind head tilt and a little shrug of one wing. */
  comfort(t: number) {
    this.comfortedAt = t;
    this.tilt.kick(-2.4);
  }

  /**
   * `look` is where Olli watches, as a turn of the head (radians, + to its left), or null to
   * glance about on its own. `nerves` is how worried Olli is about the brew, 0 to 1.
   */
  update(dt: number, t: number, calm: boolean, look: number | null, nerves = 0) {
    // Idle glances: now and then the head turns to a new spot and holds.
    const glance = calm ? 0 : [0, 0.5, -0.35, 0.2, -0.6, 0.1][Math.floor(t / 2.7) % 6]!;
    const shiver = calm ? 0 : Math.sin(t * 38) * 0.05 * nerves;
    this.head.rotation.y = this.yaw.step(dt, look ?? glance) + shiver;
    const comfort = t - this.comfortedAt;
    this.head.rotation.z = this.tilt.step(dt, comfort < 1.6 ? 0.32 : 0);

    // The cheer: crouch, hop up stretched, land squashed.
    const cheer = t - this.cheeredAt;
    let stretch = 1;
    let lift = 0;
    if (cheer >= 0 && cheer < CHEER) {
      if (cheer < 0.15) {
        stretch = 1 - 0.14 * Math.sin((cheer / 0.15) * Math.PI * 0.5);
      } else if (cheer < 0.65) {
        const k = (cheer - 0.15) / 0.5;
        lift = Math.sin(k * Math.PI) * 0.55;
        stretch = 1 + 0.12 * Math.cos(k * Math.PI);
      } else {
        stretch = impactSquash(cheer, 0.65, 0.18, 0.3);
      }
    }
    // It boils over: Olli jumps with a start.
    const fright = this.splashed && !calm ? t - this.splashedAt : -1;
    if (fright >= 0 && fright < 0.6) {
      lift = Math.sin((fright / 0.6) * Math.PI) * 0.5;
      stretch = 1 + 0.14 * Math.cos((fright / 0.6) * Math.PI);
    } else if (nerves > 0 && !calm && lift === 0) {
      // Little hops from one foot to the other.
      lift = Math.abs(Math.sin(t * 9)) * 0.07 * nerves;
    }
    this.wearFoam(dt, fright, calm);
    const breath = calm ? 1 : 1 + Math.sin(t * 1.9) * 0.012;
    squashStretch(stretch * breath, this.body.scale);
    this.body.position.y = lift;

    // Wings: flap through the hop, a shrug at a fizzle, otherwise folded with a rare ruffle.
    const flapping = cheer >= 0.1 && cheer < 1.1;
    const target = flapping ? 0.9 + Math.sin(cheer * 28) * 0.7 : comfort < 1 ? 0.35 : 0;
    const ruffle = !calm && t % 9 < 0.3 ? 0.25 : 0;
    const worry = calm ? 0 : nerves * (0.3 + Math.sin(t * 17) * 0.22);
    const scared = fright >= 0 && fright < 0.8 ? 1.2 + Math.sin(fright * 30) * 0.5 : 0;
    const open = this.flap.step(dt, Math.max(target + ruffle, worry, scared));
    this.wings.forEach((wing, index) => {
      const side = index ? 1 : -1;
      // At a fizzle only one wing lifts: a little "never mind".
      const share = !flapping && !scared && comfort < 1 ? (index ? 1 : 0.15) : 1;
      wing.rotation.z = side * open * share;
    });

    // Blinks: both eyes close together, quickly; sometimes a double blink.
    const beat = t % 3.6;
    const blink =
      !calm && (beat < 0.12 || (Math.floor(t / 3.6) % 3 === 1 && beat > 0.22 && beat < 0.32));
    // Under the foam Olli blinks and blinks, quite surprised.
    const dazed = this.splashed && !calm && fright > SPLAT && (fright * 1.6) % 1 < 0.2;
    this.eyes.scale.y = blink || dazed ? 0.12 : 1 + 0.18 * nerves;
  }

  private wearFoam(dt: number, fright: number, calm: boolean) {
    if (!this.splashed) this.foamed = calm ? 0 : approach(this.foamed, 0, 9, dt);
    else this.foamed = calm ? 1 : easeOutBack(clamp01((fright - SPLAT) / 0.3));
    for (const foam of this.foam) {
      foam.visible = this.foamed > 0.03;
      foam.scale.setScalar(Math.max(0.001, this.foamed));
    }
  }
}
