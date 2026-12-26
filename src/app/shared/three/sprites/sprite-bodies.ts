import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  type MeshStandardMaterial,
  type Object3D,
  OctahedronGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { SPRITE_LOOKS, type FarSpriteId } from './sprite-looks';
import { ball, paint } from './sprite-paint';

/** What a body is built from, and where its moving parts go. */
export interface BodyKit {
  readonly add: (...parts: Object3D[]) => void;
  readonly skin: MeshStandardMaterial;
  readonly belly: MeshStandardMaterial;
  readonly trim: MeshStandardMaterial;
  /** Parts that sway. */
  readonly wings: Object3D[];
  /** Parts that turn round and round. */
  readonly spin: Object3D[];
}

/** How a sprite passes the time: one of the six habits in `idlePose`. */
export type Habit = 'hop' | 'sway' | 'wobble' | 'bob' | 'turn' | 'tick';

export interface FarSprite {
  readonly habit: Habit;
  /** Where the eyes sit, when not at 0.68 up and 0.38 out. */
  readonly eyes?: readonly [number, number];
  /** Standing sprites have feet, unless their body brings its own legs. */
  readonly feet?: false;
  readonly arms?: false;
  /** Frowns instead of grinning cheekily: the boss. */
  readonly cross?: true;
  readonly size?: number;
  /** Wider or taller than the rest: its picture is taken from further away. */
  readonly wide?: true;
  build(kit: BodyKit): void;
}

const mesh = (part: Mesh, x: number, y: number, z: number, tilt = 0) => {
  part.position.set(x, y, z);
  part.rotation.z = tilt;
  part.castShadow = true;
  return part;
};
const cone = (material: MeshStandardMaterial, r: number, h: number) =>
  new Mesh(new ConeGeometry(r, h, 18), material);
const can = (material: MeshStandardMaterial, top: number, bottom: number, h: number) =>
  new Mesh(new CylinderGeometry(top, bottom, h, 24), material);
const ring = (material: MeshStandardMaterial, r: number, tube: number, arc = Math.PI * 2) =>
  new Mesh(new TorusGeometry(r, tube, 10, 32, arc), material);
const glow = (color: string, strength = 0.8) =>
  paint(color, { emissive: color, emissiveIntensity: strength });

/** The usual round body with a pale belly. */
const round = ({ add, skin, belly }: BodyKit, wide = 1, tall = 1) => {
  add(ball(skin, 0.46, 0, 0.55, 0, [wide, tall, 0.95]));
  add(ball(belly, 0.29, 0, 0.32, 0.31, [1.05, 0.72, 0.5]));
};

export const FAR_SPRITES: Readonly<Record<FarSpriteId, FarSprite>> = {
  // A round nut under a woolly cap with a stalk, and a leaf that waves.
  acorn: {
    habit: 'hop',
    build(kit) {
      round(kit, 0.98, 1.04);
      const { add, trim, wings } = kit;
      add(
        mesh(
          new Mesh(new SphereGeometry(0.5, 26, 12, 0, Math.PI * 2, 0, 1.25), trim),
          0,
          0.62,
          -0.02,
        ),
      );
      const knob = paint('#94633a');
      for (let row = 0; row < 3; row++)
        for (let index = 0; index < 9 - row * 2; index++) {
          const angle = (index / (9 - row * 2)) * Math.PI * 2 + row * 0.4;
          const out = 0.47 - row * 0.12;
          add(
            ball(
              knob,
              0.06,
              Math.sin(angle) * out,
              0.84 + row * 0.12,
              Math.cos(angle) * out - 0.02,
            ),
          );
        }
      add(mesh(can(trim, 0.035, 0.05, 0.22), 0.02, 1.2, -0.02, -0.25));
      const leaf = ball(
        paint('#e8743b', { side: DoubleSide }),
        0.17,
        0.2,
        1.24,
        -0.02,
        [1.4, 0.55, 0.2],
      );
      wings.push(leaf);
      add(leaf);
    },
  },
  // A round bee: stripes, glassy wings, a small sting and two feelers.
  buzzy: {
    habit: 'bob',
    build(kit) {
      round(kit, 1.04, 0.95);
      const { add, trim, wings } = kit;
      for (const z of [-0.12, -0.3]) {
        const stripe = ring(trim, z < -0.2 ? 0.36 : 0.45, 0.055);
        stripe.position.set(0, 0.55, z);
        add(stripe);
      }
      const sting = cone(trim, 0.06, 0.2);
      sting.position.set(0, 0.5, -0.5);
      sting.rotation.x = -Math.PI / 2;
      add(sting);
      const glass = paint('#eaf8ff', { transparent: true, opacity: 0.75, side: DoubleSide });
      for (const side of [-1, 1]) {
        const wing = new Group();
        wing.position.set(side * 0.22, 0.92, -0.14);
        wing.add(ball(glass, 0.28, side * 0.26, 0.16, 0, [1.15, 0.7, 0.08]));
        wing.add(ball(glass, 0.18, side * 0.24, -0.04, 0.01, [1.1, 0.7, 0.08]));
        wings.push(wing);
        add(wing);
        add(mesh(can(trim, 0.014, 0.014, 0.28), side * 0.14, 1.06, 0.12, side * -0.4));
        add(ball(trim, 0.045, side * 0.2, 1.2, 0.12));
      }
    },
  },
  // A snail under a big rolled-up house, with feelers instead of ears.
  shelly: {
    habit: 'sway',
    feet: false,
    arms: false,
    build(kit) {
      const { add, skin, belly, trim, wings } = kit;
      add(ball(skin, 0.36, 0, 0.58, 0.1, [1, 1.05, 0.9]));
      add(ball(belly, 0.24, 0, 0.44, 0.3, [1, 1, 0.5]));
      add(ball(skin, 0.34, 0, 0.13, 0, [1.25, 0.42, 1.7]));
      const shell = new Group();
      shell.position.set(0, 0.72, -0.34);
      shell.add(ball(trim, 0.52, 0, 0, 0, [1, 1, 0.72]));
      const light = paint('#e59a5c');
      for (const [r, tube] of [
        [0.4, 0.075],
        [0.24, 0.07],
        [0.09, 0.06],
      ])
        for (const side of [-1, 1]) {
          const curl = ring(light, r, tube);
          curl.position.set(side * (0.42 - r * 0.42), 0, 0);
          curl.rotation.y = Math.PI / 2;
          shell.add(curl);
        }
      const rim = ring(light, 0.47, 0.06);
      rim.position.z = 0.16;
      shell.add(rim);
      add(shell);
      for (const side of [-1, 1]) {
        const feeler = new Group();
        feeler.position.set(side * 0.13, 0.86, 0.14);
        feeler.add(mesh(can(skin, 0.03, 0.045, 0.3), side * 0.05, 0.14, 0, side * -0.3));
        feeler.add(ball(paint('#fffefc'), 0.06, side * 0.1, 0.3, 0));
        wings.push(feeler);
        add(feeler);
      }
    },
    eyes: [0.64, 0.4],
  },
  // A crab: wide, on six little legs, with two claws that snap.
  pinch: {
    habit: 'sway',
    feet: false,
    arms: false,
    build(kit) {
      const { add, skin, belly, trim, wings } = kit;
      add(ball(skin, 0.5, 0, 0.55, 0, [1.18, 0.82, 0.86]));
      add(ball(belly, 0.32, 0, 0.42, 0.24, [1.2, 0.72, 0.5]));
      for (const side of [-1, 1]) {
        for (let leg = 0; leg < 3; leg++) {
          const at = 0.3 + leg * 0.13;
          add(mesh(can(trim, 0.045, 0.03, 0.34), side * at, 0.17, 0.1 - leg * 0.14, side * 0.5));
        }
        const claw = new Group();
        claw.position.set(side * 0.62, 0.66, 0.12);
        claw.add(mesh(can(skin, 0.07, 0.07, 0.26), side * -0.04, -0.06, 0, side * -0.9));
        claw.add(ball(trim, 0.17, side * 0.12, 0.16, 0, [0.95, 1.15, 0.7]));
        for (const jaw of [-1, 1])
          claw.add(mesh(cone(trim, 0.085, 0.26), side * 0.12 + jaw * 0.09, 0.38, 0, jaw * -0.2));
        wings.push(claw);
        add(claw);
      }
      // A sailor's scarf dot and two bumps on the shell.
      for (const x of [-0.24, 0, 0.24]) add(ball(trim, 0.07, x, 0.94 - Math.abs(x) * 0.2, 0.02));
    },
    eyes: [0.66, 0.36],
    wide: true,
  },
  // An octopus: a big head over eight arms that curl.
  inky: {
    habit: 'bob',
    feet: false,
    arms: false,
    build(kit) {
      const { add, skin, belly, trim, wings } = kit;
      add(ball(skin, 0.48, 0, 0.72, 0, [1, 1.08, 0.94]));
      add(ball(belly, 0.26, 0, 0.5, 0.34, [1.1, 0.7, 0.5]));
      for (let index = 0; index < 8; index++) {
        const angle = (index / 8) * Math.PI * 2 + 0.2;
        const arm = new Group();
        arm.position.set(Math.sin(angle) * 0.28, 0.36, Math.cos(angle) * 0.26);
        arm.rotation.y = angle;
        const curl = ring(skin, 0.17, 0.07, Math.PI * 1.15);
        curl.rotation.y = -Math.PI / 2;
        curl.rotation.x = Math.PI;
        curl.position.set(0, -0.08, 0.14);
        arm.add(curl);
        arm.add(ball(trim, 0.035, 0, -0.27, 0.16));
        wings.push(arm);
        add(arm);
      }
      for (const [x, y] of [
        [-0.24, 1.06],
        [0.2, 1.12],
        [0.02, 1.2],
      ])
        add(ball(trim, 0.06, x, y, 0.12, [1, 1, 0.6]));
    },
    eyes: [0.78, 0.42],
  },
  // A cactus with ribs, spines, two stubby arms and a flower.
  prickle: {
    habit: 'sway',
    arms: false,
    build(kit) {
      const { add, skin, belly, trim, wings } = kit;
      add(ball(skin, 0.44, 0, 0.62, 0, [0.95, 1.28, 0.92]));
      add(ball(belly, 0.27, 0, 0.44, 0.26, [1, 0.85, 0.5]));
      const spine = paint('#fff6da');
      for (let index = 0; index < 14; index++) {
        const angle = (index / 14) * Math.PI * 2;
        const y = 0.45 + (index % 3) * 0.24;
        const out = 0.41 * Math.sqrt(Math.max(0.1, 1 - ((y - 0.62) / 0.58) ** 2));
        if (Math.cos(angle) > 0.55) continue;
        const thorn = cone(spine, 0.022, 0.13);
        thorn.position.set(Math.sin(angle) * (out + 0.04), y, Math.cos(angle) * (out + 0.02));
        thorn.rotation.set(Math.PI / 2, 0, -angle, 'YXZ');
        thorn.rotation.y = angle;
        add(thorn);
      }
      for (const side of [-1, 1]) {
        const arm = new Group();
        arm.position.set(side * 0.44, side > 0 ? 0.5 : 0.62, 0);
        arm.add(ball(skin, 0.13, side * 0.06, 0, 0, [1.3, 0.85, 0.9]));
        arm.add(ball(skin, 0.12, side * 0.18, 0.16, 0, [0.9, 1.5, 0.9]));
        wings.push(arm);
        add(arm);
      }
      for (let leaf = 0; leaf < 6; leaf++) {
        const angle = (leaf / 6) * Math.PI * 2;
        add(ball(trim, 0.1, Math.cos(angle) * 0.13, 1.2, Math.sin(angle) * 0.13, [1, 0.6, 1]));
      }
      add(ball(paint('#ffd43f'), 0.08, 0, 1.24, 0));
    },
  },
  // A tin toy: a riveted barrel, a wind-up key on its back and a lamp on its head.
  clank: {
    habit: 'tick',
    build(kit) {
      const { add, skin, belly, trim, spin } = kit;
      add(mesh(can(skin, 0.42, 0.46, 0.72), 0, 0.56, 0));
      add(ball(skin, 0.42, 0, 0.92, 0, [1, 0.5, 1]));
      add(ball(belly, 0.28, 0, 0.4, 0.37, [1, 0.62, 0.5]));
      for (const y of [0.24, 0.88]) {
        const band = ring(trim, 0.455, 0.035);
        band.rotation.x = Math.PI / 2;
        band.position.y = y;
        add(band);
      }
      for (let index = 0; index < 10; index++) {
        const angle = (index / 10) * Math.PI * 2 + 0.3;
        add(ball(trim, 0.035, Math.sin(angle) * 0.46, 0.8, Math.cos(angle) * 0.46));
      }
      add(mesh(can(trim, 0.03, 0.03, 0.2), 0, 1.2, 0));
      add(ball(glow('#ff6a4a'), 0.085, 0, 1.34, 0));
      const key = new Group();
      key.position.set(0.5, 0.6, -0.16);
      key.rotation.z = Math.PI / 2;
      const turner = new Group();
      turner.add(mesh(can(trim, 0.04, 0.04, 0.24), 0, -0.1, 0));
      for (const side of [-1, 1]) {
        const loop = ring(trim, 0.1, 0.035);
        loop.position.set(side * 0.1, -0.24, 0);
        turner.add(loop);
      }
      key.add(turner);
      spin.push(turner);
      add(key);
    },
    eyes: [0.7, 0.47],
    wide: true,
  },
  // A small flame that lives in an old lantern: warm, a little see-through, with a handle.
  flicker: {
    habit: 'wobble',
    build(kit) {
      const { add, skin, belly, trim, wings } = kit;
      add(ball(skin, 0.38, 0, 0.58, 0, [1, 1.12, 0.95]));
      add(ball(belly, 0.23, 0, 0.5, 0.22, [1, 0.9, 0.5]));
      const tongue = cone(glow('#ffb347', 0.7), 0.17, 0.42);
      tongue.position.set(0, 1.12, 0);
      wings.push(tongue);
      add(tongue);
      add(mesh(can(trim, 0.42, 0.5, 0.1), 0, 0.14, 0));
      add(mesh(can(trim, 0.2, 0.46, 0.14), 0, 1.02, -0.02));
      for (let index = 0; index < 4; index++) {
        const angle = (index / 4) * Math.PI * 2 + Math.PI / 4;
        add(
          mesh(can(trim, 0.028, 0.028, 0.86), Math.sin(angle) * 0.45, 0.58, Math.cos(angle) * 0.45),
        );
      }
      const handle = ring(trim, 0.24, 0.03, Math.PI);
      handle.position.set(0, 1.12, -0.08);
      add(handle);
    },
    eyes: [0.66, 0.33],
  },
  // A sugar-dusted gumdrop with a whipped-cream curl and a cherry.
  gumdrop: {
    habit: 'wobble',
    eyes: [0.7, 0.42],
    build(kit) {
      const { add, skin, belly, trim, wings } = kit;
      add(ball(skin, 0.48, 0, 0.5, 0, [1.02, 0.95, 0.94]));
      add(ball(skin, 0.34, 0, 0.86, 0, [1, 0.9, 0.95]));
      add(ball(belly, 0.28, 0, 0.36, 0.35, [1, 0.8, 0.5]));
      const sugar = paint('#fffefc');
      for (let index = 0; index < 22; index++) {
        const angle = index * 2.4;
        const y = 0.24 + (index % 7) * 0.12;
        if (Math.cos(angle) > 0.5) continue;
        const out = y > 0.8 ? 0.33 : 0.47;
        add(ball(sugar, 0.026, Math.sin(angle) * out, y, Math.cos(angle) * out));
      }
      const cream = paint('#fff4e6');
      for (const [r, y] of [
        [0.26, 1.08],
        [0.19, 1.2],
        [0.11, 1.3],
      ])
        add(ball(cream, r, 0, y, 0, [1, 0.5, 1]));
      add(ball(glow('#e0314f', 0.15), 0.1, 0, 1.42, 0));
      for (const side of [-1, 1]) {
        const bow = ball(trim, 0.15, side * 0.4, 0.98, 0.02, [1.2, 0.8, 0.5]);
        wings.push(bow);
        add(bow);
      }
    },
  },
  // A comet: a round head with a star on its brow and a tail of light behind.
  dash: {
    habit: 'bob',
    build(kit) {
      round(kit);
      const { add, trim, wings } = kit;
      const tail: readonly (readonly [string, number, number, number])[] = [
        ['#ffd257', 0.36, 0.3, 0.75],
        ['#ff9a5c', 0.28, 0.62, 1],
        ['#ff6f91', 0.19, 0.92, 1.22],
      ];
      for (const [color, r, back, up] of tail) {
        const puff = ball(
          glow(color, 0.5),
          r,
          0.16 * back,
          0.5 + up * 0.42,
          -back * 0.55,
          [1, 0.8, 1.5],
        );
        puff.rotation.x = 0.7;
        wings.push(puff);
        add(puff);
      }
      const star = new Group();
      star.position.set(0, 1.02, 0.24);
      star.rotation.x = -0.5;
      for (let point = 0; point < 5; point++) {
        const ray = cone(trim, 0.07, 0.19);
        const angle = (point / 5) * Math.PI * 2;
        ray.position.set(Math.sin(angle) * 0.1, Math.cos(angle) * 0.1, 0);
        ray.rotation.z = -angle;
        star.add(ray);
      }
      star.add(ball(trim, 0.09, 0, 0, 0, [1, 1, 0.6]));
      add(star);
    },
  },
  // A jack-in-the-box: a painted box, a spring for a neck and a cap with bells.
  jack: {
    habit: 'hop',
    feet: false,
    build(kit) {
      const { add, skin, belly, trim, wings } = kit;
      const box = paint('#3f7fd0');
      add(mesh(new Mesh(new BoxGeometry(0.86, 0.42, 0.74), box), 0, 0.21, 0));
      const edge = paint('#ffd43f');
      add(mesh(new Mesh(new BoxGeometry(0.92, 0.07, 0.8), edge), 0, 0.42, 0));
      add(mesh(new Mesh(new BoxGeometry(0.92, 0.07, 0.8), edge), 0, 0.04, 0));
      const lid = new Mesh(new BoxGeometry(0.86, 0.06, 0.7), box);
      lid.position.set(0, 0.7, -0.52);
      lid.rotation.x = -1.9;
      add(lid);
      add(ball(edge, 0.09, 0, 0.23, 0.38, [1, 1, 0.4]));
      add(ball(skin, 0.36, 0, 0.78, 0, [1, 1.02, 0.95]));
      add(ball(belly, 0.2, 0, 0.66, 0.24, [1, 0.7, 0.5]));
      for (const side of [-1, 1]) {
        const horn = new Group();
        horn.position.set(side * 0.14, 1.02, -0.02);
        const cloth = cone(side < 0 ? trim : paint('#7a4fc0'), 0.2, 0.52);
        cloth.position.set(side * 0.16, 0.14, 0);
        cloth.rotation.z = side * -0.95;
        horn.add(cloth, ball(edge, 0.08, side * 0.4, 0.26, 0));
        wings.push(horn);
        add(horn);
      }
      const collar = ring(trim, 0.27, 0.08);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.5;
      add(collar);
    },
    eyes: [0.84, 0.32],
  },
  // The eclipse: a dark moon in front of the sun, with a burning ring and a crown of rays.
  umbra: {
    habit: 'turn',
    cross: true,
    size: 1.6,
    build(kit) {
      const { add, skin, belly, spin, wings } = kit;
      add(ball(skin, 0.48, 0, 0.68, 0));
      add(ball(belly, 0.26, 0, 0.5, 0.3, [1.1, 0.7, 0.5]));
      const crater = paint('#3d3776');
      for (const [x, y, r] of [
        [-0.3, 0.95, 0.09],
        [0.34, 0.86, 0.07],
        [0.2, 1.05, 0.05],
      ])
        add(ball(crater, r, x, y, 0.22, [1, 1, 0.5]));
      const fire = glow(SPRITE_LOOKS.umbra.trim, 0.9);
      const corona = new Group();
      corona.position.set(0, 0.68, -0.2);
      corona.add(ring(fire, 0.56, 0.055));
      const rays = new Group();
      for (let ray = 0; ray < 12; ray++) {
        const angle = (ray / 12) * Math.PI * 2;
        const spike = cone(fire, 0.06, ray % 2 ? 0.2 : 0.34);
        const out = ray % 2 ? 0.7 : 0.77;
        spike.position.set(Math.sin(angle) * out, Math.cos(angle) * out, 0);
        spike.rotation.z = -angle;
        rays.add(spike);
      }
      corona.add(rays);
      add(corona);
      wings.push(corona);
      const moonlet = new Group();
      moonlet.position.y = 0.6;
      const gem = new Mesh(
        new OctahedronGeometry(0.09),
        paint('#c8b8ff', { emissive: '#8f7ae8', emissiveIntensity: 0.6 }),
      );
      gem.position.set(0.78, 0, 0);
      moonlet.add(gem);
      spin.push(moonlet);
      add(moonlet);
    },
    eyes: [0.76, 0.42],
    wide: true,
  },
};
