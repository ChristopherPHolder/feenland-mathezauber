import { type Object3D, Vector3 } from 'three';
import type { Kit } from './toy-kit';
import { tube } from './toy-shapes';
import { group, TOY, turn } from './toy-things';

/*
 * What several games build their toy animals with: eyes, a smile, a songbird, four legs, a frog. Each
 * call makes its own geometry, so use them inside `kit.bake`.
 */

const { dark: DARK, white: WHITE } = TOY;
const [ORANGE, FROG, FROG_DARK] = ['#ff8a1f', '#3fa64c', '#27733c'];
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
export const smile = (kit: Kit, wide: number, y: number, z: number, thick = 0.014) =>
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
export function bird(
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
      kit.rod(kit.mat(ORANGE), at(x, 0.24, 0.05), at(x - 0.03, 0.05, 0.07), 0.018),
    ),
    ...[-0.08, 0.04].map((x) => kit.blob(kit.mat(ORANGE), 0.07, 0.022, 0.04, x, 0.04, 0.09)),
  );
}
/** Four legs, with something at the end of each. */
export function fourLegs(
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

/** A frog that sits and looks at you. */
export function frog(kit: Kit): Object3D {
  const green = kit.mat(FROG, { roughness: 0.45 });
  const pale = kit.mat('#c8ec9e');
  const g = group(
    kit.blob(green, 0.36, 0.28, 0.28, 0, 0.32, 0),
    kit.blob(pale, 0.24, 0.19, 0.12, 0, 0.26, 0.2),
    kit.blob(green, 0.34, 0.2, 0.26, 0, 0.55, 0.05),
    tube(
      kit.mat(FROG_DARK),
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
      kit.blob(kit.mat(FROG_DARK), 0.16, 0.04, 0.13, side * 0.44, 0.04, 0.12),
      kit.rod(green, at(side * 0.2, 0.28, 0.2), at(side * 0.22, 0.05, 0.28), 0.055, 0.045),
      kit.blob(kit.mat(FROG_DARK), 0.095, 0.035, 0.08, side * 0.22, 0.035, 0.32),
    );
  return g;
}
