import { type Mesh, type Object3D, Shape, Vector3 } from 'three';
import type { Kit } from '../../shared/three/toy-kit';
import { box, hoop, outline, slab, tube, turned } from '../../shared/three/toy-shapes';
import { type Build, group, moved, TOY, turn } from '../../shared/three/toy-things';

/** The colours that a monster can ask for: far apart in hue and in lightness. */
export const PAINT = {
  red: '#e0392f',
  redDark: '#a3241f',
  yellow: '#ffdc12',
  yellowDark: '#e0a50c',
  green: '#3fa64c',
  greenDark: '#27733c',
  blue: '#2f74dc',
  blueDark: '#1d4c9c',
  sky: '#a9dcff',
  orange: '#ff8a1f',
  leaf: '#58b04c',
  stalk: '#6f8f3a',
  steel: '#cfd6e2',
  tyre: '#3a3745',
} as const;
const { dark: DARK, white: WHITE } = TOY;
export const at = (x: number, y: number, z = 0) => new Vector3(x, y, z);

/** Two eyes with a light in them, looking to the front. */
export function eyes(kit: Kit, apart: number, y: number, z: number, size = 0.045): Object3D {
  const g = group();
  for (const side of [-1, 1])
    g.add(
      kit.blob(kit.mat(DARK, { roughness: 0.2 }), size, size * 1.2, size * 0.7, side * apart, y, z),
      kit.blob(
        kit.mat(WHITE),
        size * 0.34,
        size * 0.34,
        size * 0.3,
        side * apart + size * 0.3,
        y + size * 0.45,
        z + size * 0.62,
      ),
    );
  return g;
}
const smile = (kit: Kit, wide: number, y: number, z: number, thick = 0.014) =>
  tube(
    kit.mat(DARK),
    [
      [-wide, y + wide * 0.35, z - 0.02],
      [0, y - wide * 0.25, z],
      [wide, y + wide * 0.35, z - 0.02],
    ],
    thick,
  );
/** A songbird from the side, its beak to the left. */
function bird(
  kit: Kit,
  { body, wing, belly, beak, tail }: Record<'body' | 'wing' | 'belly' | 'beak' | 'tail', string>,
) {
  const main = kit.mat(body);
  return group(
    turn(kit.blob(main, 0.32, 0.24, 0.22, 0.02, 0.42, 0), 0, 0, 0.35),
    turn(kit.blob(kit.mat(belly), 0.2, 0.15, 0.17, -0.09, 0.34, 0.06), 0, 0, 0.35),
    kit.blob(main, 0.2, 0.19, 0.18, -0.24, 0.68, 0),
    turn(kit.blob(kit.mat(tail), 0.28, 0.06, 0.1, 0.42, 0.42, -0.02), 0, 0, -0.3),
    turn(kit.blob(kit.mat(wing), 0.25, 0.13, 0.06, 0.09, 0.45, 0.2), 0, 0, -0.35),
    turn(kit.blob(kit.mat(beak), 0.11, 0.05, 0.06, -0.46, 0.66, 0.02), 0, 0, 0.1),
    kit.blob(kit.mat(DARK, { roughness: 0.2 }), 0.032, 0.038, 0.02, -0.3, 0.73, 0.155),
    kit.blob(kit.mat(WHITE), 0.011, 0.011, 0.01, -0.292, 0.745, 0.176),
    ...[-0.04, 0.08].map((x) =>
      kit.rod(kit.mat(PAINT.orange), at(x, 0.24, 0.05), at(x - 0.03, 0.05, 0.07), 0.018),
    ),
    ...[-0.08, 0.04].map((x) => kit.blob(kit.mat(PAINT.orange), 0.07, 0.022, 0.04, x, 0.04, 0.09)),
  );
}
/** Four legs, with something at the end of each. */
function fourLegs(
  kit: Kit,
  color: string,
  foot: string,
  thick: number,
  high: number,
  long: number,
) {
  const g = group();
  for (const [x, z] of [
    [-long, 0.13],
    [-long + 0.13, -0.12],
    [long - 0.13, 0.13],
    [long, -0.12],
  ] as const)
    g.add(
      kit.can(kit.mat(color), thick, high, x, high / 2 + 0.03, z),
      kit.can(kit.mat(foot), thick * 1.08, 0.07, x, 0.035, z),
    );
  return g;
}

export const ANIMALS = {
  ladybird: (kit) => {
    const red = kit.mat(PAINT.red, { roughness: 0.35 });
    const black = kit.mat(DARK, { roughness: 0.4 });
    const g = group(
      kit.blob(red, 0.46, 0.4, 0.3, 0.05, 0.42, 0),
      kit.blob(black, 0.23, 0.22, 0.2, -0.4, 0.42, 0.04),
      turn(box(black, 0.76, 0.028, 0.05, [0.09, 0.44, 0.28], 0.01), 0, 0.12, 0.02),
    );
    for (const [x, y, z] of [
      [-0.02, 0.62, 0.23],
      [0.26, 0.58, 0.2],
      [-0.06, 0.26, 0.25],
      [0.2, 0.24, 0.23],
      [0.4, 0.42, 0.16],
    ] as const)
      g.add(kit.blob(black, 0.075, 0.075, 0.06, x, y, z));
    for (const y of [0.52, 0.34])
      g.add(
        kit.blob(kit.mat(WHITE), 0.05, 0.055, 0.03, -0.5, y, 0.18),
        kit.blob(kit.mat(DARK), 0.024, 0.028, 0.02, -0.52, y, 0.205),
      );
    for (const y of [0.62, 0.24])
      g.add(
        kit.rod(black, at(-0.5, y, 0), at(-0.68, y + (y > 0.4 ? 0.12 : -0.12), 0), 0.016),
        kit.blob(black, 0.035, 0.035, 0.035, -0.69, y + (y > 0.4 ? 0.12 : -0.12), 0),
      );
    for (const x of [-0.16, 0.08, 0.32])
      for (const side of [-1, 1])
        g.add(
          kit.rod(
            black,
            at(x, 0.42 + side * 0.3, -0.05),
            at(x + 0.02, 0.42 + side * 0.48, 0),
            0.026,
          ),
        );
    return turn(g, 0, 0, -0.5);
  },
  canary: (kit) =>
    bird(kit, {
      body: PAINT.yellow,
      wing: '#f0a812',
      belly: '#ffe27a',
      beak: PAINT.orange,
      tail: '#f0a812',
    }),
  butterfly: (kit) => {
    const g = group(
      kit.blob(kit.mat(DARK), 0.055, 0.28, 0.06, 0, 0.45, 0.03),
      kit.blob(kit.mat(DARK), 0.075, 0.075, 0.07, 0, 0.76, 0.04),
    );
    const blue = kit.mat(PAINT.blue, { roughness: 0.5 });
    const deep = kit.mat(PAINT.blueDark);
    const pale = kit.mat('#9cc8ff');
    for (const side of [-1, 1])
      g.add(
        turn(kit.blob(deep, 0.33, 0.25, 0.03, side * 0.31, 0.66, 0), 0, 0, side * 0.5),
        turn(kit.blob(blue, 0.28, 0.2, 0.034, side * 0.3, 0.66, 0.012), 0, 0, side * 0.5),
        turn(kit.blob(deep, 0.23, 0.22, 0.03, side * 0.24, 0.27, 0), 0, 0, -side * 0.4),
        turn(kit.blob(blue, 0.18, 0.17, 0.034, side * 0.23, 0.28, 0.012), 0, 0, -side * 0.4),
        kit.blob(pale, 0.08, 0.08, 0.03, side * 0.38, 0.73, 0.03),
        kit.blob(pale, 0.055, 0.055, 0.03, side * 0.26, 0.24, 0.03),
        tube(
          kit.mat(DARK),
          [
            [side * 0.02, 0.81, 0.04],
            [side * 0.08, 0.95, 0.04],
            [side * 0.17, 0.99, 0.04],
          ],
          0.014,
        ),
      );
    return g;
  },
  parrot: (kit) => {
    const green = kit.mat(PAINT.green);
    const g = group(
      kit.blob(green, 0.23, 0.36, 0.2, 0, 0.55, 0),
      kit.blob(green, 0.21, 0.2, 0.19, 0, 0.92, 0.02),
      kit.blob(kit.mat('#8fd06a'), 0.14, 0.25, 0.08, 0, 0.5, 0.15),
      turn(kit.blob(kit.mat(PAINT.greenDark), 0.09, 0.32, 0.05, 0, 0.12, -0.05), 0.15),
      turn(kit.blob(kit.mat('#f2c14e'), 0.07, 0.12, 0.09, 0, 0.88, 0.22), 0.35),
      kit.blob(kit.mat(DARK), 0.035, 0.05, 0.05, 0, 0.81, 0.24),
      box(kit.mat(TOY.wood), 0.86, 0.075, 0.09, [0, 0.21, 0.08], 0.035),
    );
    for (const side of [-1, 1])
      g.add(
        turn(
          kit.blob(kit.mat(PAINT.greenDark), 0.09, 0.29, 0.13, side * 0.22, 0.55, 0.02),
          0,
          0,
          side * 0.12,
        ),
        kit.blob(kit.mat(WHITE), 0.066, 0.07, 0.03, side * 0.105, 0.96, 0.175),
        kit.blob(kit.mat(DARK), 0.03, 0.034, 0.02, side * 0.105, 0.96, 0.205),
        kit.blob(kit.mat('#8a8494'), 0.06, 0.05, 0.05, side * 0.09, 0.25, 0.13),
      );
    for (const [x, lean] of [
      [-0.05, 0.35],
      [0, 0],
      [0.05, -0.35],
    ] as const)
      g.add(turn(kit.blob(green, 0.03, 0.09, 0.03, x, 1.13, 0), 0, 0, lean));
    return g;
  },
  frog: (kit) => {
    const green = kit.mat(PAINT.green, { roughness: 0.45 });
    const pale = kit.mat('#c8ec9e');
    const g = group(
      kit.blob(green, 0.36, 0.28, 0.28, 0, 0.32, 0),
      kit.blob(pale, 0.24, 0.19, 0.12, 0, 0.26, 0.2),
      kit.blob(green, 0.34, 0.2, 0.26, 0, 0.55, 0.05),
      tube(
        kit.mat(PAINT.greenDark),
        [
          [-0.24, 0.53, 0.2],
          [-0.1, 0.46, 0.3],
          [0.1, 0.46, 0.3],
          [0.24, 0.53, 0.2],
        ],
        0.016,
      ),
    );
    for (const side of [-1, 1])
      g.add(
        kit.blob(green, 0.12, 0.12, 0.11, side * 0.19, 0.74, 0.08),
        kit.blob(kit.mat(WHITE), 0.085, 0.085, 0.05, side * 0.19, 0.75, 0.15),
        kit.blob(kit.mat(DARK, { roughness: 0.2 }), 0.042, 0.05, 0.03, side * 0.185, 0.75, 0.19),
        turn(kit.blob(green, 0.13, 0.22, 0.2, side * 0.38, 0.2, -0.02), 0, 0, -side * 0.35),
        kit.blob(kit.mat(PAINT.greenDark), 0.16, 0.04, 0.13, side * 0.44, 0.04, 0.12),
        kit.rod(green, at(side * 0.2, 0.28, 0.2), at(side * 0.22, 0.05, 0.28), 0.055, 0.045),
        kit.blob(kit.mat(PAINT.greenDark), 0.095, 0.035, 0.08, side * 0.22, 0.035, 0.32),
      );
    return g;
  },
  crocodile: (kit) => {
    const green = kit.mat(PAINT.green, { roughness: 0.6 });
    const dark = kit.mat(PAINT.greenDark);
    const g = group(
      kit.blob(green, 0.42, 0.18, 0.2, 0.08, 0.27, 0),
      kit.blob(kit.mat('#c8ec9e'), 0.36, 0.1, 0.17, 0.05, 0.19, 0.03),
      tube(
        green,
        [
          [0.34, 0.28, 0],
          [0.6, 0.26, 0],
          [0.82, 0.38, 0],
          [0.94, 0.56, 0],
        ],
        (share) => 0.14 * (1 - share) + 0.015,
      ),
      kit.blob(green, 0.19, 0.16, 0.18, -0.34, 0.4, 0),
      turn(box(green, 0.42, 0.1, 0.22, [-0.6, 0.42, 0.02], 0.05), 0, 0, -0.22),
      turn(box(green, 0.38, 0.07, 0.2, [-0.56, 0.25, 0.02], 0.035), 0, 0, 0.12),
      turn(box(kit.mat('#d9574c'), 0.32, 0.03, 0.16, [-0.55, 0.3, 0.03], 0.012), 0, 0, 0.12),
    );
    for (let n = 0; n < 4; n++) {
      const tooth = turn(kit.blob(kit.mat(WHITE), 0.026, 0.045, 0.02), 0, 0, 0);
      g.add(moved(tooth, -0.72 + n * 0.09, 0.4 - n * 0.022, 0.13));
    }
    for (let n = 0; n < 6; n++)
      g.add(kit.blob(dark, 0.055, 0.07, 0.04, -0.16 + n * 0.13, 0.45 - Math.abs(n - 2) * 0.025, 0));
    for (const z of [-0.1, 0.12])
      g.add(
        kit.blob(green, 0.075, 0.075, 0.06, -0.34, 0.55, z),
        kit.blob(kit.mat(WHITE), 0.05, 0.05, 0.03, -0.36, 0.56, z + 0.045),
        kit.blob(kit.mat(DARK), 0.022, 0.03, 0.015, -0.37, 0.56, z + 0.073),
      );
    for (const [x, z] of [
      [-0.18, 0.14],
      [0.28, 0.14],
      [-0.06, -0.12],
      [0.38, -0.12],
    ] as const)
      g.add(
        kit.rod(dark, at(x, 0.22, z), at(x - 0.02, 0.06, z + 0.03), 0.06, 0.05),
        kit.blob(dark, 0.09, 0.035, 0.06, x - 0.05, 0.035, z + 0.05),
      );
    return turn(g, 0.05, 0.15);
  },
  whale: (kit) => {
    const blue = kit.mat(PAINT.blue, { roughness: 0.45 });
    const g = group(
      kit.blob(blue, 0.48, 0.34, 0.32, -0.06, 0.38, 0),
      kit.blob(kit.mat('#dceaff'), 0.4, 0.2, 0.27, -0.1, 0.24, 0.05),
      tube(
        blue,
        [
          [0.24, 0.42, 0],
          [0.5, 0.46, 0],
          [0.66, 0.66, 0],
        ],
        (share) => 0.2 * (1 - share) + 0.05,
      ),
      turn(kit.blob(blue, 0.2, 0.075, 0.1, 0.8, 0.8, 0), 0, 0, 0.5),
      turn(kit.blob(blue, 0.2, 0.075, 0.1, 0.53, 0.8, 0), 0, 0, -0.5),
      turn(kit.blob(kit.mat(PAINT.blueDark), 0.17, 0.065, 0.05, 0, 0.22, 0.29), 0, 0, -0.6),
      kit.blob(kit.mat(DARK, { roughness: 0.2 }), 0.035, 0.042, 0.02, -0.34, 0.45, 0.25),
      kit.blob(kit.mat(WHITE), 0.012, 0.012, 0.01, -0.335, 0.463, 0.27),
      tube(
        kit.mat(PAINT.blueDark),
        [
          [-0.5, 0.3, 0.14],
          [-0.38, 0.27, 0.25],
          [-0.26, 0.32, 0.31],
        ],
        0.014,
      ),
    );
    const drops = kit.mat('#8fd0ff', { roughness: 0.2 });
    for (const side of [-1, 1])
      g.add(
        tube(
          drops,
          [
            [-0.1, 0.7, 0],
            [-0.1 + side * 0.04, 0.86, 0],
            [-0.1 + side * 0.15, 0.9, 0],
            [-0.1 + side * 0.19, 0.8, 0],
          ],
          0.026,
        ),
      );
    return g;
  },
  octopus: (kit) => {
    const skin = kit.mat('#a04fc4', { roughness: 0.5 });
    const g = group(
      kit.blob(skin, 0.3, 0.33, 0.27, 0, 0.72, 0),
      kit.blob(skin, 0.24, 0.16, 0.22, 0, 0.44, 0.02),
      eyes(kit, 0.11, 0.62, 0.235, 0.05),
      smile(kit, 0.06, 0.48, 0.25),
    );
    for (let n = 0; n < 8; n++) {
      const a = (n / 7) * Math.PI;
      const x = -Math.cos(a);
      const z = 0.1 + Math.sin(a) * 0.14;
      const far = 0.3 + Math.abs(x) * 0.2;
      g.add(
        tube(
          kit.mat(n % 2 ? '#a04fc4' : '#8a3dae', { roughness: 0.5 }),
          [
            [x * 0.14, 0.42, z * 0.5],
            [x * 0.28, 0.24, z],
            [x * far, 0.07, z + 0.03],
            [x * (far + 0.14), 0.09, z + 0.03],
            [x * (far + 0.16), 0.2, z],
          ],
          (share) => 0.062 * (1 - share * 0.7),
        ),
      );
    }
    return g;
  },
  goldfish: (kit) => {
    const skin = kit.mat(PAINT.orange, { roughness: 0.35 });
    const fin = kit.mat('#ffb35c', { roughness: 0.4 });
    const g = group(
      kit.blob(skin, 0.36, 0.26, 0.18, -0.1, 0.4, 0),
      kit.blob(kit.mat('#ffd9a0'), 0.24, 0.13, 0.15, -0.14, 0.29, 0.03),
      turn(kit.blob(fin, 0.22, 0.1, 0.035, 0.38, 0.54, 0), 0, 0, 0.65),
      turn(kit.blob(fin, 0.22, 0.1, 0.035, 0.38, 0.27, 0), 0, 0, -0.65),
      turn(kit.blob(fin, 0.18, 0.1, 0.03, -0.04, 0.66, 0), 0, 0, -0.25),
      turn(kit.blob(fin, 0.12, 0.06, 0.03, 0, 0.34, 0.17), 0, 0, -0.5),
      kit.blob(kit.mat(WHITE), 0.065, 0.065, 0.03, -0.3, 0.46, 0.13),
      kit.blob(kit.mat(DARK), 0.034, 0.038, 0.02, -0.31, 0.46, 0.155),
      hoop(kit.mat('#d9620c'), 0.035, 0.016, [-0.45, 0.38, 0.04]),
    );
    for (const [x, y] of [
      [-0.62, 0.66],
      [-0.54, 0.8],
    ] as const)
      g.add(kit.blob(kit.mat(PAINT.sky, { roughness: 0.15 }), 0.05, 0.05, 0.05, x, y, 0));
    return g;
  },
  jellyfish: (kit) => {
    const pink = kit.mat('#f58ac0', { roughness: 0.35 });
    const dome = turned(
      pink,
      [
        [0, 1],
        [0.2, 0.96],
        [0.34, 0.82],
        [0.4, 0.62],
        [0.39, 0.52],
        [0.3, 0.54],
        [0, 0.56],
      ],
      true,
    );
    const g = group(dome, eyes(kit, 0.12, 0.7, 0.36, 0.042), smile(kit, 0.05, 0.6, 0.38));
    for (let n = 0; n < 9; n++) {
      const a = (n / 9) * Math.PI * 2;
      g.add(
        kit.blob(
          kit.mat('#ffc3e0'),
          0.075,
          0.055,
          0.06,
          Math.sin(a) * 0.36,
          0.54,
          Math.cos(a) * 0.36,
        ),
      );
    }
    for (let n = 0; n < 5; n++) {
      const x = (n - 2) * 0.14;
      g.add(
        tube(
          kit.mat(n % 2 ? '#d85a9c' : '#f58ac0'),
          [
            [x, 0.54, 0],
            [x + 0.06, 0.4, 0.05],
            [x - 0.05, 0.25, 0],
            [x + 0.05, 0.1, 0.04],
            [x, 0, 0],
          ],
          (share) => 0.036 * (1 - share * 0.55),
        ),
      );
    }
    return g;
  },
  seahorse: (kit) => {
    const skin = kit.mat(PAINT.yellow, { roughness: 0.5 });
    const dark = kit.mat(PAINT.yellowDark);
    const g = group(
      tube(
        skin,
        [
          [-0.02, 0.96, 0],
          [0.1, 0.84, 0],
          [0.06, 0.64, 0],
          [0, 0.48, 0],
          [0.08, 0.3, 0],
          [0.12, 0.14, 0],
          [0, 0.04, 0],
          [-0.12, 0.1, 0],
          [-0.08, 0.2, 0],
        ],
        (share) => 0.03 + 0.1 * Math.sin(Math.PI * Math.min(1, 0.22 + share * 0.86)),
      ),
      kit.blob(skin, 0.15, 0.13, 0.11, -0.03, 0.96, 0),
      turn(kit.can(skin, 0.045, 0.22, -0.23, 0.9, 0), 0, 0, 1.25),
      turn(kit.blob(dark, 0.13, 0.15, 0.03, 0.2, 0.56, 0), 0, 0, 0.3),
      kit.blob(kit.mat(WHITE), 0.045, 0.05, 0.03, -0.08, 0.99, 0.09),
      kit.blob(kit.mat(DARK), 0.024, 0.03, 0.02, -0.088, 0.99, 0.112),
      ...[0, 1, 2].map((n) =>
        kit.blob(dark, 0.03, 0.055, 0.03, -0.05 + n * 0.07, 1.1 - n * 0.025, 0),
      ),
      ...[0, 1, 2, 3].map((n) =>
        kit.blob(kit.mat('#ffe48a'), 0.06, 0.018, 0.03, -0.04 + n * 0.012, 0.72 - n * 0.08, 0.1),
      ),
    );
    return g;
  },
  dog: (kit) => {
    const fur = kit.mat('#c98a4b', { roughness: 0.95 });
    const dark = kit.mat('#7d4c26', { roughness: 0.95 });
    const pale = kit.mat('#f7e6c9', { roughness: 0.95 });
    return group(
      fourLegs(kit, '#c98a4b', '#f7e6c9', 0.075, 0.3, 0.24),
      kit.blob(fur, 0.36, 0.2, 0.19, 0.02, 0.4, 0),
      tube(
        fur,
        [
          [0.32, 0.46, 0],
          [0.48, 0.6, 0],
          [0.46, 0.78, 0],
        ],
        (share) => 0.055 * (1 - share * 0.5),
      ),
      kit.blob(fur, 0.23, 0.22, 0.2, -0.28, 0.7, 0.06),
      kit.blob(pale, 0.13, 0.1, 0.12, -0.31, 0.63, 0.22),
      kit.blob(kit.mat(DARK), 0.05, 0.036, 0.03, -0.31, 0.69, 0.335),
      kit.blob(kit.mat('#ff7f8a'), 0.04, 0.06, 0.02, -0.3, 0.55, 0.3),
      moved(eyes(kit, 0.09, 0.77, 0.235, 0.034), -0.3, 0),
      ...[-1, 1].map((side) =>
        turn(kit.blob(dark, 0.07, 0.17, 0.05, -0.29 + side * 0.21, 0.7, 0.05), 0, 0, side * 0.18),
      ),
      turn(moved(hoop(kit.mat('#3d8ed0'), 0.17, 0.03), -0.2, 0.52, 0.04), Math.PI / 2 + 0.3, 0.3),
    );
  },
  elephant: (kit) => {
    const skin = kit.mat('#9aa3b5', { roughness: 0.9 });
    const dark = kit.mat('#7c8598', { roughness: 0.9 });
    return group(
      fourLegs(kit, '#9aa3b5', '#7c8598', 0.11, 0.3, 0.28),
      kit.blob(skin, 0.42, 0.3, 0.26, 0.08, 0.5, 0),
      kit.blob(skin, 0.25, 0.25, 0.22, -0.34, 0.68, 0.06),
      tube(
        skin,
        [
          [-0.44, 0.66, 0.22],
          [-0.52, 0.44, 0.28],
          [-0.52, 0.24, 0.28],
          [-0.64, 0.14, 0.28],
          [-0.76, 0.22, 0.28],
        ],
        (share) => 0.085 * (1 - share * 0.45),
      ),
      turn(kit.blob(dark, 0.17, 0.23, 0.04, -0.1, 0.72, 0.16), 0, -0.3, -0.1),
      turn(kit.blob(kit.mat('#e9b7c0'), 0.12, 0.17, 0.03, -0.1, 0.71, 0.19), 0, -0.3, -0.1),
      turn(kit.blob(dark, 0.13, 0.2, 0.04, -0.52, 0.8, -0.08), 0, 0.4, 0.2),
      moved(eyes(kit, 0.1, 0.76, 0.255, 0.034), -0.38, 0),
      turn(kit.blob(kit.mat(WHITE), 0.03, 0.1, 0.03, -0.38, 0.5, 0.28), 0.3, 0, -0.2),
      tube(
        dark,
        [
          [0.48, 0.55, 0],
          [0.58, 0.44, 0],
          [0.56, 0.32, 0],
        ],
        0.024,
      ),
    );
  },
  cow: (kit) => {
    const white = kit.mat('#fbf7f0', { roughness: 0.9 });
    const black = kit.mat('#443d4a', { roughness: 0.9 });
    const pink = kit.mat('#f3aeb0');
    return group(
      fourLegs(kit, '#fbf7f0', '#443d4a', 0.075, 0.32, 0.27),
      box(white, 0.78, 0.38, 0.36, [0.04, 0.48, 0], 0.16),
      kit.blob(black, 0.16, 0.13, 0.05, 0.14, 0.54, 0.16),
      kit.blob(black, 0.09, 0.1, 0.05, -0.12, 0.42, 0.165),
      kit.blob(pink, 0.1, 0.06, 0.09, 0.2, 0.27, 0.08),
      kit.blob(white, 0.18, 0.2, 0.17, -0.42, 0.72, 0.1),
      kit.blob(black, 0.08, 0.11, 0.05, -0.33, 0.78, 0.23),
      kit.blob(pink, 0.15, 0.1, 0.1, -0.43, 0.6, 0.22),
      ...[-1, 1].flatMap((side) => [
        kit.blob(kit.mat('#a85a60'), 0.022, 0.026, 0.02, -0.43 + side * 0.055, 0.61, 0.31),
        turn(kit.blob(white, 0.1, 0.05, 0.03, -0.42 + side * 0.23, 0.79, 0.08), 0, 0, side * 0.2),
        turn(
          kit.blob(kit.mat('#e8cf9a'), 0.032, 0.09, 0.03, -0.42 + side * 0.11, 0.94, 0.08),
          0,
          0,
          -side * 0.35,
        ),
      ]),
      moved(eyes(kit, 0.08, 0.77, 0.265, 0.03), -0.42, 0),
      tube(
        white,
        [
          [0.42, 0.62, 0],
          [0.54, 0.54, 0],
          [0.55, 0.34, 0],
        ],
        0.022,
      ),
      kit.blob(black, 0.045, 0.08, 0.045, 0.55, 0.28, 0),
    );
  },
} as const satisfies Readonly<Record<string, Build>>;

/** Fruit, and everything else that a kitchen has. */
const facing = (mesh: Mesh) => turn(mesh, Math.PI / 2);
const leaf = (kit: Kit, x: number, y: number, lean: number, size = 0.15) =>
  turn(kit.blob(kit.mat(PAINT.leaf), size, size * 0.42, 0.03, x, y, 0.02), 0, 0.2, lean);

export const FOOD = {
  strawberry: (kit) => {
    const g = group(
      turned(
        kit.mat(PAINT.red, { roughness: 0.35 }),
        [
          [0, 0],
          [0.12, 0.08],
          [0.3, 0.36],
          [0.37, 0.6],
          [0.28, 0.77],
          [0.1, 0.8],
          [0, 0.79],
        ],
        true,
      ),
      kit.rod(kit.mat(PAINT.stalk), at(0, 0.78), at(0.04, 0.95), 0.028),
    );
    for (const [y, count, r] of [
      [0.66, 9, 0.35],
      [0.5, 8, 0.345],
      [0.34, 6, 0.285],
      [0.19, 5, 0.19],
    ] as const)
      for (let n = 0; n < count; n++) {
        const a = ((n + y * 5) / count) * Math.PI * 2;
        g.add(kit.blob(kit.mat('#ffe08a'), 0.02, 0.03, 0.02, Math.sin(a) * r, y, Math.cos(a) * r));
      }
    for (let n = 0; n < 7; n++) {
      const a = (n / 7) * Math.PI * 2;
      const one = turn(kit.blob(kit.mat(PAINT.green), 0.055, 0.02, 0.17), 0.35, 0, 0);
      g.add(turn(moved(group(moved(one, 0, 0.8, 0.13)), 0, 0), 0, a));
    }
    return turn(g, 0.15);
  },
  cherries: (kit) => {
    const red = kit.mat(PAINT.red, { roughness: 0.25 });
    const g = group(leaf(kit, 0.2, 0.93, 0.35, 0.18));
    for (const [x, y, z] of [
      [-0.24, 0.22, 0],
      [0.22, 0.17, 0.05],
    ] as const)
      g.add(
        kit.blob(red, 0.2, 0.19, 0.19, x, y, z),
        kit.blob(kit.mat('#ffb0a6'), 0.04, 0.06, 0.02, x - 0.08, y + 0.07, z + 0.165),
        tube(
          kit.mat(PAINT.stalk),
          [
            [x, y + 0.17, z],
            [x * 0.62, 0.62, z],
            [0.02, 0.92, 0],
          ],
          0.02,
        ),
      );
    return g;
  },
  tomato: (kit) => {
    const g = group(
      kit.blob(kit.mat(PAINT.red, { roughness: 0.25 }), 0.44, 0.37, 0.42, 0, 0.37, 0),
      turn(kit.blob(kit.mat('#ffb0a6'), 0.05, 0.1, 0.02, -0.24, 0.5, 0.34), 0, -0.6, -0.4),
      kit.can(kit.mat(PAINT.greenDark), 0.03, 0.12, 0, 0.77, 0),
    );
    for (let n = 0; n < 6; n++) {
      const a = (n / 6) * Math.PI * 2;
      const one = turn(kit.blob(kit.mat(PAINT.green), 0.045, 0.02, 0.15), 0.3);
      g.add(turn(group(moved(one, 0, 0.72, 0.13)), 0, a));
    }
    return turn(g, 0.2);
  },
  lemon: (kit) => {
    const skin = kit.mat(PAINT.yellow, { roughness: 0.5 });
    const whole = group(
      kit.blob(skin, 0.42, 0.29, 0.29, 0, 0, 0),
      kit.blob(skin, 0.09, 0.08, 0.08, -0.42, 0, 0),
      kit.blob(skin, 0.07, 0.06, 0.06, 0.42, 0, 0),
      kit.blob(kit.mat('#fff3b0'), 0.09, 0.035, 0.02, -0.16, 0.16, 0.225),
    );
    return group(moved(turn(whole, 0, 0.1, 0.32), 0, 0.4), leaf(kit, 0.36, 0.66, 0.7, 0.17));
  },
  cheese: (kit) => {
    const wedge = outline([
      [-0.5, 0],
      [0.5, 0],
      [0.5, 0.36],
      [-0.5, 0.36],
    ]);
    const g = group(slab(kit.mat(PAINT.yellow), wedge, 0.4, 0.03));
    const roof = outline([
      [-0.5, 0.33],
      [0.5, 0.33],
      [0.5, 0.62],
    ]);
    g.add(slab(kit.mat('#ffdc5e'), roof, 0.4, 0.03));
    for (const [x, y, r] of [
      [-0.2, 0.2, 0.075],
      [0.12, 0.13, 0.055],
      [0.3, 0.33, 0.085],
      [0.02, 0.36, 0.04],
      [-0.38, 0.12, 0.035],
    ] as const)
      g.add(kit.blob(kit.mat(PAINT.yellowDark), r, r, 0.012, x, y, 0.2));
    return turn(g, 0.12, 0.3);
  },
  pear: (kit) =>
    group(
      turned(
        kit.mat('#7fbf3f', { roughness: 0.45 }),
        [
          [0, 0.02],
          [0.18, 0.02],
          [0.36, 0.2],
          [0.35, 0.42],
          [0.2, 0.64],
          [0.15, 0.82],
          [0.06, 0.92],
          [0, 0.92],
        ],
        true,
      ),
      tube(
        kit.mat('#7a4a2b'),
        [
          [0, 0.9, 0],
          [0.02, 1, 0],
          [0.07, 1.08, 0],
        ],
        0.026,
      ),
      leaf(kit, 0.2, 1.02, 0.3),
      turn(kit.blob(kit.mat('#d6f0a0'), 0.045, 0.12, 0.02, -0.2, 0.34, 0.285), 0, -0.6, 0.1),
    ),
  cucumber: (kit) => {
    const skin = kit.mat('#2f8a3e', { roughness: 0.5 });
    const whole = group(
      tube(
        skin,
        [
          [-0.5, 0.06, 0],
          [-0.2, -0.02, 0],
          [0.2, -0.02, 0],
          [0.5, 0.06, 0],
        ],
        (share) => 0.05 + 0.1 * Math.sin(Math.PI * share) ** 0.35,
      ),
      ...[-0.06, 0.02, 0.09].map((y) =>
        kit.rod(kit.mat('#7fc46a'), at(-0.36, y, 0.13), at(0.36, y, 0.13), 0.008),
      ),
    );
    const slice = (x: number, y: number) =>
      group(
        facing(kit.can(skin, 0.17, 0.07, x, y, 0.2)),
        facing(kit.can(kit.mat('#dff2b4'), 0.145, 0.08, x, y, 0.203)),
        ...[0, 1, 2, 3, 4].map((n) => {
          const a = (n / 5) * Math.PI * 2;
          return kit.blob(
            kit.mat('#f7fbe0'),
            0.016,
            0.026,
            0.01,
            x + Math.sin(a) * 0.075,
            y + Math.cos(a) * 0.075,
            0.246,
          );
        }),
      );
    return group(moved(turn(whole, 0, 0, 0.42), 0, 0.45), slice(0.27, 0.19), slice(0.02, 0.17));
  },
  blueberries: (kit) => {
    const g = group(leaf(kit, -0.28, 0.6, 2.7, 0.2), leaf(kit, 0.3, 0.6, 0.4, 0.2));
    for (const [x, y, z] of [
      [-0.24, 0.2, 0],
      [0.22, 0.2, 0.02],
      [0, 0.48, -0.04],
      [0, 0.17, 0.2],
    ] as const) {
      g.add(kit.blob(kit.mat(PAINT.blue, { roughness: 0.55 }), 0.21, 0.2, 0.2, x, y, z));
      for (let n = 0; n < 5; n++) {
        const a = (n / 5) * Math.PI * 2;
        g.add(
          kit.blob(
            kit.mat(PAINT.blueDark),
            0.028,
            0.028,
            0.02,
            x + Math.sin(a) * 0.05,
            y + 0.07 + Math.cos(a) * 0.05,
            z + 0.18,
          ),
        );
      }
    }
    return g;
  },
  orange: (kit) => {
    const half = group(
      facing(kit.can(kit.mat('#ff9a2b'), 0.27, 0.12, 0, 0, 0)),
      facing(kit.can(kit.mat('#fff0cf'), 0.245, 0.125, 0, 0, 0.002)),
    );
    for (let n = 0; n < 8; n++) {
      const a = (n / 8) * Math.PI * 2;
      half.add(
        turn(
          kit.blob(
            kit.mat('#ffab3d', { roughness: 0.3 }),
            0.07,
            0.1,
            0.02,
            Math.sin(a) * 0.125,
            Math.cos(a) * 0.125,
            0.062,
          ),
          0,
          0,
          -a,
        ),
      );
    }
    return group(
      kit.blob(kit.mat('#ff9a2b', { roughness: 0.55 }), 0.36, 0.35, 0.35, -0.1, 0.38, -0.1),
      kit.blob(kit.mat(PAINT.greenDark), 0.04, 0.03, 0.04, -0.1, 0.73, -0.08),
      leaf(kit, 0.02, 0.79, 0.4),
      moved(half, 0.27, 0.27, 0.26),
    );
  },
  icecream: (kit) => {
    const cone = turned(kit.mat('#e8ab5c'), [
      [0, 0],
      [0.03, 0],
      [0.23, 0.56],
      [0.24, 0.62],
      [0, 0.62],
    ]);
    const g = group(
      cone,
      kit.blob(kit.mat('#ff9fc0', { roughness: 0.6 }), 0.27, 0.23, 0.25, 0, 0.72, 0),
      kit.blob(kit.mat('#fff4d9', { roughness: 0.6 }), 0.23, 0.21, 0.21, 0, 0.98, 0),
      kit.blob(kit.mat('#c98a4b'), 0.03, 0.03, 0.03, 0.12, 1.08, 0.13),
    );
    for (const [x, y, z] of [
      [-0.1, 1.07, 0.15],
      [0.03, 1.13, 0.11],
      [0.16, 0.98, 0.14],
      [-0.04, 0.96, 0.21],
    ] as const)
      g.add(turn(kit.blob(kit.mat('#8a5fc7'), 0.034, 0.013, 0.013, x, y, z), 0, 0, x * 9));
    for (const lean of [-0.5, 0.5])
      for (const y of [0.18, 0.32, 0.46])
        g.add(
          turn(
            box(kit.mat('#c9853a'), 0.62 * y + 0.04, 0.02, 0.02, [0, y, 0.4 * y], 0.008),
            0,
            0,
            lean,
          ),
        );
    return g;
  },
} as const satisfies Readonly<Record<string, Build>>;

/** The shape of a leaf from an oak. */
export function leafShape(): Shape {
  const shape = new Shape();
  shape.moveTo(0, -0.5);
  shape.quadraticCurveTo(0.42, -0.3, 0.38, 0.02);
  shape.quadraticCurveTo(0.33, 0.34, 0, 0.56);
  shape.quadraticCurveTo(-0.33, 0.34, -0.38, 0.02);
  shape.quadraticCurveTo(-0.42, -0.3, 0, -0.5);
  return shape;
}
