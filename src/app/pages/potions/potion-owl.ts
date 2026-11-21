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
import { impactSquash, Spring, squashStretch } from '../../shared/three/motion';

/** How long a cheer lasts: crouch, hop, land. */
const CHEER = 0.95;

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
  private readonly eyes: Group[] = [];
  private readonly wings: Group[] = [];
  private readonly yaw = new Spring(0, { frequency: 2.2, damping: 0.55 });
  private readonly tilt = new Spring(0, { frequency: 2, damping: 0.35 });
  private readonly flap = new Spring(0, { frequency: 3.2, damping: 0.25 });
  private cheeredAt = -10;
  private comfortedAt = -10;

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
    belly.scale.set(0.95, 1.15, 0.5);
    belly.position.set(0, 0.62, 0.3);
    // Dark chevrons on the belly feathers.
    const chevron = new ConeGeometry(0.05, 0.1, 3);
    for (const [x, y] of [
      [-0.14, 0.78],
      [0.14, 0.78],
      [0, 0.62],
      [-0.2, 0.52],
      [0.2, 0.52],
      [0, 0.4],
    ]) {
      const mark = new Mesh(chevron, dark);
      mark.position.set(x!, y!, 0.5 - Math.abs(x!) * 0.4);
      mark.rotation.set(-0.3, 0, Math.PI);
      mark.scale.set(1, 1, 0.3);
      this.body.add(mark);
    }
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
      shoulder.position.set(side * 0.5, 0.95, -0.02);
      const wing = new Mesh(wingGeometry, dark);
      wing.scale.set(0.55, 1, 1.25);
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
      const eye = new Group();
      eye.position.set(side * 0.2, 0.04, 0.44);
      const iris = new Mesh(new SphereGeometry(0.13, 18, 12), amber);
      iris.scale.z = 0.45;
      const pupil = new Mesh(new SphereGeometry(0.075, 14, 10), black);
      pupil.scale.z = 0.4;
      pupil.position.z = 0.045;
      const glint = new Mesh(new SphereGeometry(0.025, 8, 6), shine);
      glint.position.set(0.035, 0.04, 0.08);
      eye.add(iris, pupil, glint);
      this.eyes.push(eye);
      this.head.add(eye);
      // Brow feathers over each eye, and an ear tuft.
      const brow = new Mesh(new CapsuleGeometry(0.035, 0.18, 4, 8), dark);
      brow.position.set(side * 0.2, 0.2, 0.42);
      brow.rotation.z = Math.PI / 2 + side * 0.35;
      const tuft = new Mesh(new ConeGeometry(0.09, 0.3, 8), feathers);
      tuft.position.set(side * 0.34, 0.42, 0.02);
      tuft.rotation.z = -side * 0.45;
      this.head.add(brow, tuft);
    }
    const beak = new Mesh(new ConeGeometry(0.06, 0.2, 10), horn);
    beak.rotation.x = Math.PI + 0.35;
    beak.position.set(0, -0.08, 0.5);
    this.head.add(beak);
    this.body.add(this.head);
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
   * glance about on its own.
   */
  update(dt: number, t: number, calm: boolean, look: number | null) {
    // Idle glances: now and then the head turns to a new spot and holds.
    const glance = calm ? 0 : [0, 0.5, -0.35, 0.2, -0.6, 0.1][Math.floor(t / 2.7) % 6]!;
    this.head.rotation.y = this.yaw.step(dt, look ?? glance);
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
    const breath = calm ? 1 : 1 + Math.sin(t * 1.9) * 0.012;
    squashStretch(stretch * breath, this.body.scale);
    this.body.position.y = lift;

    // Wings: flap through the hop, a shrug at a fizzle, otherwise folded with a rare ruffle.
    const flapping = cheer >= 0.1 && cheer < 1.1;
    const target = flapping ? 0.9 + Math.sin(cheer * 28) * 0.7 : comfort < 1 ? 0.35 : 0;
    const ruffle = !calm && t % 9 < 0.3 ? 0.25 : 0;
    const open = this.flap.step(dt, target + ruffle);
    this.wings.forEach((wing, index) => {
      const side = index ? 1 : -1;
      // At a fizzle only one wing lifts: a little "never mind".
      const share = !flapping && comfort < 1 ? (index ? 1 : 0.15) : 1;
      wing.rotation.z = side * open * share;
    });

    // Blinks: both eyes close together, quickly; sometimes a double blink.
    const beat = t % 3.6;
    const blink =
      !calm && (beat < 0.12 || (Math.floor(t / 3.6) % 3 === 1 && beat > 0.22 && beat < 0.32));
    for (const eye of this.eyes) eye.scale.y = blink ? 0.12 : 1;
  }
}
