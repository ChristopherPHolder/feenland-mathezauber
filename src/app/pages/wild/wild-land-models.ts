import { Shape } from 'three';
import { bird, at, eyes, fourLegs, frog } from '../../shared/three/toy-animals';
import type { Kit } from '../../shared/three/toy-kit';
import { box, slab, tube } from '../../shared/three/toy-shapes';
import { type Build, group, moved, TOY, turn } from '../../shared/three/toy-things';

const { dark: DARK, white: WHITE } = TOY;

/** Leaves of grass in a tuft. */
export const grass: Build = (kit) => {
  const g = group();
  const greens = ['#4fae3f', '#6cc24a', '#3d9436'];
  for (let n = 0; n < 9; n++) {
    const x = (n - 4) * 0.085;
    const lean = (n - 4) * 0.11 + (n % 2 ? 0.05 : -0.05);
    const high = 0.95 - Math.abs(n - 4) * 0.09 - (n % 2) * 0.16;
    const z = ((n % 3) - 1) * 0.09;
    g.add(
      tube(
        kit.mat(greens[n % 3]!),
        [
          [x * 0.6, 0, z],
          [x + lean * 0.3, high * 0.55, z],
          [x + lean, high, z + 0.03],
        ],
        (share) => 0.052 * (1 - share * 0.85),
      ),
    );
  }
  return g;
};

export const clover: Build = (kit) => {
  const g = group();
  // Three leaves like hearts, each with a pale mark.
  const heart = new Shape();
  heart.moveTo(0, 0);
  heart.bezierCurveTo(0.5, 0.25, 0.62, 0.95, 0.28, 1);
  heart.quadraticCurveTo(0.08, 1.02, 0, 0.84);
  heart.quadraticCurveTo(-0.08, 1.02, -0.28, 1);
  heart.bezierCurveTo(-0.62, 0.95, -0.5, 0.25, 0, 0);
  const leaf = (x: number, y: number, z: number, size: number, color: string) => {
    const one = group();
    for (let n = 0; n < 3; n++) {
      const part = group(
        slab(kit.mat(color), heart, 0.16, 0.05),
        tube(
          kit.mat('#c4eca0'),
          [
            [-0.27, 0.48, 0.1],
            [0, 0.62, 0.12],
            [0.27, 0.48, 0.1],
          ],
          0.035,
        ),
      );
      part.scale.setScalar(size);
      one.add(turn(part, 0, 0, (n / 3) * Math.PI * 2));
    }
    return moved(turn(one, -0.35, 0, -x * 0.7), x, y, z);
  };
  for (const [x, y, z, size, color] of [
    [-0.31, 0.42, 0.08, 0.27, '#3f9a3a'],
    [0.32, 0.34, 0.1, 0.26, '#3f9a3a'],
    [-0.03, 0.62, -0.04, 0.29, '#57b34a'],
  ] as const)
    g.add(kit.rod(kit.mat('#5fae46'), at(x * 0.3, 0, 0), at(x, y, z - 0.04), 0.026), leaf(x, y, z, size, color)); // prettier-ignore
  // The blossom.
  g.add(kit.rod(kit.mat('#5fae46'), at(0.05, 0, -0.05), at(0.3, 0.8, -0.05), 0.024));
  g.add(kit.blob(kit.mat('#ef9ccb', { roughness: 0.9 }), 0.13, 0.13, 0.13, 0.3, 0.86, -0.05));
  for (let n = 0; n < 12; n++) {
    const a = n * 2.4;
    const up = 1 - (n / 11) * 1.5;
    const r = Math.sqrt(Math.max(0.05, 1 - up * up)) * 0.12;
    g.add(kit.blob(kit.mat(n % 2 ? '#fbd0e6' : '#e274b0'), 0.035, 0.05, 0.035, 0.3 + Math.cos(a) * r, 0.87 + up * 0.11, -0.05 + Math.sin(a) * r)); // prettier-ignore
  }
  return g;
};

export const oakleaf: Build = (kit) => {
  const shape = new Shape();
  shape.moveTo(0, -0.5);
  for (const side of [1, -1]) {
    const s = side;
    const points: readonly (readonly [number, number, number, number])[] =
      side === 1
        ? [
            [0.3, -0.42, 0.13, -0.24],
            [0.42, -0.12, 0.16, 0],
            [0.44, 0.18, 0.15, 0.26],
            [0.3, 0.52, 0, 0.56],
          ]
        : [
            [0.3, 0.52, 0.15, 0.26],
            [0.44, 0.18, 0.16, 0],
            [0.42, -0.12, 0.13, -0.24],
            [0.3, -0.42, 0, -0.5],
          ];
    for (const [cx, cy, x, y] of points) shape.quadraticCurveTo(s * cx, cy, s * x, y);
  }
  const vein = kit.mat('#cbe89a');
  const leaf = group(slab(kit.mat('#5a9e35'), shape, 0.07, 0.025));
  leaf.add(kit.rod(vein, at(0, -0.72, 0.01), at(0, 0.46, 0.04), 0.024, 0.01));
  for (const side of [-1, 1])
    for (const y of [-0.3, -0.06, 0.18])
      leaf.add(kit.rod(vein, at(0, y, 0.04), at(side * 0.22, y + 0.14, 0.036), 0.012, 0.006));
  const g = group(moved(turn(leaf, -0.12, 0, -0.45), -0.02, 0.62, 0.05));
  // An acorn beside it.
  g.add(
    kit.blob(kit.mat('#c98d3c', { roughness: 0.4 }), 0.12, 0.16, 0.12, 0.36, 0.17, 0.12),
    kit.blob(kit.mat('#7c5128'), 0.14, 0.075, 0.14, 0.36, 0.29, 0.12),
    kit.rod(kit.mat('#7c5128'), at(0.36, 0.33, 0.12), at(0.34, 0.45, 0.12), 0.02),
  );
  return g;
};

export const hazelnut: Build = (kit) => {
  const g = group();
  for (const [x, y, z, lean] of [
    [-0.22, 0.26, 0, 0.25],
    [0.22, 0.24, 0.04, -0.3],
    [0.01, 0.58, -0.02, 0],
  ] as const) {
    const nut = group(
      kit.blob(kit.mat('#bd7a38', { roughness: 0.4 }), 0.21, 0.2, 0.2, 0, 0.02, 0),
      kit.rod(kit.mat('#a8662a'), at(0, 0.17), at(0, 0.29), 0.1, 0.012),
      kit.blob(kit.mat('#e6b377'), 0.035, 0.08, 0.02, -0.09, 0.07, 0.17),
    );
    for (let n = 0; n < 7; n++) {
      const a = (n / 7) * Math.PI * 2;
      nut.add(turn(kit.blob(kit.mat(n % 2 ? '#7cba46' : '#5fa139'), 0.075, 0.16, 0.03, Math.sin(a) * 0.17, -0.12, Math.cos(a) * 0.17), 0, a, 0)); // prettier-ignore
    }
    g.add(moved(turn(nut, 0.12, 0, lean), x, y, z));
  }
  return g;
};

export const grasshopper: Build = (kit) => {
  const green = kit.mat('#7ec13a', { roughness: 0.5 });
  const deep = kit.mat('#4e8f27');
  const g = group(
    turn(kit.blob(green, 0.4, 0.13, 0.12, 0.06, 0.33, 0), 0, 0, 0.12),
    turn(kit.blob(kit.mat('#a8db62'), 0.36, 0.08, 0.05, 0.16, 0.42, 0.09), 0, 0, 0.12),
    kit.blob(green, 0.15, 0.18, 0.13, -0.36, 0.36, 0),
    kit.blob(kit.mat('#a8db62'), 0.08, 0.06, 0.1, -0.42, 0.25, 0.02),
    kit.blob(kit.mat(DARK, { roughness: 0.2 }), 0.05, 0.065, 0.03, -0.39, 0.44, 0.115),
    kit.blob(kit.mat(WHITE), 0.018, 0.02, 0.012, -0.38, 0.465, 0.142),
    tube(
      deep,
      [
        [-0.4, 0.5, 0.04],
        [-0.5, 0.72, 0.05],
        [-0.36, 0.92, 0.05],
      ],
      0.014,
    ),
    tube(
      deep,
      [
        [-0.34, 0.52, -0.04],
        [-0.36, 0.76, -0.05],
        [-0.16, 0.92, -0.05],
      ],
      0.014,
    ),
  );
  for (const z of [0.12, -0.12]) {
    // The long back legs, folded high.
    g.add(
      kit.rod(green, at(0.06, 0.3, z), at(0.3, 0.68, z * 1.3), 0.066, 0.034),
      kit.rod(deep, at(0.3, 0.68, z * 1.3), at(0.42, 0.04, z * 1.3), 0.026, 0.02),
      kit.blob(deep, 0.07, 0.024, 0.035, 0.38, 0.03, z * 1.3),
    );
    for (const x of [-0.26, -0.1])
      g.add(kit.rod(deep, at(x, 0.27, z * 0.7), at(x - 0.07, 0.02, z * 1.3), 0.022, 0.016));
  }
  return g;
};

export const caterpillar: Build = (kit) => {
  const g = group();
  const ys = [0.17, 0.3, 0.36, 0.28, 0.17, 0.16];
  ys.forEach((y, n) => {
    const x = 0.5 - n * 0.18;
    g.add(
      kit.blob(
        kit.mat(n % 2 ? '#86c33f' : '#a9da55', { roughness: 0.5 }),
        0.135,
        0.15,
        0.13,
        x,
        y,
        0,
      ),
      kit.blob(kit.mat('#ffd23f'), 0.03, 0.03, 0.02, x, y + 0.05, 0.12),
      kit.blob(kit.mat('#4e8f27'), 0.03, 0.035, 0.03, x, y - 0.14, 0.05),
    );
  });
  g.add(
    kit.blob(kit.mat('#e2703a', { roughness: 0.5 }), 0.18, 0.18, 0.16, -0.56, 0.28, 0.02),
    moved(eyes(kit, 0.07, 0.33, 0.16, 0.034), -0.57, 0, 0.01),
    tube(
      kit.mat(DARK),
      [
        [-0.62, 0.24, 0.16],
        [-0.57, 0.215, 0.18],
        [-0.52, 0.24, 0.17],
      ],
      0.011,
    ),
    kit.rod(kit.mat(DARK), at(-0.6, 0.42, 0), at(-0.67, 0.56, 0), 0.014),
    kit.rod(kit.mat(DARK), at(-0.5, 0.42, 0), at(-0.46, 0.57, 0), 0.014),
    kit.blob(kit.mat('#ffd23f'), 0.03, 0.03, 0.03, -0.67, 0.57, 0),
    kit.blob(kit.mat('#ffd23f'), 0.03, 0.03, 0.03, -0.46, 0.58, 0),
  );
  return g;
};

export const snake: Build = (kit) => {
  const skin = kit.mat('#6f8f5a', { roughness: 0.5 });
  const g = group(
    tube(
      skin,
      [
        [0.62, 0.05, -0.16],
        [0.42, 0.08, -0.02],
        [0.2, 0.09, 0.2],
        [-0.12, 0.09, 0.1],
        [0.02, 0.09, -0.16],
        [0.3, 0.1, -0.1],
        [0.22, 0.16, 0.12],
        [-0.12, 0.26, 0.1],
        [-0.26, 0.48, 0.04],
        [-0.3, 0.62, 0.04],
      ],
      (share) => 0.02 + 0.075 * Math.min(1, share * 3.2),
    ),
    turn(kit.blob(skin, 0.19, 0.12, 0.14, -0.38, 0.7, 0.05), 0, 0, 0.12),
    // The two pale half moons of a grass snake.
    kit.blob(kit.mat('#ffd84a'), 0.05, 0.085, 0.05, -0.26, 0.67, 0.13),
    kit.blob(kit.mat('#ffd84a'), 0.05, 0.085, 0.05, -0.24, 0.67, -0.03),
    kit.blob(kit.mat(DARK, { roughness: 0.2 }), 0.033, 0.036, 0.02, -0.43, 0.74, 0.155),
    kit.blob(kit.mat(WHITE), 0.012, 0.012, 0.01, -0.425, 0.755, 0.173),
    tube(
      kit.mat(DARK),
      [
        [-0.54, 0.665, 0.1],
        [-0.46, 0.65, 0.17],
        [-0.36, 0.67, 0.185],
      ],
      0.009,
    ),
    tube(
      kit.mat('#e2574c'),
      [
        [-0.55, 0.68, 0.06],
        [-0.63, 0.67, 0.07],
        [-0.7, 0.71, 0.08],
      ],
      0.011,
    ),
  );
  return g;
};

// ---- With fur ---------------------------------------------------------------------------------------------------

interface Fur {
  readonly coat: string;
  readonly dark: string;
  readonly pale: string;
}
/** A head that looks at you, with a snout, a nose and eyes. */
function face(kit: Kit, { coat, pale }: Fur, x: number, y: number, z: number, size = 1) {
  const g = group(
    kit.blob(kit.mat(coat), 0.21, 0.19, 0.18),
    kit.blob(kit.mat(pale), 0.11, 0.085, 0.1, -0.02, -0.06, 0.13),
    kit.blob(kit.mat(DARK), 0.036, 0.028, 0.025, -0.02, -0.015, 0.225),
    moved(eyes(kit, 0.085, 0.045, 0.165, 0.032), -0.01, 0),
  );
  g.scale.setScalar(size);
  return moved(g, x, y, z);
}

export const hare: Build = (kit) => {
  const fur = { coat: '#c39a68', dark: '#7d5a38', pale: '#f6e8d2' };
  const coat = kit.mat(fur.coat, { roughness: 0.95 });
  return group(
    turn(kit.blob(coat, 0.32, 0.25, 0.21, 0.1, 0.3, 0), 0, 0, -0.25),
    kit.blob(coat, 0.2, 0.2, 0.17, 0.24, 0.25, 0.08),
    kit.blob(coat, 0.15, 0.22, 0.15, -0.15, 0.4, 0.03),
    kit.blob(kit.mat(fur.pale), 0.09, 0.15, 0.08, -0.2, 0.36, 0.13),
    kit.blob(kit.mat(WHITE), 0.09, 0.09, 0.08, 0.42, 0.33, 0),
    kit.blob(coat, 0.19, 0.05, 0.075, 0.14, 0.05, 0.17),
    kit.rod(coat, at(-0.16, 0.3, 0.12), at(-0.19, 0.05, 0.15), 0.055, 0.045),
    kit.rod(coat, at(-0.06, 0.3, 0.02), at(-0.07, 0.05, 0.04), 0.055, 0.045),
    kit.blob(kit.mat(fur.pale), 0.07, 0.04, 0.055, -0.21, 0.04, 0.17),
    face(kit, fur, -0.24, 0.66, 0.08, 0.92),
    // Long ears with black tips.
    ...[-1, 1].flatMap((side) => {
      const ear = group(
        kit.blob(coat, 0.062, 0.25, 0.035, 0, 0.2, 0),
        kit.blob(kit.mat('#f0b9a8'), 0.034, 0.17, 0.02, 0, 0.18, 0.025),
        kit.blob(kit.mat('#3f3130'), 0.048, 0.075, 0.034, 0, 0.4, 0),
      );
      return [moved(turn(ear, -0.12, 0, side * -0.2 - 0.12), -0.24 + side * 0.08, 0.78, 0.04)];
    }),
  );
};

export const mouse: Build = (kit) => {
  const fur = { coat: '#a58a78', dark: '#6b5548', pale: '#f3e6da' };
  const coat = kit.mat(fur.coat, { roughness: 0.95 });
  return group(
    turn(kit.blob(coat, 0.34, 0.25, 0.22, 0.12, 0.27, 0), 0, 0, 0.1),
    kit.blob(kit.mat(fur.pale), 0.22, 0.14, 0.16, 0.02, 0.18, 0.08),
    face(kit, fur, -0.24, 0.38, 0.08, 0.98),
    ...[-1, 1].flatMap((side) => [
      kit.blob(coat, 0.13, 0.14, 0.04, -0.24 + side * 0.17, 0.56, 0.02),
      kit.blob(kit.mat('#f2b3b0'), 0.09, 0.1, 0.03, -0.24 + side * 0.17, 0.555, 0.045),
    ]),
    tube(
      kit.mat('#e8a9a2'),
      [
        [0.42, 0.24, 0],
        [0.62, 0.2, 0],
        [0.7, 0.4, 0],
        [0.84, 0.52, 0],
      ],
      (share) => 0.035 * (1 - share * 0.7),
    ),
    ...(
      [
        [-0.2, 0.2],
        [-0.06, 0.16],
        [0.28, 0.17],
      ] as const
    ).map(([x, z]) => kit.blob(kit.mat('#f2b3b0'), 0.07, 0.03, 0.045, x, 0.03, z)),
    // A leaf in its paws would be in the way: whiskers are enough.
    ...[-1, 1].map(
      (side) =>
      kit.rod(kit.mat(fur.dark), at(-0.26 + side * 0.06, 0.32, 0.29), at(-0.26 + side * 0.24, 0.34, 0.27), 0.008), // prettier-ignore
    ),
  );
};

/** Pointed ears, a bushy tail: the fox and the marten. */
function hunter(
  kit: Kit,
  fur: Fur,
  { ear, long, tail }: { ear: 'point' | 'round'; long: number; tail: string },
) {
  // prettier-ignore
  const coat = kit.mat(fur.coat, { roughness: 0.95 });
  const g = group(
    fourLegs(kit, fur.coat, fur.dark, 0.06, 0.3, 0.22 + long),
    kit.blob(coat, 0.32 + long, 0.17, 0.17, 0.02, 0.4, 0),
    kit.blob(kit.mat(fur.pale), 0.13, 0.17, 0.12, -0.25 - long * 0.6, 0.44, 0.07),
    tube(
      coat,
      [
        [0.3 + long, 0.42, 0],
        [0.52 + long, 0.4, -0.02],
        [0.7 + long, 0.54, 0],
        [0.76 + long, 0.76, 0],
      ],
      (share) => 0.045 + 0.1 * Math.sin(Math.PI * Math.min(1, share * 0.9 + 0.06)),
    ),
    kit.blob(kit.mat(tail), 0.075, 0.11, 0.075, 0.77 + long, 0.79, 0),
    face(kit, fur, -0.32 - long, 0.7, 0.08, 1.05),
  );
  for (const side of [-1, 1]) {
    const x = -0.32 - long + side * 0.13;
    if (ear === 'point')
      g.add(
        turn(moved(cone(kit, fur.coat, 0.085, 0.2), x, 0.92, 0.04), -0.1, 0, -side * 0.2),
        turn(moved(cone(kit, fur.dark, 0.045, 0.12), x, 0.92, 0.085), -0.1, 0, -side * 0.2),
      );
    else
      g.add(
        kit.blob(coat, 0.09, 0.085, 0.04, x, 0.87, 0.05),
        kit.blob(kit.mat(fur.pale), 0.06, 0.055, 0.03, x, 0.87, 0.075),
      );
  }
  return g;
}
const cone = (kit: Kit, color: string, radius: number, high: number) =>
  kit.rod(kit.mat(color), at(0, -high / 2), at(0, high / 2), radius, 0.008);

export const fox: Build = (kit) =>
  hunter(kit, { coat: '#e8782a', dark: '#4a3230', pale: '#fff4e4' }, { ear: 'point', long: 0.04, tail: '#fff4e4' }); // prettier-ignore
export const marten: Build = (kit) =>
  hunter(kit, { coat: '#7a4f33', dark: '#4d3020', pale: '#f3dc9c' }, { ear: 'round', long: 0.12, tail: '#4d3020' }); // prettier-ignore

export const squirrel: Build = (kit) => {
  const fur = { coat: '#c9602a', dark: '#8a3d18', pale: '#fff0dc' };
  const coat = kit.mat(fur.coat, { roughness: 0.95 });
  return group(
    kit.blob(coat, 0.2, 0.27, 0.18, 0, 0.32, 0),
    kit.blob(kit.mat(fur.pale), 0.12, 0.19, 0.08, -0.07, 0.33, 0.13),
    kit.blob(coat, 0.15, 0.13, 0.14, 0.08, 0.14, 0.08),
    kit.blob(coat, 0.13, 0.04, 0.06, -0.06, 0.04, 0.17),
    // The tail stands up behind it and curls away.
    tube(
      kit.mat('#d9743a', { roughness: 1 }),
      [
        [0.14, 0.12, -0.08],
        [0.4, 0.2, -0.1],
        [0.42, 0.56, -0.1],
        [0.34, 0.88, -0.1],
        [0.5, 1.06, -0.1],
        [0.62, 1, -0.1],
      ],
      (share) => 0.05 + 0.115 * Math.sin(Math.PI * Math.min(1, share * 0.88 + 0.08)),
    ),
    kit.blob(kit.mat('#d9743a', { roughness: 1 }), 0.095, 0.085, 0.09, 0.63, 0.99, -0.1),
    face(kit, fur, -0.1, 0.72, 0.06, 0.95),
    ...[-1, 1].map(
      (side) =>
      turn(moved(cone(kit, fur.dark, 0.05, 0.22), -0.1 + side * 0.12, 0.93, 0.02), 0, 0, -side * 0.14), // prettier-ignore
    ),
    // The paws in front of its chest.
    kit.rod(coat, at(-0.2, 0.44, 0.08), at(-0.12, 0.42, 0.24), 0.045, 0.04),
    kit.rod(coat, at(0.08, 0.44, 0.12), at(-0.04, 0.42, 0.25), 0.045, 0.04),
  );
};

/** Hoofs, a neck, and a head at the end of it. */
function grazer(kit: Kit, fur: Fur, neck: number) {
  const coat = kit.mat(fur.coat, { roughness: 0.9 });
  const g = group(
    fourLegs(kit, fur.coat, fur.dark, 0.05, 0.4, 0.25),
    kit.blob(coat, 0.34, 0.19, 0.18, 0.04, 0.52, 0),
    kit.rod(coat, at(-0.2, 0.52, 0.02), at(-0.36, 0.68 + neck, 0.05), 0.12, 0.09),
  );
  const head = group(
    turn(kit.blob(coat, 0.13, 0.13, 0.12), 0),
    turn(kit.blob(coat, 0.16, 0.09, 0.09, -0.12, -0.05, 0.03), 0, 0, 0.3),
    kit.blob(kit.mat(fur.dark), 0.07, 0.062, 0.07, -0.23, -0.08, 0.04),
    kit.blob(kit.mat(DARK, { roughness: 0.2 }), 0.03, 0.036, 0.02, -0.05, 0.035, 0.112),
    kit.blob(kit.mat(WHITE), 0.011, 0.011, 0.01, -0.045, 0.05, 0.13),
    ...[-0.07, 0.09].map((z) => turn(kit.blob(coat, 0.04, 0.09, 0.03, 0.05, 0.15, z), 0, 0, -0.3)),
  );
  g.add(moved(head, -0.4, 0.76 + neck, 0.06));
  return g;
}
export const zebra: Build = (kit) => {
  const g = grazer(kit, { coat: '#fbf8f2', dark: '#3f3a48', pale: '#ffffff' }, 0.06);
  const black = kit.mat('#3f3a48');
  // Stripes: thin rings a little bigger than the body.
  for (const [x, r] of [
    [-0.18, 0.165],
    [-0.07, 0.186],
    [0.05, 0.196],
    [0.17, 0.183],
    [0.28, 0.14],
  ] as const)
    // prettier-ignore
    g.add(turn(kit.blob(black, 0.022, r, r * 0.95, x, 0.52, 0), 0, 0, x * 0.5));
  for (const [x, y, r] of [
    [-0.24, 0.6, 0.118],
    [-0.29, 0.69, 0.108],
    [-0.335, 0.77, 0.1],
  ] as const)
    g.add(turn(kit.blob(black, 0.018, r, r, x, y, 0.035), 0, 0, 1.02));
  for (let n = 0; n < 6; n++)
    g.add(kit.blob(black, 0.045, 0.055, 0.025, -0.12 - n * 0.043, 0.7 + n * 0.052, 0.02));
  for (const [x, z] of [
    [-0.25, 0.13],
    [0.12, 0.13],
    [-0.12, -0.12],
    [0.25, -0.12],
  ] as const)
    for (const y of [0.18, 0.28]) g.add(kit.can(black, 0.053, 0.03, x, y, z));
  g.add(
    tube(
      kit.mat('#fbf8f2'),
      [
        [0.36, 0.58, 0],
        [0.45, 0.5, 0],
        [0.46, 0.36, 0],
      ],
      0.018,
    ),
    kit.blob(black, 0.035, 0.075, 0.035, 0.46, 0.3, 0),
  );
  return g;
};
export const gazelle: Build = (kit) => {
  const g = grazer(kit, { coat: '#d99a55', dark: '#5a4030', pale: '#fff6e8' }, 0.1);
  const horn = kit.mat('#4a3a38');
  g.add(
    kit.blob(kit.mat('#fff6e8'), 0.28, 0.1, 0.15, 0.05, 0.42, 0.045),
    turn(kit.blob(kit.mat('#4a3a38'), 0.26, 0.032, 0.02, 0.04, 0.5, 0.175), 0, 0, 0.05),
    kit.blob(kit.mat('#4a3a38'), 0.035, 0.08, 0.03, 0.39, 0.5, 0),
  );
  for (const z of [0, 0.11])
    g.add(tube(horn, [[-0.38, 0.96, z], [-0.32, 1.1, z], [-0.34, 1.24, z], [-0.26, 1.36, z]], (share) => 0.028 * (1 - share * 0.6))); // prettier-ignore
  return g;
};

export const lion: Build = (kit) => {
  const fur = { coat: '#e8b04a', dark: '#b97d2a', pale: '#fff0d0' };
  const coat = kit.mat(fur.coat, { roughness: 0.9 });
  const g = group(
    fourLegs(kit, fur.coat, fur.coat, 0.075, 0.3, 0.26),
    kit.blob(coat, 0.37, 0.21, 0.2, 0.06, 0.42, 0),
    tube(
      coat,
      [
        [0.4, 0.48, 0],
        [0.58, 0.44, 0],
        [0.64, 0.62, 0],
        [0.76, 0.72, 0],
      ],
      0.028,
    ),
    kit.blob(kit.mat('#8a4a20'), 0.075, 0.065, 0.06, 0.8, 0.74, 0),
  );
  const mane = group(kit.blob(kit.mat('#a85a22', { roughness: 1 }), 0.29, 0.29, 0.15, 0, 0, -0.03));
  for (let n = 0; n < 13; n++) {
    const a = (n / 13) * Math.PI * 2;
    mane.add(kit.blob(kit.mat(n % 2 ? '#a85a22' : '#8a4a20', { roughness: 1 }), 0.1, 0.1, 0.1, Math.cos(a) * 0.27, Math.sin(a) * 0.27, -0.02)); // prettier-ignore
  }
  g.add(moved(mane, -0.32, 0.68, 0.08), face(kit, fur, -0.32, 0.68, 0.15, 1.08));
  for (const side of [-1, 1])
    g.add(kit.blob(coat, 0.075, 0.075, 0.04, -0.32 + side * 0.18, 0.88, 0.16));
  return g;
};

export const otter: Build = (kit) => {
  // It lies on its back in the water and holds a shell.
  const fur = { coat: '#8a5f43', dark: '#5a3c2a', pale: '#ecd9c0' };
  const coat = kit.mat(fur.coat, { roughness: 0.9 });
  return group(
    turn(kit.blob(coat, 0.46, 0.19, 0.22, 0.12, 0.24, 0), 0, 0, 0.06),
    kit.blob(kit.mat('#b98f6c'), 0.32, 0.11, 0.17, 0.06, 0.34, 0.03),
    kit.blob(kit.mat(fur.pale), 0.22, 0.2, 0.19, -0.42, 0.42, 0.03),
    moved(face(kit, { ...fur, coat: fur.pale }, 0, 0, 0, 0.95), -0.43, 0.45, 0.06),
    ...[-1, 1].map((side) => kit.blob(coat, 0.05, 0.05, 0.035, -0.43 + side * 0.17, 0.59, 0.03)),
    tube(coat, [[0.5, 0.24, 0], [0.7, 0.24, 0], [0.88, 0.34, 0]], (share) => 0.09 * (1 - share * 0.6)), // prettier-ignore
    ...[-1, 1].map((side) => turn(kit.blob(kit.mat(fur.dark), 0.1, 0.04, 0.07, 0.56, 0.38, side * 0.12), 0, 0, 0.8)), // prettier-ignore
    kit.rod(coat, at(-0.2, 0.36, 0.17), at(-0.02, 0.48, 0.13), 0.052, 0.045),
    kit.rod(coat, at(-0.16, 0.36, -0.1), at(0.02, 0.48, 0), 0.052, 0.045),
    kit.blob(kit.mat('#f0a6b4'), 0.11, 0.07, 0.1, 0.02, 0.52, 0.07),
    kit.blob(kit.mat('#ffd3da'), 0.09, 0.03, 0.08, 0.02, 0.58, 0.07),
  );
};

// ---- With feathers, on land --------------------------------------------------------------------------------

export const tit: Build = (kit) => {
  const g = bird(kit, { body: '#5c93cf', wing: '#3f73b5', belly: '#ffe04a', beak: '#3b3247', tail: '#3f73b5' }); // prettier-ignore
  // The white cheek and the dark line through the eye.
  g.add(
    kit.blob(kit.mat(WHITE), 0.12, 0.1, 0.05, -0.24, 0.665, 0.145),
    box(kit.mat('#2f4b7c'), 0.24, 0.026, 0.02, [-0.27, 0.71, 0.186], 0.01),
    kit.blob(kit.mat(DARK, { roughness: 0.2 }), 0.032, 0.036, 0.02, -0.29, 0.72, 0.192),
    kit.blob(kit.mat(WHITE), 0.011, 0.011, 0.01, -0.282, 0.735, 0.212),
  );
  return g;
};
export const sparrowhawk: Build = (kit) => {
  const grey = kit.mat('#64748c');
  const g = group(
    turn(kit.blob(grey, 0.2, 0.36, 0.18, 0.02, 0.52, 0), 0, 0, 0.18),
    turn(kit.blob(kit.mat('#fdeedd'), 0.15, 0.29, 0.13, -0.07, 0.5, 0.075), 0, 0, 0.18),
    kit.blob(grey, 0.17, 0.16, 0.16, -0.09, 0.93, 0.02),
    turn(kit.blob(kit.mat('#4b586d'), 0.1, 0.34, 0.08, 0.13, 0.46, 0.11), 0, 0, 0.3),
    turn(kit.blob(kit.mat('#4b586d'), 0.09, 0.27, 0.05, 0.22, 0.13, -0.04), 0, 0, 0.4),
    kit.blob(kit.mat('#ffc62e'), 0.05, 0.045, 0.05, -0.235, 0.91, 0.06),
    turn(kit.blob(kit.mat(DARK), 0.035, 0.06, 0.035, -0.275, 0.875, 0.06), 0, 0, 0.3),
    kit.blob(kit.mat('#ffc62e'), 0.045, 0.045, 0.025, -0.13, 0.97, 0.15),
    kit.blob(kit.mat(DARK, { roughness: 0.2 }), 0.024, 0.026, 0.02, -0.135, 0.97, 0.168),
    turn(box(kit.mat('#4b586d'), 0.13, 0.03, 0.05, [-0.13, 1.02, 0.14], 0.012), 0, 0, 0.2),
  );
  for (let n = 0; n < 5; n++)
    g.add(turn(box(kit.mat('#d98a52'), 0.22 - Math.abs(n - 2) * 0.02, 0.026, 0.03, [-0.105 + n * 0.018, 0.68 - n * 0.095, 0.195 - Math.abs(n - 2) * 0.012], 0.01), 0, 0, 0.18)); // prettier-ignore
  for (const x of [-0.02, 0.1])
    g.add(
      kit.rod(kit.mat('#ffc62e'), at(x, 0.22, 0.05), at(x - 0.02, 0.03, 0.07), 0.024),
      kit.blob(kit.mat('#ffc62e'), 0.075, 0.025, 0.045, x - 0.04, 0.025, 0.08),
    );
  return g;
};
export const owl: Build = (kit) => {
  // A barn owl: a heart for a face.
  const coat = kit.mat('#dba860');
  const pale = kit.mat('#fffaf0');
  const g = group(
    kit.blob(coat, 0.27, 0.36, 0.22, 0, 0.42, 0),
    kit.blob(pale, 0.2, 0.3, 0.12, 0, 0.38, 0.13),
    kit.blob(coat, 0.27, 0.24, 0.21, 0, 0.83, 0),
    kit.blob(kit.mat('#b98442'), 0.27, 0.22, 0.1, 0, 0.85, 0.12),
  );
  for (const side of [-1, 1])
    g.add(
      turn(kit.blob(pale, 0.125, 0.18, 0.06, side * 0.095, 0.84, 0.185), 0, 0, side * 0.32),
      kit.blob(kit.mat(DARK, { roughness: 0.15 }), 0.05, 0.058, 0.03, side * 0.105, 0.86, 0.245),
      kit.blob(kit.mat(WHITE), 0.017, 0.017, 0.012, side * 0.105 + 0.014, 0.885, 0.272),
      turn(
        kit.blob(kit.mat('#b98442'), 0.09, 0.3, 0.14, side * 0.26, 0.42, 0.01),
        0,
        0,
        side * 0.12,
      ),
      kit.blob(kit.mat('#f0b9a0'), 0.06, 0.035, 0.07, side * 0.1, 0.05, 0.15),
    );
  g.add(turn(kit.blob(kit.mat('#f6c9a0'), 0.03, 0.065, 0.035, 0, 0.78, 0.25), 0.3));
  for (const [x, y] of [
    [-0.08, 0.5],
    [0.07, 0.46],
    [-0.02, 0.36],
    [0.1, 0.3],
    [-0.1, 0.27],
  ] as const)
    g.add(kit.blob(kit.mat('#b98442'), 0.014, 0.02, 0.012, x, y, 0.245));
  return g;
};
export { frog };
