import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  Group,
  LatheGeometry,
  Mesh,
  Object3D,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { approach } from '../../shared/three/motion';
import type { Kit } from './scales-models';

/** Bramble's face: waiting, grinning at a level beam, "oops" at a slip, worried while it swings. */
export type Face = 'wait' | 'happy' | 'oops' | 'worried';

/** How long his upper arm and forearm are: long enough to reach the pans from behind the stand. */
export const UPPER_ARM = 2.5;
export const FOREARM = 2.4;
const UP = new Vector3(0, 1, 0);
const DIR = new Vector3();
const BEND = new Vector3();

/**
 * Two-bone reach: where the elbow and wrist go for a hand aimed at `target` from `shoulder`,
 * with the elbow bending toward `pole`. A target out of reach leaves the arm straight toward it.
 * Writes into `elbow` and `wrist`.
 */
export function reach(
  shoulder: Vector3,
  target: Vector3,
  pole: Vector3,
  elbow: Vector3,
  wrist: Vector3,
  upper = UPPER_ARM,
  fore = FOREARM,
) {
  const dir = DIR.copy(target).sub(shoulder);
  const length = Math.min(
    Math.max(dir.length(), Math.abs(upper - fore) + 0.01),
    upper + fore - 0.01,
  );
  dir.normalize();
  // How far along the shoulder–hand line the elbow sits, and how far it bends out from it.
  const along = (upper * upper - fore * fore + length * length) / (2 * length);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along));
  const bend = BEND.copy(pole).addScaledVector(dir, -pole.dot(dir));
  if (bend.lengthSq() < 1e-6) bend.set(0, -1, 0).addScaledVector(dir, dir.y);
  bend.normalize();
  elbow.copy(shoulder).addScaledVector(dir, along).addScaledVector(bend, out);
  wrist.copy(shoulder).addScaledVector(dir, length);
}

/** Stretches a unit-tall cylinder from `from` to `to`. */
function span(part: Object3D, from: Vector3, to: Vector3, temp: Vector3) {
  const along = temp.copy(to).sub(from);
  part.position.copy(from).addScaledVector(along, 0.5);
  part.scale.y = along.length();
  part.quaternion.setFromUnitVectors(UP, along.normalize());
}

interface Arm {
  readonly shoulder: Vector3;
  readonly upper: Mesh;
  readonly elbowBall: Mesh;
  readonly fore: Mesh;
  readonly hand: Group;
  readonly fingers: Group[];
  readonly at: Vector3;
  readonly elbow: Vector3;
  readonly wrist: Vector3;
  grip: number;
}

/** What Bramble should do this frame, in world space. */
export interface BramblePose {
  /** Where each hand reaches, from the viewer's left arm to the right one. */
  readonly hands: readonly [Vector3, Vector3];
  /** 0 an open hand, 1 fingers curled round the beam. */
  readonly grips: readonly [number, number];
  readonly face: Face;
  /** What he looks at. */
  readonly look: Vector3;
  /** Eyes closed, nose up: he sniffs the pot. */
  readonly sniff: boolean;
}

/**
 * Bramble the giant cook: a round body in a green shirt and apron, a chef's toque, a beard and
 * moustache, eyes that blink and brows and a mouth that show how the cooking goes, and two arms
 * with elbows and fingered hands that reach for the beam and the pans. The body stands at `at`;
 * the arms live in world space so their hands can reach anything in the kitchen.
 */
export class Bramble {
  readonly body = new Group();
  readonly arms: [Arm, Arm];
  private readonly head = new Group();
  private readonly eyes: Group[] = [];
  private readonly brows: Mesh[] = [];
  private readonly mouths: Record<Face, Object3D>;
  private readonly temp = new Vector3();
  private readonly aim = new Vector3();
  private readonly pole = new Vector3();
  private nextBlink = 2;
  private blinkUntil = 0;
  private turn = 0;
  private nod = 0;

  constructor(
    private readonly kit: Kit,
    scene: Object3D,
    private readonly at: Vector3,
  ) {
    const skin = kit.paint('#eab38a', { rough: 0.7 });
    const shirt = kit.paint('#5d8a5a', { rough: 0.85 });
    const linen = kit.paint('#f6f1e4', { rough: 0.9 });
    const hair = kit.paint('#8a5a36', { rough: 0.95 });
    const ink = kit.paint('#2b1a10', { rough: 0.4 });

    // A round giant: big belly, broad shoulders, a short neck under the beard.
    const torso = new Mesh(
      new LatheGeometry(
        [
          [0.01, 0],
          [1.7, 0.05],
          [2.15, 1.4],
          [2.2, 2.6],
          [2.05, 3.8],
          [1.75, 4.55],
          [1.1, 5.1],
          [0.6, 5.3],
          [0.01, 5.35],
        ].map(([x, y]) => new Vector2(x, y)),
        36,
      ),
      shirt,
    );
    torso.castShadow = true;
    // The apron: a skirt round the belly, a bib, a neck strap and a pocket with a ladle.
    const apron = new Mesh(
      new LatheGeometry(
        [
          [1.76, 0.15],
          [2.2, 1.4],
          [2.25, 2.6],
          [2.12, 3.3],
        ].map(([x, y]) => new Vector2(x, y)),
        24,
        -0.85,
        1.7,
      ),
      linen,
    );
    const bib = new Mesh(new BoxGeometry(1.7, 1.5, 0.12), linen);
    bib.position.set(0, 3.95, 1.78);
    bib.rotation.x = -0.32;
    const strap = new Mesh(new TorusGeometry(0.85, 0.07, 6, 24, Math.PI), linen);
    strap.position.set(0, 4.65, 1.25);
    strap.rotation.x = -0.9;
    const pocket = new Mesh(new BoxGeometry(0.9, 0.6, 0.1), kit.paint('#e9dfc9'));
    pocket.position.set(0.55, 1.9, 2.24);
    pocket.rotation.y = 0.25;
    const ladle = new Mesh(new CylinderGeometry(0.05, 0.05, 1.1, 8), kit.paint('#a0703c'));
    ladle.position.set(0.7, 2.35, 2.2);
    ladle.rotation.z = -0.25;
    const belt = new Mesh(new TorusGeometry(2.17, 0.1, 8, 40), kit.paint('#7a4a26'));
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 2.95;
    belt.scale.set(1, 1, 1);
    this.body.add(torso, apron, bib, strap, pocket, ladle, belt);
    for (const side of [-1, 1]) {
      const shoulder = new Mesh(new SphereGeometry(0.72, 20, 14), shirt);
      shoulder.position.set(side * 1.75, 4.55, 0.1);
      shoulder.castShadow = true;
      this.body.add(shoulder);
    }

    // The head: face, ears, nose, beard and moustache, eyes that blink, a chef's toque.
    this.head.position.set(0, 6.4, 0.15);
    const face = new Mesh(new SphereGeometry(1.25, 32, 24), skin);
    face.castShadow = true;
    const nose = new Mesh(new SphereGeometry(0.3, 16, 12), kit.paint('#df9370'));
    nose.position.set(0, 0.02, 1.24);
    nose.scale.set(1, 0.9, 1);
    const beard = new Mesh(new SphereGeometry(1.15, 24, 16), hair);
    beard.position.set(0, -0.95, 0.3);
    beard.scale.set(1.08, 0.72, 0.8);
    const moustache = new SphereGeometry(0.3, 14, 10);
    for (const side of [-1, 1]) {
      const tuft = new Mesh(moustache, hair);
      tuft.position.set(side * 0.3, -0.24, 1.18);
      tuft.scale.set(1.25, 0.55, 0.6);
      tuft.rotation.z = side * -0.25;
      const ear = new Mesh(new SphereGeometry(0.3, 12, 10), skin);
      ear.position.set(side * 1.2, 0.05, 0);
      ear.scale.set(0.5, 1, 0.8);
      const curl = new Mesh(new SphereGeometry(0.4, 12, 10), hair);
      curl.position.set(side * 1.08, 0.5, -0.2);
      const cheek = new Mesh(new SphereGeometry(0.2, 12, 10), kit.paint('#f19a8a'));
      cheek.position.set(side * 0.72, -0.08, 1.0);
      cheek.scale.set(1.3, 0.8, 0.5);
      const eye = new Group();
      eye.position.set(side * 0.42, 0.32, 1.06);
      const white = new Mesh(
        new SphereGeometry(0.21, 16, 12),
        kit.paint('#ffffff', { rough: 0.3 }),
      );
      white.scale.set(1, 1.15, 0.55);
      const pupil = new Mesh(new SphereGeometry(0.11, 12, 10), ink);
      pupil.position.set(0, -0.02, 0.1);
      const shine = new Mesh(new SphereGeometry(0.035, 8, 6), kit.paint('#ffffff'));
      shine.position.set(0.04, 0.03, 0.19);
      eye.add(white, pupil, shine);
      this.eyes.push(eye);
      const brow = new Mesh(new BoxGeometry(0.46, 0.11, 0.1), hair);
      brow.position.set(side * 0.42, 0.66, 1.08);
      this.brows.push(brow);
      this.head.add(tuft, ear, curl, cheek, eye, brow);
    }
    const smile = new Mesh(new TorusGeometry(0.26, 0.055, 8, 20, Math.PI), ink);
    smile.rotation.z = Math.PI;
    smile.position.set(0, -0.42, 1.18);
    const frown = new Mesh(new TorusGeometry(0.2, 0.05, 8, 20, Math.PI), ink);
    frown.position.set(0, -0.6, 1.16);
    const grin = new Group();
    const open = new Mesh(new CircleGeometry(0.34, 20, Math.PI, Math.PI), ink);
    const tongue = new Mesh(new CircleGeometry(0.17, 14, Math.PI, Math.PI), kit.paint('#e0606e'));
    tongue.position.set(0, -0.12, 0.01);
    grin.add(open, tongue);
    grin.position.set(0, -0.36, 1.22);
    grin.rotation.x = -0.25;
    const oops = new Mesh(new TorusGeometry(0.12, 0.055, 8, 20), ink);
    oops.position.set(0, -0.46, 1.18);
    this.mouths = { wait: smile, happy: grin, oops, worried: frown };
    this.head.add(face, nose, beard, smile, frown, grin, oops);
    // A chef's toque: a band and a puffy top.
    const band = new Mesh(new CylinderGeometry(1.0, 1.05, 0.6, 28), linen);
    band.position.y = 1.0;
    const puff = new SphereGeometry(0.62, 18, 14);
    for (const [x, y, z] of [
      [-0.5, 1.7, 0.1],
      [0.5, 1.7, 0.1],
      [0, 1.72, 0.45],
      [0, 1.75, -0.4],
      [0, 2.05, 0],
    ]) {
      const part = new Mesh(puff, linen);
      part.position.set(x, y, z);
      part.castShadow = true;
      this.head.add(part);
    }
    this.head.add(band);
    this.head.rotation.x = 0.05;
    this.body.add(this.head);
    this.body.position.copy(at);
    scene.add(this.body);

    this.arms = [this.buildArm(-1, scene), this.buildArm(1, scene)];
  }

  private buildArm(side: number, scene: Object3D): Arm {
    const skin = this.kit.paint('#eab38a', { rough: 0.7 });
    const shirt = this.kit.paint('#5d8a5a', { rough: 0.85 });
    const sleeve = this.kit.geometry('giant-sleeve', () => new CylinderGeometry(0.5, 0.44, 1, 16));
    const forearm = this.kit.geometry(
      'giant-forearm',
      () => new CylinderGeometry(0.4, 0.33, 1, 14),
    );
    const joint = this.kit.geometry('giant-elbow', () => new SphereGeometry(0.44, 14, 10));
    const upper = new Mesh(sleeve, shirt);
    const elbowBall = new Mesh(joint, shirt);
    const fore = new Mesh(forearm, skin);
    // A cuff where the rolled-up sleeve ends.
    const hand = new Group();
    const palm = new Mesh(
      this.kit.geometry('giant-palm', () => new SphereGeometry(0.5, 16, 12)),
      skin,
    );
    palm.scale.set(1, 0.55, 1.05);
    hand.add(palm);
    const fingerShape = this.kit.geometry(
      'giant-finger',
      () => new CylinderGeometry(0.12, 0.1, 0.55, 8),
    );
    const tip = this.kit.geometry('giant-tip', () => new SphereGeometry(0.11, 8, 6));
    const fingers: Group[] = [];
    [-0.3, -0.1, 0.1, 0.3].forEach((x, index) => {
      const finger = new Group();
      finger.position.set(x, 0, 0.42);
      const bone = new Mesh(fingerShape, skin);
      bone.rotation.x = Math.PI / 2;
      bone.position.z = 0.24;
      const end = new Mesh(tip, skin);
      end.position.z = 0.5;
      finger.add(bone, end);
      finger.rotation.y = (index - 1.5) * -0.08;
      fingers.push(finger);
      hand.add(finger);
    });
    const thumb = new Group();
    const thumbBone = new Mesh(fingerShape, skin);
    thumbBone.rotation.x = Math.PI / 2;
    thumbBone.position.z = 0.22;
    thumb.add(thumbBone);
    thumb.position.set(side * -0.45, 0.05, 0.15);
    thumb.rotation.y = side * -0.7;
    hand.add(thumb);
    for (const part of [upper, elbowBall, fore, palm]) part.castShadow = true;
    scene.add(upper, elbowBall, fore, hand);
    const shoulder = new Vector3(side * 1.75, 4.55, 0.1).add(this.at);
    const rest = this.restFor(side);
    return {
      shoulder,
      upper,
      elbowBall,
      fore,
      hand,
      fingers,
      at: rest.clone(),
      elbow: new Vector3(),
      wrist: new Vector3(),
      grip: 0,
    };
  }

  /** Where a hand rests when it has nothing to do: on his belly. */
  restFor(side: number, out = new Vector3()) {
    return out.set(side * 0.95, 2.35, 2.35).add(this.at);
  }

  /** Moves him on by `dt`: hands toward their targets, the face, a blink, a breath. */
  update(dt: number, t: number, pose: BramblePose, calm: boolean) {
    const rate = calm ? 1e6 : 7;
    this.arms.forEach((arm, index) => {
      const goal = pose.hands[index];
      arm.at.set(
        approach(arm.at.x, goal.x, rate, dt),
        approach(arm.at.y, goal.y, rate, dt),
        approach(arm.at.z, goal.z, rate, dt),
      );
      // Elbows bend outward and down, like someone leaning over a table.
      this.pole.set(index ? 1 : -1, -0.8, 0.2);
      reach(arm.shoulder, arm.at, this.pole, arm.elbow, arm.wrist);
      span(arm.upper, arm.shoulder, arm.elbow, this.temp);
      arm.elbowBall.position.copy(arm.elbow);
      span(arm.fore, arm.elbow, arm.wrist, this.temp);
      arm.hand.position.copy(arm.wrist);
      this.aim.copy(arm.wrist).sub(arm.elbow).normalize().add(arm.wrist);
      arm.hand.lookAt(this.aim);
      arm.grip = approach(arm.grip, pose.grips[index], calm ? 1e6 : 10, dt);
      for (const finger of arm.fingers) finger.rotation.x = 0.25 + arm.grip * 1.2;
    });

    // The head turns to what he watches, and tips up to sniff.
    this.temp.copy(pose.look).sub(this.head.getWorldPosition(this.aim));
    const turn = Math.max(-0.55, Math.min(0.55, Math.atan2(this.temp.x, this.temp.z)));
    const nod = pose.sniff ? -0.25 : Math.max(-0.1, Math.min(0.35, -this.temp.y * 0.06));
    this.turn = calm ? turn : approach(this.turn, turn, 4, dt);
    this.nod = calm ? nod : approach(this.nod, nod, 4, dt);
    this.head.rotation.y = this.turn;
    this.head.rotation.x = this.nod;
    this.head.position.y = 6.4 + (calm ? 0 : Math.sin(t * 1.3) * 0.05);

    // A blink every few seconds; happy eyes squint; a sniff closes them.
    if (!calm && t > this.nextBlink) {
      this.blinkUntil = t + 0.14;
      this.nextBlink = t + 2.5 + ((t * 7.31) % 1) * 3;
    }
    const closed = pose.sniff || (!calm && t < this.blinkUntil);
    const open = closed ? 0.1 : pose.face === 'happy' ? 0.55 : pose.face === 'worried' ? 1.15 : 1;
    for (const eye of this.eyes) eye.scale.y = approach(eye.scale.y, open, calm ? 1e6 : 30, dt);

    // Brows: inner ends up when worried or sorry about a slip, raised with a grin.
    const tilt = { wait: 0, happy: 0.1, oops: 0.3, worried: 0.38 }[pose.face];
    const lift = { wait: 0.66, happy: 0.78, oops: 0.74, worried: 0.72 }[pose.face];
    this.brows.forEach((brow, index) => {
      const side = index ? -1 : 1;
      brow.rotation.z = approach(brow.rotation.z, side * tilt, calm ? 1e6 : 10, dt);
      brow.position.y = approach(brow.position.y, lift, calm ? 1e6 : 10, dt);
    });
    for (const [face, mouth] of Object.entries(this.mouths)) mouth.visible = face === pose.face;
  }
}
