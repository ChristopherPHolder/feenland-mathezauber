import {
  BoxGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Material,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  MeshStandardMaterialParameters,
  Object3D,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { smooth } from '../../shared/three/motion';
import { CHOP_IMPACT, cheerJump, glance, puzzled } from './bakery-motion';

export const paint = (color: string, extra: MeshStandardMaterialParameters = {}) =>
  new MeshStandardMaterial({ color, roughness: 0.75, ...extra });

/** A sphere at a spot, squashed by `scale`. */
export function ball(
  material: Material,
  radius: number,
  x: number,
  y: number,
  z: number,
  scale: [number, number, number] = [1, 1, 1],
  detail = 20,
): Mesh {
  const mesh = new Mesh(new SphereGeometry(radius, detail, Math.round(detail * 0.75)), material);
  mesh.position.set(x, y, z);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  return mesh;
}

function limb(material: Material, radius: number, length: number): Mesh {
  const mesh = new Mesh(new CapsuleGeometry(radius, length, 6, 14), material);
  mesh.castShadow = true;
  return mesh;
}

/** Two shiny eyes with a white glint, looking a little toward the child. */
function eyes(parent: Object3D, spread: number, y: number, z: number, size: number) {
  const ink = paint('#1e140d', { roughness: 0.2 });
  const glint = paint('#ffffff', { roughness: 0.1, emissive: '#ffffff', emissiveIntensity: 0.4 });
  const made: Mesh[] = [];
  for (const side of [-1, 1]) {
    const eye = ball(ink, size, side * spread, y, z, [1, 1.15, 0.7], 16);
    eye.add(ball(glint, size * 0.32, size * 0.3, size * 0.35, size * 0.75, [1, 1, 1], 10));
    parent.add(eye);
    made.push(eye);
  }
  return made;
}

/**
 * Bakes every mesh under `root` that uses one of `materials` into a single mesh per material,
 * placed in `root`'s space, so a character made of many small pieces costs a few draw calls.
 */
function mergeByMaterial(root: Object3D, materials: readonly Material[]) {
  root.updateMatrixWorld(true);
  const toRoot = root.matrixWorld.clone().invert();
  const relative = new Matrix4();
  for (const material of materials) {
    const meshes: Mesh[] = [];
    root.traverse((object) => {
      if (object instanceof Mesh && object.material === material) meshes.push(object);
    });
    if (meshes.length < 2) continue;
    const indexed = meshes.every((mesh) => mesh.geometry.index);
    const merged = mergeGeometries(
      meshes.map((mesh) => {
        relative.multiplyMatrices(toRoot, mesh.matrixWorld);
        const geometry = (
          indexed || !mesh.geometry.index ? mesh.geometry.clone() : mesh.geometry.toNonIndexed()
        ).applyMatrix4(relative);
        for (const name of Object.keys(geometry.attributes))
          if (name !== 'position' && name !== 'normal' && name !== 'uv')
            geometry.deleteAttribute(name);
        return geometry;
      }),
    );
    if (!merged) continue;
    for (const mesh of meshes) {
      mesh.geometry.dispose();
      // Children of a merged mesh (the spoon's bowl) are merged too, or kept by their parent.
      const keep = mesh.children.filter((child) => !meshes.includes(child as Mesh));
      for (const child of keep) {
        child.applyMatrix4(mesh.matrix);
        mesh.parent?.add(child);
      }
      mesh.removeFromParent();
    }
    const mesh = new Mesh(merged, material);
    mesh.castShadow = true;
    root.add(mesh);
  }
}

/** Blends `from` toward `to` by `share` (0–1). */
const mix = (from: number, to: number, share: number) => from + (to - from) * share;

/**
 * A curved patch of cloth hugging the bear's round body: part of a sphere of `radius` around
 * the body's centre, `width` radians across the front, from polar angle `top` to `bottom`.
 */
function cloth(material: Material, radius: number, width: number, top: number, bottom: number) {
  const mesh = new Mesh(
    new SphereGeometry(radius, 24, 12, Math.PI / 2 - width / 2, width, top, bottom - top),
    material,
  );
  mesh.castShadow = true;
  return mesh;
}

export interface BrunoPose {
  readonly calm: boolean;
  /** When Bruno last chopped, shrugged, cheered or started dancing; -10 for never. */
  readonly chopAt: number;
  readonly shrugAt: number;
  readonly cheerAt: number;
  readonly dancing: boolean;
  /** The oven timer is nearly out: Bruno wipes his brow. */
  readonly worried: boolean;
  /** When the tray burnt, or -10: he jumps, then fans the smoke away with a cloth. */
  readonly alarmAt: number;
  /** Which way the tray is from Bruno, for his glances: 1 to his right on screen, 0 ahead. */
  readonly look: number;
}

/**
 * Bruno, the bakery's bear: a round, soft brown bear with a pear-shaped body, short legs, a
 * rounded muzzle and round ears, in a white bib apron (neck strap, waist tie with a bow, a pink
 * pocket with a wooden spoon) and a puffy chef's hat, flour on his cheek. He breathes, blinks
 * and glances at the tray while he kneads; winds up and chops when the child cuts; crouches and
 * jumps for joy at a right answer; scratches his head kindly at a slip; wipes his brow when the
 * timer runs low; and dances in a cloud of flour at the end.
 */
export class Bruno {
  readonly root = new Group();
  private readonly body = new Group();
  private readonly chest = new Group();
  private readonly head = new Group();
  private readonly arms: Group[] = [];
  private readonly brows: Mesh[] = [];
  private readonly smile: Mesh;
  private readonly open: Mesh;
  private readonly eyes: Mesh[];
  private blinkAt = 2;
  /** The cloth he fans the smoke with, in two halves that trail one after the other. */
  private readonly towel = new Group();
  private readonly fold = new Group();

  constructor() {
    const fur = paint('#a8703f', { roughness: 0.9 });
    const light = paint('#e3c39a', { roughness: 0.85 });
    const dark = paint('#6b4224', { roughness: 0.85 });
    const apron = paint('#fffdf5', { roughness: 0.65 });
    const trim = paint('#f28cb1', { roughness: 0.7 });
    const nose = paint('#24160e', { roughness: 0.25 });
    const flour = paint('#ffffff', { roughness: 1, transparent: true, opacity: 0.85 });

    this.root.add(this.body);
    // Legs and feet, short and sturdy, with light paw pads.
    for (const side of [-1, 1]) {
      this.body.add(ball(fur, 0.28, side * 0.32, 0.22, 0.05, [1, 1.1, 1]));
      this.body.add(ball(light, 0.14, side * 0.34, 0.12, 0.3, [1, 0.8, 0.4], 12));
    }
    // A pear-shaped body that breathes; the apron moves with it.
    this.chest.position.y = 0.95;
    this.body.add(this.chest);
    const torso = ball(fur, 0.62, 0, 0, 0, [1, 1.12, 0.92], 28);
    this.chest.add(torso);
    // The apron, wrapped round the body: a skirt from the waist, a narrower bib above it.
    const wrap = new Group();
    wrap.scale.set(1, 1.12, 0.92);
    this.chest.add(wrap);
    wrap.add(cloth(apron, 0.65, 2.1, 1.46, 2.5));
    wrap.add(cloth(apron, 0.638, 1.05, 0.86, 1.56));
    // A pink pocket on the skirt, with a wooden spoon poking out.
    wrap.add(cloth(trim, 0.662, 0.5, 1.84, 2.16)).rotation.y = 0.32;
    const wood = paint('#c98a45', { roughness: 0.6 });
    const spoon = limb(wood, 0.028, 0.22);
    spoon.position.set(0.24, -0.12, 0.58);
    spoon.rotation.set(0.25, 0, -0.35);
    spoon.add(ball(wood, 0.06, 0, 0.16, 0, [1, 1.3, 0.5], 10));
    this.chest.add(spoon);
    // The waist tie, with a bow at the side, and a pink trim along the top of the bib.
    const belt = new Mesh(new TorusGeometry(0.652, 0.04, 8, 48), trim);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.06;
    belt.scale.set(1, 0.92, 1);
    this.chest.add(belt);
    const bow = new Group();
    bow.position.set(0.56, 0.06, -0.3);
    bow.rotation.y = 0.9;
    for (const side of [-1, 1]) {
      const loop = ball(trim, 0.09, side * 0.09, 0.02, 0, [1.2, 0.7, 0.45], 12);
      loop.rotation.z = side * 0.4;
      bow.add(loop);
      const tail = limb(trim, 0.03, 0.16);
      tail.position.set(side * 0.05, -0.12, 0);
      tail.rotation.z = side * 0.3;
      bow.add(tail);
    }
    bow.add(ball(trim, 0.045, 0, 0.02, 0.02, [1, 1, 0.8], 10));
    this.chest.add(bow);
    // The neck strap: up from the bib's top corners, round the back of the neck.
    const corner = (side: number) => new Vector3(side * 0.24, 0.47, 0.38);
    const strap = new CatmullRomCurve3([
      corner(-1),
      new Vector3(-0.32, 0.6, 0.27),
      new Vector3(-0.36, 0.76, 0.02),
      new Vector3(0, 0.86, -0.28),
      new Vector3(0.36, 0.76, 0.02),
      new Vector3(0.32, 0.6, 0.27),
      corner(1),
    ]);
    this.chest.add(new Mesh(new TubeGeometry(strap, 32, 0.034, 6), apron));
    const hem = new Mesh(new TorusGeometry(0.235, 0.022, 6, 20, Math.PI), trim);
    hem.position.set(0, 0.36, 0.43);
    hem.rotation.x = -0.55;
    hem.scale.set(1.05, 0.28, 1);
    this.chest.add(hem);
    // The apron is a dozen small pieces in three materials: one mesh per material to draw.
    mergeByMaterial(this.chest, [apron, trim, wood]);

    // Arms hinge at the shoulders so they can knead, chop, shrug and wave.
    for (const side of [-1, 1]) {
      const shoulder = new Group();
      shoulder.position.set(side * 0.55, 1.32, 0.05);
      const arm = limb(fur, 0.15, 0.42);
      arm.position.y = -0.3;
      const paw = ball(light, 0.15, 0, -0.6, 0.02, [1, 0.9, 0.9], 12);
      shoulder.add(arm, paw);
      shoulder.rotation.z = side * 0.35;
      this.arms.push(shoulder);
      this.body.add(shoulder);
    }

    const linen = paint('#fffdf5', { roughness: 0.9 });
    for (const [part, y] of [
      [this.towel, 0],
      [this.fold, -0.3],
    ] as const) {
      const half = new Mesh(new BoxGeometry(0.5, 0.32, 0.03), linen);
      half.position.y = -0.16;
      part.position.y = y;
      part.add(half);
    }
    const stripe = new Mesh(new BoxGeometry(0.51, 0.06, 0.034), trim);
    stripe.position.y = -0.24;
    this.fold.add(stripe);
    this.towel.position.set(0, -0.64, 0.12);
    this.towel.add(this.fold);
    this.towel.visible = false;
    this.arms[1]!.add(this.towel);

    // The head: big and round, with round ears, a light muzzle and a shiny nose.
    this.head.position.set(0, 1.92, 0.02);
    this.body.add(this.head);
    this.head.add(ball(fur, 0.5, 0, 0, 0, [1.05, 0.96, 0.95], 28));
    for (const side of [-1, 1]) {
      const ear = ball(fur, 0.17, side * 0.38, 0.36, -0.02, [1, 1, 0.6], 14);
      ear.add(ball(dark, 0.1, 0, 0, 0.1, [1, 1, 0.5], 10));
      this.head.add(ear);
    }
    this.head.add(ball(light, 0.24, 0, -0.12, 0.38, [1.2, 0.85, 0.85]));
    this.head.add(ball(nose, 0.08, 0, -0.03, 0.58, [1.3, 0.9, 0.9], 12));
    this.smile = new Mesh(new TorusGeometry(0.07, 0.015, 6, 16, Math.PI), nose);
    this.smile.position.set(0, -0.19, 0.57);
    this.smile.rotation.z = Math.PI;
    this.head.add(this.smile);
    // An open, happy mouth that shows when he cheers.
    this.open = ball(paint('#7a2e2a', { roughness: 0.5 }), 0.07, 0, -0.2, 0.55, [1, 0.8, 0.4], 12);
    this.open.scale.setScalar(0.001);
    this.head.add(this.open);
    this.eyes = eyes(this.head, 0.17, 0.08, 0.42, 0.065);
    // Soft brows that lift for joy, for a puzzled look and when he worries.
    for (const side of [-1, 1]) {
      const brow = limb(dark, 0.022, 0.08);
      brow.rotation.z = Math.PI / 2 - side * 0.15;
      brow.position.set(side * 0.17, 0.2, 0.43);
      this.brows.push(brow);
      this.head.add(brow);
    }
    // Rosy cheeks, one dusted with flour.
    for (const side of [-1, 1])
      this.head.add(
        ball(
          paint('#e98f80', { transparent: true, opacity: 0.6 }),
          0.08,
          side * 0.3,
          -0.1,
          0.36,
          [1, 0.7, 0.4],
          10,
        ),
      );
    this.head.add(ball(flour, 0.05, 0.36, -0.02, 0.36, [1.3, 0.8, 0.4], 8));

    // A puffy chef's hat: a band and a cloud of soft rounds on top.
    const hat = new Group();
    hat.position.set(0, 0.36, -0.02);
    const band = new Mesh(new CylinderGeometry(0.34, 0.36, 0.22, 24), apron);
    band.castShadow = true;
    hat.add(band);
    for (const [x, y, z, r] of [
      [0, 0.32, 0, 0.3],
      [-0.2, 0.24, 0.05, 0.22],
      [0.2, 0.24, 0.05, 0.22],
      [0, 0.22, -0.18, 0.22],
      [0, 0.24, 0.2, 0.2],
    ] as const)
      hat.add(ball(apron, r, x, y, z, [1, 0.9, 1], 16));
    hat.rotation.z = -0.08;
    this.head.add(hat);
    // The hat's puffs, and the head with its ears, each draw as one mesh. The eyes, brows and
    // mouth stay apart: they move.
    mergeByMaterial(hat, [apron]);
    mergeByMaterial(this.head, [fur]);
  }

  update(t: number, pose: BrunoPose) {
    const idle = pose.calm ? 0 : 1;
    const chop = t - pose.chopAt;
    const cheer = t - pose.cheerAt;
    const [left, right] = this.arms;
    // Kneading: the paws press down in turn; he breathes and glances at the tray now and then.
    let leftZ = -0.35 - Math.max(0, Math.sin(t * 3)) * 0.25 * idle;
    let rightZ = 0.35 + Math.max(0, Math.sin(t * 3 + Math.PI)) * 0.25 * idle;
    let leftX = -0.5;
    let rightX = -0.5;
    let hop = 0;
    let stretch = 0;
    let tilt = Math.sin(t * 0.8) * 0.05 * idle;
    let lean = 0;
    let spin = 0;
    let browLift = 0;
    let browSkew = 0;
    let joy = 0;
    const look = pose.dancing ? 0 : glance(t, 0) * idle * pose.look;
    let turn = look * 0.42;
    let nod = Math.abs(look) * 0.16;
    if (pose.worried && !pose.dancing) {
      // One paw up to the forehead, wiping; the brows knit.
      rightZ = 2.4 + Math.sin(t * 6) * 0.15 * idle;
      rightX = -0.6;
      browLift = 0.4;
      browSkew = 0.25;
    }
    const alarm = pose.alarmAt < 0 ? -1 : t - pose.alarmAt;
    const fans = alarm >= 0 && !pose.dancing;
    this.towel.visible = fans;
    if (fans) {
      // Both paws fly up with a jump; then the cloth sweeps to and fro through the smoke.
      const shock = pose.calm ? 0 : 1 - smooth((alarm - 0.6) / 0.35);
      const sweep = Math.sin(t * 9) * idle;
      hop = alarm < 0.55 && !pose.calm ? Math.sin((alarm / 0.55) * Math.PI) * 0.34 : 0;
      leftZ = mix(-0.8 - Math.abs(sweep) * 0.1, -2.7, shock);
      rightZ = mix(2.15 + sweep * 0.55, 2.8, shock);
      rightX = mix(-0.75, -0.2, shock);
      leftX = mix(0.1, -0.2, shock);
      lean = -0.05 * shock;
      tilt = sweep * 0.05;
      turn = mix(0.25, 0, shock);
      nod = -0.16;
      browLift = 1;
      browSkew = 0.5;
      this.towel.rotation.set(0, 0, Math.PI - rightZ + Math.cos(t * 9) * 0.75 * idle);
      this.fold.rotation.z = Math.cos(t * 9 - 0.8) * 0.6 * idle;
    }
    if (chop < 0.6) {
      // Wind-up (paw high and back, body leaning away), the strike, then a follow-through.
      const wind = smooth(chop / (CHOP_IMPACT * 0.75));
      const strike = smooth((chop - CHOP_IMPACT * 0.75) / (CHOP_IMPACT * 0.25));
      const settle = smooth((chop - CHOP_IMPACT) / (0.6 - CHOP_IMPACT));
      rightZ = mix(mix(mix(0.35, 2.3, wind), 0.7, strike), 0.35, settle);
      rightX = mix(mix(mix(-0.5, -0.9, wind), -1.3, strike), -0.5, settle);
      lean = (wind - strike) * -0.08 + strike * (1 - settle) * 0.1;
      stretch = strike * (1 - settle) * -0.06 + wind * (1 - strike) * 0.03;
      turn = mix(turn, 0.35 * pose.look, 1 - settle);
      nod = mix(nod, 0.2, 1 - settle);
    }
    const puzzle = puzzled(t - pose.shrugAt);
    if (puzzle > 0) {
      // A kind, puzzled look: head tilted, one paw scratching his head, the other on his hip.
      tilt = mix(tilt, 0.26, puzzle);
      turn = mix(turn, -0.12, puzzle);
      rightZ = mix(rightZ, 2.75 + Math.sin(t * 16) * 0.07 * idle, puzzle);
      rightX = mix(rightX, -0.25, puzzle);
      leftZ = mix(leftZ, -0.75, puzzle);
      leftX = mix(leftX, 0.15, puzzle);
      browSkew = mix(browSkew, 1, puzzle);
      browLift = mix(browLift, 0.5, puzzle);
    }
    // A slip after a cheer cuts the cheer short: the newer moment is the one to read.
    if (cheer < 1.2 && pose.cheerAt >= pose.shrugAt) {
      // Crouch, leap with his arms flung up, land squashed, settle.
      const jump = cheerJump(cheer);
      const arms = smooth(cheer / 0.2) * (1 - smooth((cheer - 0.9) / 0.3));
      hop = jump.lift * 0.32;
      stretch = jump.stretch;
      leftZ = mix(leftZ, -2.5 + Math.sin(cheer * 18) * 0.15 * idle, arms);
      rightZ = mix(rightZ, 2.5 - Math.sin(cheer * 18) * 0.15 * idle, arms);
      leftX = mix(leftX, -0.2, arms);
      rightX = mix(rightX, -0.2, arms);
      tilt = mix(tilt, 0, arms);
      turn = mix(turn, 0, arms);
      nod = mix(nod, -0.12, arms);
      browLift = mix(browLift, 1, arms);
      joy = arms;
    }
    if (pose.dancing) {
      const beat = t * 4;
      const bounce = Math.abs(Math.sin(beat));
      hop = bounce * 0.3;
      // Squashed at the bottom of each bounce, stretched at the top.
      stretch = (bounce - 0.35) * 0.1;
      leftZ = -1.6 - Math.sin(beat) * 0.9;
      rightZ = 1.6 - Math.sin(beat) * 0.9;
      leftX = rightX = -0.3;
      tilt = Math.sin(beat) * 0.18;
      spin = pose.calm ? 0 : Math.sin(t * 1.3) * 0.6;
      browLift = 1;
      joy = 1;
    }
    left.rotation.set(leftX, 0, leftZ);
    right.rotation.set(rightX, 0, rightZ);
    // Breathing lifts the chest and shoulders a touch.
    const breath = Math.sin(t * 2.1) * idle;
    left.position.y = right.position.y = 1.32 + breath * 0.012;
    this.chest.scale.set(1 - breath * 0.008, 1 + breath * 0.014, 1 + breath * 0.01);
    this.body.position.y = hop;
    this.body.rotation.set(lean, spin, 0);
    this.body.scale.set(1 - stretch * 0.5, 1 + stretch, 1 - stretch * 0.5);
    this.head.rotation.set(nod, turn, tilt);
    for (const [index, brow] of this.brows.entries()) {
      const side = index ? 1 : -1;
      // The brow on the side he tilts toward lifts higher: a friendly "hmm?".
      const skew = side * browSkew * 0.05;
      brow.position.y = 0.2 + browLift * 0.035 + skew;
      // Inner ends up for a soft, kind face; more so when he worries or wonders.
      brow.rotation.z = Math.PI / 2 - side * (0.15 + browLift * 0.1) + side * skew * 4;
    }
    // The mouth opens for joy, and for "oh no!".
    const wide = Math.max(joy, fans && alarm < 1.4 ? 1 : 0);
    this.open.scale.setScalar(Math.max(0.001, wide));
    this.smile.visible = wide < 0.5;
    if (t > this.blinkAt + 0.14) this.blinkAt = t + 2.6 + ((t * 7.1) % 2.4);
    const closed = t > this.blinkAt && t < this.blinkAt + 0.14;
    // Happy squints while cheering.
    for (const eye of this.eyes) eye.scale.y = closed ? 0.12 : 1.15 - joy * 0.45;
  }
}

export type AnimalKind = 'fox' | 'rabbit' | 'hedgehog' | 'squirrel';

const COATS: Record<AnimalKind, { fur: string; light: string; dark: string }> = {
  fox: { fur: '#e5793b', light: '#fff4e6', dark: '#3a2418' },
  rabbit: { fur: '#e9e2da', light: '#fffaf6', dark: '#b9a99c' },
  hedgehog: { fur: '#c9a57e', light: '#f1dcc0', dark: '#5b4031' },
  squirrel: { fur: '#c0622d', light: '#f4dcc0', dark: '#7a3a17' },
};

export interface AnimalPose {
  readonly calm: boolean;
  /** When it got its box (a hop and a wave), and when the child last slipped (a puzzled tilt). */
  readonly cheerAt: number;
  readonly puzzledAt: number;
  /** Which way the tray is, for its glances: -1 to its left on screen, 0 ahead. */
  readonly look: number;
}

/**
 * A woodland customer at the counter: a fox, a rabbit, a hedgehog or a squirrel, each built
 * from soft shapes with its own ears, tail and colours. It pops up, breathes and peeks at the
 * tray while it waits, tilts its head at a slip, and crouches, hops and waves for its box.
 */
export class Animal {
  readonly root = new Group();
  private readonly body = new Group();
  private readonly head = new Group();
  private readonly arms: Group[] = [];
  private readonly eyes: Mesh[];
  private readonly ears: Object3D[] = [];
  private readonly tail?: Object3D;
  private blinkAt = 1.3;
  private readonly phase = Math.random() * 6;

  constructor(readonly kind: AnimalKind) {
    const coat = COATS[kind];
    const fur = paint(coat.fur, { roughness: 0.9 });
    const light = paint(coat.light, { roughness: 0.85 });
    const dark = paint(coat.dark, { roughness: 0.85 });
    const nose = paint('#24160e', { roughness: 0.25 });
    this.root.add(this.body);
    this.body.add(ball(fur, 0.42, 0, 0.5, 0, [1, 1.1, 0.9], 24));
    this.body.add(ball(light, 0.28, 0, 0.46, 0.22, [1, 1.2, 0.6]));
    for (const side of [-1, 1]) {
      const shoulder = new Group();
      shoulder.position.set(side * 0.36, 0.72, 0.04);
      const arm = limb(fur, 0.08, 0.26);
      arm.position.y = -0.18;
      shoulder.add(arm);
      shoulder.rotation.z = side * 0.3;
      this.arms.push(shoulder);
      this.body.add(shoulder);
    }
    this.head.position.set(0, 1.12, 0.02);
    this.body.add(this.head);
    this.head.add(ball(fur, 0.36, 0, 0, 0, [1.05, 0.95, 0.95], 24));
    this.eyes = eyes(this.head, 0.13, 0.05, 0.3, 0.05);
    const blush = paint('#f29a8f', { transparent: true, opacity: 0.55 });
    for (const side of [-1, 1])
      this.head.add(ball(blush, 0.06, side * 0.22, -0.08, 0.27, [1, 0.7, 0.4], 10));

    if (kind === 'fox') {
      this.head.add(ball(light, 0.18, 0, -0.1, 0.28, [1, 0.75, 1.1]));
      this.head.add(ball(nose, 0.05, 0, -0.06, 0.48, [1.2, 1, 1], 10));
      for (const side of [-1, 1]) {
        const ear = new Mesh(new ConeGeometry(0.12, 0.3, 14), fur);
        ear.position.set(side * 0.22, 0.34, 0);
        ear.rotation.z = -side * 0.3;
        const tip = new Mesh(new ConeGeometry(0.06, 0.12, 10), dark);
        tip.position.y = 0.1;
        ear.add(tip);
        this.head.add(ear);
        this.ears.push(ear);
      }
      const tail = ball(fur, 0.2, 0.42, 0.42, -0.2, [1, 2, 1], 16);
      tail.rotation.z = -0.8;
      tail.add(ball(light, 0.12, 0, 0.18, 0, [1, 0.6, 1], 12));
      this.body.add(tail);
      this.tail = tail;
    } else if (kind === 'rabbit') {
      this.head.add(ball(light, 0.15, 0, -0.1, 0.26, [1.2, 0.8, 0.8]));
      this.head.add(ball(paint('#e8879b'), 0.045, 0, -0.04, 0.39, [1.2, 0.9, 1], 10));
      for (const side of [-1, 1]) {
        // Ears hinge at their base, so they can droop at a slip and spring up for joy.
        const hinge = new Group();
        hinge.position.set(side * 0.13, 0.3, -0.02);
        hinge.rotation.z = -side * 0.14;
        const ear = limb(fur, 0.08, 0.42);
        ear.position.y = 0.22;
        ear.scale.z = 0.6;
        const inner = limb(paint('#f2b8c6'), 0.045, 0.34);
        inner.position.z = 0.04;
        ear.add(inner);
        hinge.add(ear);
        this.head.add(hinge);
        this.ears.push(hinge);
      }
      this.body.add(ball(light, 0.12, 0, 0.3, -0.38, [1, 1, 1], 12));
    } else if (kind === 'hedgehog') {
      this.head.add(ball(light, 0.17, 0, -0.08, 0.26, [0.9, 0.8, 1.3]));
      this.head.add(ball(nose, 0.05, 0, -0.06, 0.48, [1, 1, 1], 10));
      for (const side of [-1, 1]) {
        const ear = ball(dark, 0.07, side * 0.24, 0.24, 0.05, [1, 1, 0.6], 10);
        this.head.add(ear);
        this.ears.push(ear);
      }
      // A cloak of soft spines over the back of the head and body.
      const spines = paint(coat.dark, { roughness: 0.9 });
      const spine = new ConeGeometry(0.06, 0.24, 8);
      for (let ring = 0; ring < 4; ring++)
        for (let index = 0; index < 9; index++) {
          const angle = -1.3 + (index / 8) * 2.6;
          const tilt = 0.2 + ring * 0.38;
          const mesh = new Mesh(spine, spines);
          const r = 0.4;
          mesh.position.set(
            Math.sin(angle) * r * Math.cos(tilt - 0.6),
            1.2 - ring * 0.22,
            -Math.cos(angle) * r * 0.8 - 0.05,
          );
          mesh.lookAt(mesh.position.x * 3, mesh.position.y + 0.3, mesh.position.z * 3);
          mesh.rotateX(Math.PI / 2);
          this.body.add(mesh);
        }
    } else {
      this.head.add(ball(light, 0.16, 0, -0.1, 0.26, [1.1, 0.8, 0.9]));
      this.head.add(ball(nose, 0.045, 0, -0.04, 0.42, [1.2, 1, 1], 10));
      for (const side of [-1, 1]) {
        const ear = new Mesh(new ConeGeometry(0.09, 0.22, 12), fur);
        ear.position.set(side * 0.2, 0.34, 0);
        ear.rotation.z = -side * 0.15;
        const tuft = new Mesh(new ConeGeometry(0.04, 0.1, 8), dark);
        tuft.position.y = 0.14;
        ear.add(tuft);
        this.head.add(ear);
        this.ears.push(ear);
      }
      // A big bushy tail curling up behind.
      const tail = new Group();
      tail.position.set(0.2, 0.3, -0.35);
      tail.add(ball(fur, 0.22, 0.1, 0.25, 0, [0.9, 1.4, 0.8], 16));
      tail.add(ball(fur, 0.26, 0.18, 0.75, -0.05, [1, 1.1, 0.8], 16));
      tail.add(ball(light, 0.14, 0.05, 0.95, 0.05, [1, 0.8, 0.8], 12));
      this.body.add(tail);
      this.tail = tail;
    }
  }

  update(t: number, pose: AnimalPose) {
    const idle = pose.calm ? 0 : 1;
    const tt = t + this.phase;
    const cheer = t - pose.cheerAt;
    const puzzle = puzzled(t - pose.puzzledAt);
    const look = glance(tt, 1) * idle * pose.look;
    const jump = cheerJump(cheer);
    const waving = cheer >= 0 && cheer < 1.8;
    const wave = waving ? Math.sin(cheer * 14) * 0.5 * (idle || 0.3) : 0;
    const breath = Math.sin(tt * 2.2) * idle;
    this.body.position.y = jump.lift * 0.28 + breath * 0.012;
    this.body.scale.set(1 - jump.stretch * 0.5, 1 + jump.stretch + breath * 0.012, 1);
    // Peeks at the tray, tilts its head at a slip (as if to say "hmm?"), lifts its chin for joy.
    this.head.rotation.set(
      Math.abs(look) * 0.18 - (waving ? 0.12 : 0),
      look * 0.45 + puzzle * 0.12,
      mix(Math.sin(tt * 1.1) * 0.08 * idle, -0.28, puzzle),
    );
    this.arms[0].rotation.z = mix(-0.3, -1.1, puzzle * 0.6);
    this.arms[0].rotation.x = -puzzle * 0.9;
    this.arms[1].rotation.z = waving ? mix(0.3, 2.5 + wave, smooth(cheer / 0.18)) : 0.3;
    // Ears droop a little at a slip and perk up at a cheer; the tail swishes.
    const perk = waving ? Math.sin(Math.min(1, cheer / 0.3) * Math.PI) * 0.25 : 0;
    for (const [index, ear] of this.ears.entries()) {
      const side = index ? 1 : -1;
      const base = this.kind === 'fox' ? 0.3 : this.kind === 'rabbit' ? 0.14 : 0.15;
      ear.rotation.z = -side * (base + puzzle * 0.35 * (side < 0 ? 1 : 0.3) - perk);
    }
    if (this.tail) this.tail.rotation.y = Math.sin(tt * 2.6) * 0.25 * idle + perk;
    if (tt > this.blinkAt + 0.14) this.blinkAt = tt + 2.2 + ((tt * 5.3) % 2.5);
    const closed = tt > this.blinkAt && tt < this.blinkAt + 0.14;
    for (const eye of this.eyes) eye.scale.y = closed ? 0.12 : 1.15;
  }
}
