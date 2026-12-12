import type { AvatarSpec } from '@feenland/ui';
import { mixColour } from '@feenland/ui';
import { type BufferGeometry, DoubleSide, Group, Mesh, TorusGeometry, Vector3 } from 'three';
import type { Kit } from '../../toy-kit';
import {
  belt,
  bracer,
  cape,
  kneePad,
  lantern,
  leafBoot,
  leafGeometry,
  LEATHER,
  pauldron,
  petalGeometry,
  ring,
  sash,
  satchel,
  SHIRT_COLOUR,
  tallBoot,
  wand,
} from './gear';
import { awayFrom, capsule, lathe, type Profile, puffyStar, strand } from './shapes';

/*
 * The person's body in its clothes. Heights are in hero units: feet on y = 0, about 1.45 to the
 * top of the head, facing +z. Limbs hang from pivots so a world can pose them.
 */

export const SHOULDER = { x: 0.155, y: 0.882 } as const;
export const HIP = { x: 0.07, y: 0.6 } as const;
export const UPPER_ARM = 0.175;
export const FOREARM = 0.15;
export const THIGH = 0.26;
export const SHIN = 0.245;
/** The torso is this much shallower front to back than it is wide. */
const DEPTH = 0.74;

/** The limbs a world poses: shoulders and elbows, hips and knees, −x then +x. */
export interface Limbs {
  readonly arms: readonly Group[];
  readonly elbows: readonly Group[];
  readonly legs: readonly Group[];
  readonly knees: readonly Group[];
  /** The cape's pivot at the shoulders, to let it swing; null without a cape. */
  readonly cape: Group | null;
  /** True when the +x hand holds a wand, which looks best held up with the elbow bent. */
  readonly wandHand: boolean;
}

/** The torso of a top, from the neck to its hem: chest, waist and hips of a child. */
function torso(hem: number, hemRadius: number, collar = 0.056): Profile {
  return [
    [0.001, 0.94],
    [collar, 0.935],
    [0.11, 0.918],
    [0.145, 0.888],
    [0.152, 0.84],
    [0.146, 0.78],
    [0.136, 0.72],
    [0.138, 0.66],
    [hemRadius, hem],
    [hemRadius - 0.004, hem - 0.008],
    [0.001, hem - 0.008],
  ];
}

/** A wavy, scalloped or pointed hem: `count` bumps round, `depth` deep. */
const hemShape =
  (below: number, count: number, depth: number, pointed = false) =>
  (angle: number, y: number) => {
    if (y > below) return {};
    const wave = pointed
      ? 1 - Math.abs((((angle * count) / (Math.PI * 2)) % 1) - 0.5) * 2
      : (Math.cos(angle * count) + 1) / 2;
    const share = Math.min(1, (below - y) / 0.06);
    return { radius: 1 + wave * 0.05 * share, y: y - wave * depth * share };
  };

/** Pleats or folds: the radius ripples round the shape. */
const pleats = (count: number, amount: number) => (angle: number, y: number) => ({
  radius: 1 + Math.cos(angle * count) * amount * Math.min(1, Math.max(0, (0.7 - y) / 0.25)),
});

type Sleeve = 'none' | 'puff' | 'short' | 'long';

const SLEEVES: Readonly<Record<AvatarSpec['top'], Sleeve>> = {
  dress: 'puff',
  leaves: 'short',
  vest: 'long',
  tunic: 'short',
  tee: 'short',
  hoodie: 'long',
  jacket: 'long',
};

/**
 * Builds the body and clothes onto `body` and returns the limb pivots. The head and wings are
 * added by the caller.
 */
export function buildOutfit(kit: Kit, spec: AvatarSpec, body: Group): Limbs {
  const skin = kit.mat(spec.skin, { roughness: 0.62 });
  const cloth = (colour: string, roughness = 0.82) => kit.mat(colour, { roughness });
  const top = cloth(spec.topColour);
  const trim = cloth(mixColour(spec.topColour, '#fffefb', 0.45));
  const deep = cloth(mixColour(spec.topColour, '#1b1030', 0.25));
  const bottom = cloth(spec.bottomColour);
  const dress = spec.top === 'dress';
  const shirt = cloth(SHIRT_COLOUR);
  const sleeveCloth = spec.top === 'vest' || spec.top === 'leaves' ? shirt : top;
  const leaf = kit.shape('leaf', leafGeometry);
  const add = (key: string, geometry: () => BufferGeometry, material = top) => {
    const mesh = new Mesh(kit.shape(key, geometry), material);
    body.add(mesh);
    return mesh;
  };

  // The neck.
  const neck = new Mesh(
    kit.shape('neck', () => capsule(0.09, 0.05, 0.055)),
    skin,
  );
  neck.position.set(0, 1.02, -0.005);
  body.add(neck);

  // The hips and the top of the legs, in the bottoms' colour (under a dress, the leggings').
  add(
    'pelvis',
    () =>
      lathe(
        [
          [0.001, 0.69],
          [0.124, 0.69],
          [0.134, 0.64],
          [0.13, 0.58],
          [0.08, 0.53],
          [0.001, 0.52],
        ],
        0.72,
      ),
    bottom,
  );

  // The top.
  switch (spec.top) {
    case 'dress': {
      add('dress-bodice', () => lathe(torso(0.7, 0.136), DEPTH));
      // A skirt of petals over a short underskirt, with green leaves peeking out between.
      add(
        'dress-under',
        () =>
          lathe(
            [
              [0.134, 0.72],
              [0.15, 0.66],
              [0.2, 0.56],
              [0.228, 0.5],
              [0.001, 0.5],
            ],
            0.86,
            40,
          ),
        trim,
      );
      const green = [
        kit.mat('#5fb760', { roughness: 0.7, side: DoubleSide }),
        kit.mat('#7fcf6a', { roughness: 0.7, side: DoubleSide }),
      ];
      body.add(ring(leaf, green, 9, 0.66, 0.15, 0.2, 0.5, 0.86, 0.5));
      const petals = kit.shape('petal', petalGeometry);
      const petalShades = [
        kit.mat(spec.topColour, { roughness: 0.7, side: DoubleSide }),
        kit.mat(mixColour(spec.topColour, '#fffefb', 0.25), { roughness: 0.7, side: DoubleSide }),
      ];
      body.add(ring(petals, petalShades, 8, 0.7, 0.14, 0.24, 0.42, 0.86, 0, 1.3));
      body.add(belt(kit, 0.705, 0.137, DEPTH, '#f2c14e', '#5fb760'));
      // A flower at the neckline.
      for (let petal = 0; petal < 5; petal++) {
        const a = (petal / 5) * Math.PI * 2;
        body.add(
          kit.blob(
            trim,
            0.017,
            0.017,
            0.008,
            Math.sin(a) * 0.017,
            0.89 + Math.cos(a) * 0.017,
            0.098,
          ),
        );
      }
      body.add(
        kit.blob(kit.mat('#ffd76a', { roughness: 0.5 }), 0.011, 0.011, 0.008, 0, 0.89, 0.104),
      );
      break;
    }
    case 'leaves': {
      // A leaf tunic: layers of leaves round the hem and the neck, a belt with a brass buckle.
      add('leaves', () => lathe(torso(0.6, 0.145), DEPTH));
      const shades = [
        kit.mat(spec.topColour, { roughness: 0.7, side: DoubleSide }),
        kit.mat(mixColour(spec.topColour, '#fffefb', 0.22), { roughness: 0.7, side: DoubleSide }),
      ];
      body.add(ring(leaf, shades, 11, 0.62, 0.15, 0.15, 0.32, 0.86));
      body.add(ring(leaf, shades.slice().reverse(), 11, 0.66, 0.148, 0.12, 0.42, 0.86, 0.5));
      body.add(ring(leaf, shades, 8, 0.93, 0.085, 0.09, 1.05, 0.9));
      if (!spec.gear) body.add(belt(kit, 0.665, 0.142, DEPTH * 1.05, '#e2b553'));
      break;
    }
    case 'vest': {
      // A shirt with a coloured vest over it, trimmed, and a tabard flap below the belt.
      add('shirt', () => lathe(torso(0.6, 0.146), DEPTH));
      add(
        'vest',
        () =>
          lathe(
            torso(0.6, 0.152, 0.074).map(([r, y]) => [r > 0.01 ? r + 0.007 : r, y] as const),
            DEPTH * 1.02,
            40,
            (angle, y) => {
              // Open at the neck in a V.
              const front = Math.cos(angle);
              if (front > 0.86 && y > 0.8) return { y: y - (front - 0.86) * 1.2 * (y - 0.8) * 4 };
              return {};
            },
          ),
        top,
      );
      add(
        'vest-trim',
        () =>
          new TorusGeometry(0.152, 0.01, 6, 40)
            .rotateX(Math.PI / 2)
            .scale(1, 1, DEPTH * 1.02)
            .translate(0, 0.6, 0),
        cloth('#e2b553', 0.4),
      );
      for (const z of [1, -1]) {
        const flap = kit.blob(top, 0.075, 0.075, 0.012, 0, 0.53, z * 0.112);
        flap.rotation.x = z * 0.12;
        body.add(flap);
      }
      if (!spec.gear) body.add(belt(kit, 0.64, 0.145, DEPTH * 1.05));
      break;
    }
    case 'tunic': {
      // A long tunic to mid-thigh with a pointed leafy hem, and a belt.
      add('tunic', () =>
        lathe(
          [
            ...torso(0.6, 0.145).slice(0, 8),
            [0.156, 0.58],
            [0.175, 0.5],
            [0.172, 0.49],
            [0.001, 0.49],
          ],
          DEPTH * 1.05,
          48,
          hemShape(0.53, 7, 0.045, true),
        ),
      );
      add(
        'belt',
        () =>
          new TorusGeometry(0.14, 0.016, 8, 32)
            .rotateX(Math.PI / 2)
            .scale(1, 1, DEPTH * 1.04)
            .translate(0, 0.665, 0),
        cloth('#7a4a2b', 0.6),
      );
      body.add(
        kit.blob(
          kit.mat('#f2c14e', { metalness: 0.5, roughness: 0.35 }),
          0.026,
          0.02,
          0.01,
          0,
          0.665,
          0.108,
        ),
      );
      break;
    }
    case 'tee': {
      add('tee', () => lathe(torso(0.585, 0.146), DEPTH));
      add(
        'tee-collar',
        () =>
          new TorusGeometry(0.056, 0.008, 6, 24)
            .rotateX(Math.PI / 2)
            .scale(1, 1, DEPTH)
            .translate(0, 0.932, 0),
        trim,
      );
      // A star on the chest.
      const star = new Mesh(kit.shape('puffy-star', puffyStar), trim);
      star.position.set(0, 0.815, 0.108);
      star.scale.set(0.034, 0.034, 0.02);
      body.add(star);
      break;
    }
    case 'hoodie': {
      add('hoodie', () => lathe(torso(0.57, 0.152, 0.062), DEPTH * 1.04, 40, pleats(20, 0.006)));
      add(
        'hoodie-band',
        () =>
          new TorusGeometry(0.149, 0.012, 8, 32)
            .rotateX(Math.PI / 2)
            .scale(1, 1, DEPTH * 1.04)
            .translate(0, 0.575, 0),
        deep,
      );
      // The hood, bunched up behind the neck.
      add('hood', () => {
        const hood = new TorusGeometry(0.085, 0.04, 12, 24, Math.PI * 1.35);
        hood.rotateX(Math.PI / 2);
        hood.rotateY(Math.PI / 2 + Math.PI * 0.18);
        hood.scale(1.05, 1, 0.95);
        hood.translate(0, 0.95, -0.02);
        return hood;
      });
      // A front pocket and two drawstrings.
      body.add(kit.blob(deep, 0.085, 0.042, 0.02, 0, 0.66, 0.097));
      for (const side of [-1, 1])
        add(`string|${side}`, () => capsule(0.08, 0.005).translate(side * 0.03, 0.92, 0.104), trim);
      break;
    }
    case 'jacket': {
      add('jacket', () => lathe(torso(0.57, 0.154, 0.064), DEPTH * 1.05));
      // A stand-up collar, a zip, and leather shoulder patches.
      add(
        'jacket-collar',
        () =>
          lathe(
            [
              [0.066, 0.975],
              [0.07, 0.97],
              [0.074, 0.93],
              [0.07, 0.925],
            ],
            DEPTH * 1.05,
          ),
        deep,
      );
      add(
        'zip',
        () => capsule(0.33, 0.0045).translate(0, 0.91, 0.113),
        kit.mat('#d9d4cc', { metalness: 0.7, roughness: 0.3 }),
      );
      for (const side of [-1, 1])
        body.add(kit.blob(deep, 0.065, 0.03, 0.055, side * 0.12, 0.895, -0.005));
      add(
        'jacket-hem',
        () =>
          new TorusGeometry(0.151, 0.013, 8, 32)
            .rotateX(Math.PI / 2)
            .scale(1, 1, DEPTH * 1.05)
            .translate(0, 0.575, 0),
        deep,
      );
      break;
    }
  }

  // Bottoms that show: a skirt or shorts over the hips (a dress already covers them).
  if (!dress && spec.bottom === 'skirt')
    add(
      'skirt',
      () =>
        lathe(
          [
            [0.138, 0.64],
            [0.165, 0.56],
            [0.205, 0.46],
            [0.203, 0.452],
            [0.001, 0.452],
          ],
          0.86,
          48,
          pleats(14, 0.03),
        ),
      bottom,
    );

  const legs: Group[] = [];
  const knees: Group[] = [];
  for (const side of [-1, 1]) {
    const hip = new Group();
    hip.position.set(side * HIP.x, HIP.y, 0);
    body.add(hip);
    legs.push(hip);
    const knee = new Group();
    knee.position.y = -THIGH;
    hip.add(knee);
    knees.push(knee);
    const covered = spec.bottom === 'trousers' || spec.bottom === 'leggings';
    const loose = spec.bottom === 'trousers';
    // Thighs: trousers, leggings or shorts cover them; a skirt or a dress shows the legs.
    const thighCloth = covered || (!dress && spec.bottom === 'shorts');
    hip.add(
      new Mesh(
        kit.shape(`thigh|${loose ? 'loose' : 'fit'}`, () =>
          capsule(THIGH, loose ? 0.07 : 0.064, loose ? 0.056 : 0.048),
        ),
        thighCloth ? bottom : skin,
      ),
    );
    if (!dress && spec.bottom === 'shorts') {
      hip.add(
        new Mesh(
          kit.shape('shorts-leg', () => capsule(0.12, 0.07, 0.066).translate(0, -0.01, 0)),
          bottom,
        ),
      );
    }
    knee.add(
      new Mesh(
        kit.shape(`shin|${loose ? 'loose' : 'fit'}`, () =>
          capsule(SHIN, loose ? 0.056 : 0.048, loose ? 0.05 : 0.036),
        ),
        covered ? bottom : skin,
      ),
    );
    knee.add(buildShoe(kit, spec, side));
    if (spec.gear) knee.add(kneePad(kit));
  }

  // Arms: a sleeve to the elbow or the wrist, skin below.
  const sleeve = SLEEVES[spec.top];
  const arms: Group[] = [];
  const elbows: Group[] = [];
  for (const side of [-1, 1]) {
    const shoulder = new Group();
    shoulder.position.set(side * SHOULDER.x, SHOULDER.y, -0.005);
    body.add(shoulder);
    arms.push(shoulder);
    const elbow = new Group();
    elbow.position.y = -UPPER_ARM;
    shoulder.add(elbow);
    elbows.push(elbow);
    shoulder.add(
      new Mesh(
        kit.shape('upper-arm', () => capsule(UPPER_ARM, 0.044, 0.036)),
        sleeve === 'long' ? sleeveCloth : skin,
      ),
    );
    if (sleeve === 'short')
      shoulder.add(
        new Mesh(
          kit.shape('short-sleeve', () => capsule(0.08, 0.052, 0.046)),
          sleeveCloth,
        ),
      );
    if (spec.gear) shoulder.add(pauldron(kit, side, '#e2b553'));
    if (sleeve === 'puff')
      shoulder.add(kit.blob(top, 0.066, 0.058, 0.064, side * 0.008, -0.022, 0));
    elbow.add(
      new Mesh(
        kit.shape('forearm', () => capsule(FOREARM, 0.036, 0.03)),
        sleeve === 'long' ? sleeveCloth : skin,
      ),
    );
    if (sleeve === 'long' && !spec.gear)
      elbow.add(
        new Mesh(
          kit.shape('cuff', () =>
            new TorusGeometry(0.029, 0.009, 6, 16).rotateX(Math.PI / 2).translate(0, -FOREARM, 0),
          ),
          deep,
        ),
      );
    // A hand: a soft palm and a thumb; a rider wears fingerless leather gloves and bracers.
    const glove = spec.gear ? kit.mat(LEATHER, { roughness: 0.55 }) : skin;
    if (spec.gear) elbow.add(bracer(kit, FOREARM));
    const hand = new Group();
    hand.position.y = -FOREARM - 0.035;
    hand.add(kit.blob(glove, 0.034, 0.042, 0.024, 0, -0.005, 0));
    if (spec.gear) hand.add(kit.blob(skin, 0.03, 0.016, 0.02, 0, -0.042, 0.002));
    const thumb = kit.blob(glove, 0.011, 0.022, 0.011, 0, 0.004, 0.022);
    thumb.rotation.x = 0.5;
    hand.add(thumb);
    elbow.add(hand);
    // What the +x hand holds: a wand points up out of the fist, a lantern hangs down.
    if (side > 0 && spec.held === 'wand') {
      const stick = wand(kit);
      stick.position.set(0, -0.01, 0.01);
      hand.add(stick);
    }
    if (side > 0 && spec.held === 'lantern') {
      const light = lantern(kit);
      light.position.set(0, -0.01, 0.01);
      hand.add(light);
    }
  }

  // The rider's kit: belt, a strap across the chest and a satchel on the hip.
  if (spec.gear) {
    body.add(belt(kit, 0.655, 0.146, DEPTH * 1.06));
    body.add(sash(kit, kit.mat(LEATHER, { roughness: 0.55 })));
    body.add(satchel(kit, '#e2b553'));
  }
  const capePivot = spec.cape === 'none' ? null : cape(kit, spec.cape, spec.capeColour);
  if (capePivot) body.add(capePivot);
  return { arms, elbows, legs, knees, cape: capePivot, wandHand: spec.held === 'wand' };
}

/** A shoe on the end of a shin (knee space): slippers, sneakers or boots. */
function buildShoe(kit: Kit, spec: AvatarSpec, side: number): Group {
  const shoe = new Group();
  shoe.position.y = -SHIN - 0.035;
  const colour = kit.mat(spec.shoesColour, { roughness: 0.55 });
  const sole = kit.mat(
    spec.shoes === 'sneakers' ? '#f8f7f4' : mixColour(spec.shoesColour, '#2a1a10', 0.45),
    {
      roughness: 0.7,
    },
  );
  switch (spec.shoes) {
    case 'slippers': {
      // Pointed fairy slippers with a curl and a pompom at the toe.
      shoe.add(kit.blob(colour, 0.04, 0.032, 0.075, 0, 0.0, 0.03));
      shoe.add(
        new Mesh(
          kit.shape('slipper-toe', () =>
            strand(
              [
                new Vector3(0, 0.005, 0.08),
                new Vector3(0, 0.012, 0.115),
                new Vector3(0, 0.04, 0.13),
              ],
              (along) => 0.022 * (1 - along * 0.85),
              (along) => 0.016 * (1 - along * 0.8),
              () => new Vector3(0, 1, 0),
              10,
              8,
            ),
          ),
          colour,
        ),
      );
      shoe.add(
        kit.blob(kit.mat('#fff6d8', { roughness: 0.9 }), 0.013, 0.013, 0.013, 0, 0.045, 0.13),
      );
      break;
    }
    case 'sneakers': {
      shoe.add(kit.blob(colour, 0.044, 0.036, 0.074, 0, 0.008, 0.028));
      shoe.add(kit.blob(sole, 0.047, 0.016, 0.08, 0, -0.022, 0.028));
      // Laces.
      for (let lace = 0; lace < 3; lace++)
        shoe.add(
          kit.blob(
            kit.mat('#fffefb'),
            0.022,
            0.004,
            0.006,
            0,
            0.036 - lace * 0.004,
            0.045 + lace * 0.016,
          ),
        );
      break;
    }
    case 'boots':
      shoe.add(tallBoot(kit, spec.shoesColour));
      break;
    case 'leafBoots':
      shoe.add(leafBoot(kit, spec.shoesColour, side));
      break;
  }
  shoe.rotation.y = side * 0.08;
  return shoe;
}

export { awayFrom };
