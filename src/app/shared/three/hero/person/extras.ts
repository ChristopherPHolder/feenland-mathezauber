import type { AvatarHair } from '@feenland/ui';
import { mixColour } from '@feenland/ui';
import {
  CatmullRomCurve3,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import type { Kit } from '../../toy-kit';
import { type Ramp, roleColour } from '../rig/palette';
import { leafGeometry, petalGeometry, ring } from './gear';

/*
 * The hand-made pieces that go with the kit's parts: hair that is tied up, the smile, freckles,
 * skirts of petals and leaves. All in the kit's units (the figure stands about 2.2 tall, the
 * middle of the face is near y = 1.6), chunky like the kit.
 */

/** What is added to a head of hair: a tail, buns, spikes … */
export type HairExtra = 'ponytail' | 'pigtails' | 'buns' | 'braid' | 'spikes' | 'afro';

/** Which head a hairstyle is built on, how far its hair reaches, and what is added. */
export interface HairLook {
  readonly parts: readonly string[];
  /** The top of the hair and its half width, for a hat to sit on. */
  readonly top: number;
  readonly wide: number;
  /** How much higher this head's face sits than the others'. */
  readonly lift: number;
  /** How far the hair stands out over the forehead, for goggles pushed up on it. */
  readonly brow?: number;
  readonly extra?: HairExtra;
}

export const HAIR_LOOKS: Readonly<Record<AvatarHair, HairLook>> = {
  long: { parts: ['skull', 'hair_long'], top: 2.16, wide: 0.57, lift: 0 },
  curly: { parts: ['skull', 'hair_wavy'], top: 2.18, wide: 0.56, lift: 0 },
  short: { parts: ['skull', 'hair_short'], top: 2.28, wide: 0.48, lift: 0 },
  bob: { parts: ['skull', 'hair_swept'], top: 2.27, wide: 0.51, lift: 0, brow: 0.09 },
  ponytail: {
    parts: ['skull', 'hair_swept'],
    top: 2.27,
    wide: 0.51,
    lift: 0,
    brow: 0.09,
    extra: 'ponytail',
  },
  pigtails: {
    parts: ['skull', 'hair_swept'],
    top: 2.27,
    wide: 0.51,
    lift: 0,
    brow: 0.09,
    extra: 'pigtails',
  },
  buns: { parts: ['skull', 'hair_short'], top: 2.3, wide: 0.5, lift: 0, extra: 'buns' },
  braid: { parts: ['skull', 'hair_short'], top: 2.28, wide: 0.48, lift: 0, extra: 'braid' },
  spiky: { parts: ['skull', 'hair_short'], top: 2.36, wide: 0.48, lift: 0, extra: 'spikes' },
  afro: { parts: ['skull'], top: 2.4, wide: 0.6, lift: 0, extra: 'afro' },
};

/** The bare head, for under a helmet or a hood. */
export const BARE_HEAD: HairLook = { parts: ['skull'], top: 1.95, wide: 0.45, lift: 0 };

export function buildHairExtra(kit: Kit, kind: HairExtra, hair: Ramp, tie: string): Group {
  const group = new Group();
  const locks = kit.mat(roleColour(hair), { roughness: 0.8 });
  const deep = kit.mat(mixColour(hair[0], hair[1], 0.62), { roughness: 0.8 });
  const band = kit.mat(tie, { roughness: 0.6 });
  const lock = (
    rx: number,
    ry: number,
    rz: number,
    x: number,
    y: number,
    z: number,
    dark = false,
  ) => group.add(kit.blob(dark ? deep : locks, rx, ry, rz, x, y, z));
  switch (kind) {
    case 'ponytail':
      group.add(kit.blob(band, 0.1, 0.07, 0.1, 0, 1.99, -0.5));
      lock(0.17, 0.2, 0.15, 0, 1.86, -0.62);
      lock(0.15, 0.2, 0.13, 0, 1.63, -0.7);
      lock(0.11, 0.17, 0.1, 0, 1.4, -0.7, true);
      lock(0.07, 0.11, 0.07, 0, 1.24, -0.67, true);
      break;
    case 'pigtails':
      for (const side of [-1, 1]) {
        group.add(kit.blob(band, 0.075, 0.06, 0.075, side * 0.5, 1.66, -0.14));
        lock(0.14, 0.17, 0.14, side * 0.61, 1.5, -0.13);
        lock(0.12, 0.16, 0.12, side * 0.65, 1.27, -0.11);
        lock(0.08, 0.12, 0.08, side * 0.63, 1.08, -0.09, true);
      }
      break;
    case 'buns':
      for (const side of [-1, 1]) {
        lock(0.21, 0.2, 0.21, side * 0.37, 2.24, -0.1);
        group.add(kit.blob(band, 0.13, 0.035, 0.13, side * 0.33, 2.1, -0.09));
      }
      break;
    case 'braid': {
      const steps = 7;
      for (let step = 0; step < steps; step++) {
        const share = step / (steps - 1);
        const r = 0.14 - share * 0.055;
        lock(
          r,
          r * 0.95,
          r * 0.9,
          (step % 2 ? 1 : -1) * 0.035,
          1.74 - share * 0.86,
          -0.53 - Math.sin(share * Math.PI) * 0.06,
          step % 2 === 1,
        );
      }
      group.add(kit.blob(band, 0.085, 0.045, 0.085, 0, 0.84, -0.53));
      lock(0.07, 0.1, 0.07, 0, 0.73, -0.53);
      break;
    }
    case 'spikes': {
      const spike = (x: number, z: number, lean: number, turn: number, height: number) => {
        const mesh = new Mesh(kit.cone, locks);
        mesh.scale.set(0.13, height, 0.13);
        const pivot = new Group();
        pivot.position.set(x, 2.1, z);
        pivot.rotation.set(0, turn, 0);
        mesh.position.y = height / 2;
        const tilt = new Group();
        tilt.rotation.x = lean;
        tilt.add(mesh);
        pivot.add(tilt);
        group.add(pivot);
      };
      spike(0, -0.02, 0, 0, 0.36);
      for (let index = 0; index < 6; index++) {
        const turn = (index / 6) * Math.PI * 2 + 0.3;
        spike(Math.sin(turn) * 0.2, Math.cos(turn) * 0.2 - 0.04, 0.55, turn, 0.3);
      }
      break;
    }
    case 'afro': {
      // A soft round cloud of curls, not a tower: small bumps all round one big ball.
      lock(0.57, 0.47, 0.55, 0, 1.96, -0.12);
      for (let index = 0; index < 10; index++) {
        const turn = (index / 10) * Math.PI * 2;
        lock(
          0.17,
          0.17,
          0.17,
          Math.sin(turn) * 0.45,
          1.98 + (index % 2) * 0.1,
          -0.12 + Math.cos(turn) * 0.43,
          index % 2 === 1,
        );
      }
      for (let index = 0; index < 5; index++) {
        const turn = (index / 5) * Math.PI * 2 + 0.3;
        lock(0.17, 0.14, 0.17, Math.sin(turn) * 0.24, 2.3, -0.12 + Math.cos(turn) * 0.24);
      }
      break;
    }
  }
  return group;
}

/** A friendly mouth on the face at `z`: a smile that opens into a laugh. */
export interface Mouth {
  readonly group: Group;
  /** 0 a smile, 1 a big open laugh. */
  open(joy: number): void;
}

export function buildMouth(
  kit: Kit,
  skin: string,
  y: number,
  frontZ: (x: number, y: number) => number,
): Mouth {
  const group = new Group();
  const line = kit.mat(mixColour(skin, '#4a1420', 0.72), { roughness: 0.7 });
  // The smile is drawn on the face itself: a curve that follows the cheeks round.
  const smile = new Mesh(
    kit.shape(`avatar-smile|${y}`, () => {
      const points: Vector3[] = [];
      for (let step = 0; step <= 10; step++) {
        const angle = Math.PI * (1.14 + (0.72 * step) / 10);
        const px = Math.cos(angle) * 0.1;
        const py = y + 0.075 + Math.sin(angle) * 0.1;
        points.push(new Vector3(px, py, frontZ(px, py) + 0.003));
      }
      return new TubeGeometry(new CatmullRomCurve3(points), 20, 0.015, 6);
    }),
    line,
  );
  const laugh = new Group();
  // Pressed on the face where the smile is, leaning back with the chin.
  laugh.position.set(0, y, frontZ(0, y + 0.03) + 0.004);
  laugh.rotation.x = lean(frontZ, 0, y + 0.03);
  // The open mouth: the lower half of a disc, a tongue inside.
  const inside = new Mesh(
    kit.shape('avatar-laugh', () => new CircleGeometry(0.1, 14, Math.PI, Math.PI)),
    kit.mat('#5a1626', { roughness: 0.8 }),
  );
  inside.position.set(0, 0.035, 0.006);
  const tongue = new Mesh(
    kit.shape('avatar-tongue', () => new CircleGeometry(0.05, 10, Math.PI, Math.PI)),
    kit.mat('#f0748c', { roughness: 0.7 }),
  );
  tongue.position.set(0, -0.022, 0.009);
  tongue.scale.set(1, 0.8, 1);
  laugh.add(inside, tongue);
  group.add(smile, laugh);
  const open = (joy: number) => {
    const wide = Math.min(1, Math.max(0, joy));
    laugh.visible = wide > 0.15;
    laugh.scale.set(0.85 + wide * 0.25, 0.3 + wide * 0.9, 1);
    smile.scale.x = 1 + wide * 0.12;
  };
  open(0);
  return { group, open };
}

/** How the face leans back at (x, y), as a turn about x for something pressed on it. */
function lean(frontZ: (x: number, y: number) => number, x: number, y: number): number {
  return Math.atan2(frontZ(x, y + 0.05) - frontZ(x, y - 0.05), 0.1);
}

/** Half the gap between the eyes, and how big they are drawn: bright, not goggling. */
const EYE_APART = 0.175;
const EYE_SIZE = 0.8;

/**
 * Two big storybook eyes, pressed on the face: a white, an iris in the eye colour, a pupil and
 * two glints, under a dark lash line. A girl's lashes flick out at the corners. They are built
 * round `y`, so the group that holds them can squash to blink.
 */
export function buildEyes(
  kit: Kit,
  colour: string,
  girl: boolean,
  y: number,
  frontZ: (x: number, y: number) => number,
): Group {
  const group = new Group();
  const white = kit.mat('#fffefb', { roughness: 0.35 });
  const iris = kit.mat(colour, { roughness: 0.3 });
  const ring = kit.mat(mixColour(colour, '#12081c', 0.45), { roughness: 0.3 });
  const pupil = kit.mat('#170d22', { roughness: 0.25 });
  const lash = kit.mat('#2b1a22', { roughness: 0.6 });
  for (const side of [-1, 1]) {
    const x = side * EYE_APART;
    const eye = new Group();
    eye.scale.setScalar(EYE_SIZE);
    eye.position.set(x, 0, frontZ(x, y) - 0.004);
    // Turned to lie on the cheek, which curves away to the side.
    eye.rotation.set(
      -lean(frontZ, x, y) * 0.6,
      Math.atan2(frontZ(x - 0.07, y) - frontZ(x + 0.07, y), 0.14) * 0.8,
      0,
    );
    eye.add(
      kit.blob(lash, 0.1, 0.112, 0.012, 0, 0.012, 0),
      kit.blob(white, 0.094, 0.11, 0.014, 0, 0, 0.004),
      kit.blob(ring, 0.074, 0.09, 0.014, -side * 0.008, -0.01, 0.009),
      kit.blob(iris, 0.062, 0.078, 0.014, -side * 0.008, -0.012, 0.012),
      kit.blob(pupil, 0.036, 0.048, 0.014, -side * 0.008, -0.008, 0.016),
      kit.blob(white, 0.024, 0.026, 0.008, 0.022 - side * 0.008, 0.03, 0.027),
      kit.blob(white, 0.011, 0.012, 0.006, -0.03 - side * 0.008, -0.04, 0.026),
    );
    if (girl)
      for (const [dx, dy, turn] of [
        [0.092, 0.075, 0.7],
        [0.112, 0.04, 0.35],
      ] as const) {
        const flick = kit.blob(lash, 0.034, 0.011, 0.008, side * dx, dy, 0.002);
        flick.rotation.z = side * turn;
        eye.add(flick);
      }
    group.add(eye);
  }
  return group;
}

/** Soft, friendly brows, nearly level. */
export function buildBrows(
  kit: Kit,
  hair: string,
  girl: boolean,
  y: number,
  frontZ: (x: number, y: number) => number,
): Group {
  const group = new Group();
  const colour = kit.mat(mixColour(hair, '#3a2620', 0.4), { roughness: 0.8 });
  for (const side of [-1, 1]) {
    const x = side * (EYE_APART + 0.005);
    const brow = kit.blob(
      colour,
      girl ? 0.066 : 0.072,
      girl ? 0.015 : 0.02,
      0.014,
      x,
      y,
      frontZ(x, y) + 0.002,
    );
    brow.rotation.set(-lean(frontZ, x, y), side * 0.2, -side * 0.03);
    group.add(brow);
  }
  return group;
}

/** Freckles over the nose and cheeks, pressed on the face at each dot's own `z`. */
export function buildFreckles(
  kit: Kit,
  skin: string,
  y: number,
  frontZ: (x: number, y: number) => number,
): Group {
  const group = new Group();
  const dot = kit.mat(mixColour(skin, '#8a3d1c', 0.55), { roughness: 0.9 });
  const spots: readonly (readonly [number, number])[] = [
    [0.2, 0],
    [0.27, 0.035],
    [0.31, -0.02],
    [0.235, -0.045],
  ];
  for (const side of [-1, 1])
    for (const [x, dy] of spots) {
      const z = frontZ(side * x, y + dy);
      group.add(kit.blob(dot, 0.017, 0.017, 0.006, side * x, y + dy, z));
    }
  return group;
}

/** Rosy cheeks. */
export function buildBlush(kit: Kit, y: number, frontZ: (x: number, y: number) => number): Group {
  const group = new Group();
  const rose = kit.mat('#ff8fa6', { roughness: 0.9, transparent: true, opacity: 0.42 });
  for (const side of [-1, 1]) {
    const cheek = new Mesh(kit.disc, rose);
    cheek.scale.set(0.085, 0.06, 1);
    cheek.position.set(side * 0.29, y, frontZ(side * 0.29, y) + 0.006);
    cheek.rotation.y = side * 0.35;
    cheek.renderOrder = 1;
    group.add(cheek);
  }
  return group;
}

/** A skirt round the hips: plain cloth, a ring of petals or a ring of leaves. */
export function buildSkirt(kit: Kit, kind: 'cloth' | 'petal' | 'leaf', colour: string): Group {
  const group = new Group();
  const pale = mixColour(colour, '#fffefb', 0.3);
  if (kind === 'cloth') {
    const cloth = new Mesh(
      kit.shape('avatar-skirt', () => new CylinderGeometry(0.36, 0.56, 0.36, 12, 1, true)),
      kit.mat(colour, { roughness: 0.85, side: DoubleSide }),
    );
    cloth.position.y = 0.47;
    cloth.castShadow = true;
    group.add(cloth);
    const hem = new Mesh(
      kit.shape('avatar-hem', () => new TorusGeometry(0.56, 0.028, 6, 12).rotateX(Math.PI / 2)),
      kit.mat(pale, { roughness: 0.85 }),
    );
    hem.position.y = 0.29;
    group.add(hem);
    return group;
  }
  const blade =
    kind === 'petal' ? kit.shape('petal', petalGeometry) : kit.shape('leaf', leafGeometry);
  const shades = [
    kit.mat(colour, { roughness: 0.7, side: DoubleSide }),
    kit.mat(pale, { roughness: 0.7, side: DoubleSide }),
  ];
  // Two rows, the upper one shorter, so the skirt looks full.
  const lower = ring(blade, shades, 9, 0.66, 0.34, 0.5, kind === 'petal' ? 0.7 : 0.62, 0.95);
  const upper = ring(blade, [shades[1]!, shades[0]!], 9, 0.7, 0.35, 0.32, 0.95, 0.95);
  upper.rotation.y = Math.PI / 9;
  group.add(lower, upper);
  return group;
}

/** A cuff of leaves round the top of a boot. */
export function buildLeafCuff(kit: Kit, colour: string, x: number): Group {
  const leaf = kit.shape('leaf', leafGeometry);
  const shades = [
    kit.mat(colour, { roughness: 0.7, side: DoubleSide }),
    kit.mat(mixColour(colour, '#fffefb', 0.3), { roughness: 0.7, side: DoubleSide }),
  ];
  const cuff = ring(leaf, shades, 7, 0.36, 0.13, 0.2, 1.0, 1);
  cuff.position.set(x, 0, 0.02);
  return cuff;
}
