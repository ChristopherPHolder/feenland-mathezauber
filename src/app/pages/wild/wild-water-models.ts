import { at, eyes } from '../../shared/three/toy-animals';
import type { Kit } from '../../shared/three/toy-kit';
import { box, tube } from '../../shared/three/toy-shapes';
import { type Build, group, moved, TOY, turn } from '../../shared/three/toy-things';

const { dark: DARK, white: WHITE } = TOY;

/** Algae, as big as nobody ever sees them: a green thread, a half moon and some little balls. */
export const algae: Build = (kit) => {
  const [mid, light, deep] = ['#4fb86a', '#9adb5c', '#2f9a62'];
  const soft = { roughness: 0.3 };
  const g = group();
  // A thread of cells, one after the other.
  for (let n = 0; n < 8; n++) {
    const x = -0.52 + n * 0.15;
    const y = 0.42 + Math.sin(n * 0.95) * 0.13;
    g.add(
      kit.blob(kit.mat(n % 2 ? mid : light, soft), 0.105, 0.12, 0.105, x, y, 0),
      kit.blob(kit.mat(deep), 0.036, 0.042, 0.02, x + 0.01, y - 0.01, 0.092),
    );
  }
  g.add(
    tube(
      kit.mat(deep, soft),
      [
        [-0.44, 0.86, -0.02],
        [-0.3, 0.72, -0.02],
        [-0.08, 0.72, -0.02],
        [0.06, 0.88, -0.02],
      ],
      (share) => 0.012 + 0.09 * Math.sin(Math.PI * share),
    ),
  );
  for (const [x, y, z, r, color] of [
    [0.34, 0.82, 0, 0.15, mid],
    [-0.3, 0.13, 0.08, 0.13, light],
    [0.14, 0.12, 0.1, 0.12, deep],
  ] as const)
    g.add(
      kit.blob(kit.mat(color, soft), r, r, r, x, y, z),
      kit.blob(kit.mat('#e6f9c4'), r * 0.28, r * 0.32, r * 0.14, x - r * 0.36, y + r * 0.38, z + r * 0.82), // prettier-ignore
    );
  return g;
};

export const kelp: Build = (kit) => {
  const g = group();
  for (const [x, high, bend, color] of [
    [-0.16, 1.05, 0.12, '#8a9a2e'],
    [0.02, 1.25, -0.12, '#a7b43a'],
    [0.2, 0.95, 0.12, '#75882a'],
  ] as const) {
    const points = Array.from(
      { length: 6 },
      (_, n) => [x + Math.sin(n * 1.3) * bend, (n / 5) * high, 0] as const,
    );
    g.add(tube(kit.mat(color), points, 0.03));
    for (let n = 1; n < 6; n++) {
      const [px, py] = points[n]!;
      const side = n % 2 ? 1 : -1;
      g.add(
        turn(kit.blob(kit.mat(color, { roughness: 0.5 }), 0.17, 0.055, 0.02, px + side * 0.17, py + 0.04, 0.02), 0, side * 0.3, side * 0.45), // prettier-ignore
        kit.blob(kit.mat('#d9d870', { roughness: 0.4 }), 0.038, 0.045, 0.038, px + side * 0.04, py, 0.02), // prettier-ignore
      );
    }
  }
  g.add(kit.blob(kit.mat('#8d8a86'), 0.24, 0.07, 0.14, 0.02, 0.03, 0));
  return g;
};

export const flea: Build = (kit) => {
  // A water flea: a round see-through body, one big eye, two arms like branches to row with.
  const shell = kit.mat('#f3c99a', { roughness: 0.25 });
  const arm = kit.mat('#d9904f');
  const g = group(
    kit.blob(shell, 0.29, 0.36, 0.21, 0.06, 0.46, 0),
    kit.blob(shell, 0.18, 0.18, 0.16, -0.14, 0.78, 0),
    kit.rod(shell, at(0.16, 0.18), at(0.3, -0.06), 0.045, 0.01),
    // What it has eaten, and two eggs.
    tube(kit.mat('#5fae5a'), [[-0.12, 0.66, 0.16], [-0.06, 0.5, 0.2], [-0.02, 0.32, 0.19], [0.08, 0.2, 0.13]], 0.034), // prettier-ignore
    kit.blob(kit.mat('#f7a35c'), 0.066, 0.066, 0.04, 0.17, 0.56, 0.165),
    kit.blob(kit.mat('#f7a35c'), 0.06, 0.06, 0.04, 0.19, 0.42, 0.165),
    kit.blob(kit.mat(DARK, { roughness: 0.15 }), 0.07, 0.078, 0.04, -0.2, 0.8, 0.135),
    kit.blob(kit.mat(WHITE), 0.024, 0.026, 0.014, -0.185, 0.832, 0.17),
    tube(
      kit.mat(DARK),
      [
        [-0.27, 0.68, 0.12],
        [-0.22, 0.655, 0.15],
        [-0.16, 0.67, 0.155],
      ],
      0.01,
    ),
  );
  for (const [z, up] of [
    [0.12, 0.05],
    [-0.12, 0.12],
  ] as const) {
    const tip = at(-0.5, 1 + up, z);
    g.add(kit.rod(arm, at(-0.08, 0.78, z), tip, 0.034, 0.022));
    for (const [dx, dy] of [
      [-0.16, 0.05],
      [-0.1, 0.16],
      [-0.17, -0.07],
    ] as const)
      g.add(kit.rod(arm, tip, at(tip.x + dx, tip.y + dy, z), 0.016, 0.006));
  }
  for (const y of [0.36, 0.48])
    g.add(kit.rod(arm, at(-0.18, y, 0.08), at(-0.3, y - 0.07, 0.1), 0.02, 0.01));
  return g;
};

export const krill: Build = (kit) => {
  const pink = kit.mat('#f2806a', { roughness: 0.35 });
  const pale = kit.mat('#ffc2ae', { roughness: 0.4 });
  const g = group(
    tube(
      pink,
      [
        [-0.36, 0.5, 0],
        [-0.12, 0.56, 0],
        [0.14, 0.5, 0],
        [0.34, 0.34, 0],
        [0.44, 0.14, 0],
      ],
      (share) => 0.15 * (1 - share * 0.62),
    ),
    kit.blob(pink, 0.17, 0.14, 0.13, -0.32, 0.5, 0),
    kit.blob(kit.mat(DARK, { roughness: 0.15 }), 0.055, 0.06, 0.04, -0.42, 0.56, 0.1),
    kit.blob(kit.mat(WHITE), 0.018, 0.02, 0.012, -0.41, 0.585, 0.135),
    ...[-0.16, 0, 0.14, 0.26].map(
      (x, n) =>
      turn(kit.blob(pale, 0.02, 0.135 - n * 0.018, 0.13 - n * 0.018, x, 0.54 - n * n * 0.022, 0), 0, 0, -0.1 - n * 0.22), // prettier-ignore
    ),
    ...[-0.35, 0, 0.35].map((lean) => turn(kit.blob(pale, 0.035, 0.12, 0.05, 0.48 + lean * 0.1, 0.04, 0), 0, 0, 0.4 + lean)), // prettier-ignore
  );
  for (let n = 0; n < 6; n++) {
    const x = -0.28 + n * 0.1;
    g.add(kit.rod(pale, at(x, 0.4, 0.05), at(x - 0.07, 0.2 + n * 0.005, 0.08), 0.018, 0.009));
  }
  for (const [y, z] of [
    [0.86, 0.04],
    [0.72, -0.04],
  ] as const)
    // prettier-ignore
    g.add(tube(pink, [[-0.44, 0.52, z], [-0.62, 0.62, z], [-0.72, y, z]], 0.012));
  return g;
};

export const urchin: Build = (kit) => {
  const g = group(kit.blob(kit.mat('#8a4fa8', { roughness: 0.5 }), 0.3, 0.25, 0.3, 0, 0.32, 0));
  // Spines all round, on a spiral.
  const count = 58;
  for (let n = 0; n < count; n++) {
    const y = 1 - (n / (count - 1)) * 1.72;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const a = n * 2.39996;
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    // The face stays free.
    if (z > 0.72 && y < 0.5 && y > -0.35) continue;
    g.add(kit.rod(kit.mat(n % 2 ? '#6d3a8c' : '#a566c4'), at(x * 0.26, 0.32 + y * 0.21, z * 0.26), at(x * 0.52, 0.34 + y * 0.44, z * 0.5), 0.026, 0.005)); // prettier-ignore
  }
  g.add(
    eyes(kit, 0.085, 0.37, 0.285, 0.042),
    tube(
      kit.mat(DARK),
      [
        [-0.05, 0.28, 0.28],
        [0, 0.26, 0.295],
        [0.05, 0.28, 0.28],
      ],
      0.011,
    ),
  );
  return g;
};

// ---- Fish --------------------------------------------------------------------------------------------------------

interface Fish {
  readonly back: string;
  readonly belly: string;
  readonly fin: string;
  readonly high: number;
}
function fish(kit: Kit, { back, belly, fin, high }: Fish) {
  const fins = kit.mat(fin, { roughness: 0.4 });
  return group(
    kit.blob(kit.mat(back, { roughness: 0.35 }), 0.44, high, 0.15, -0.06, 0.42, 0),
    kit.blob(kit.mat(belly, { roughness: 0.3 }), 0.39, high * 0.72, 0.135, -0.08, 0.42 - high * 0.3, 0.025), // prettier-ignore
    turn(kit.blob(fins, 0.19, 0.07, 0.03, 0.46, 0.53, 0), 0, 0, 0.75),
    turn(kit.blob(fins, 0.19, 0.07, 0.03, 0.46, 0.31, 0), 0, 0, -0.75),
    turn(kit.blob(fins, 0.12, 0.05, 0.03, -0.08, 0.36, 0.15), 0, 0, -0.5),
    kit.blob(kit.mat(WHITE), 0.06, 0.06, 0.03, -0.34, 0.46, 0.09),
    kit.blob(kit.mat(DARK, { roughness: 0.2 }), 0.034, 0.038, 0.02, -0.35, 0.46, 0.113),
    tube(
      kit.mat(DARK),
      [
        [-0.5, 0.385, 0.03],
        [-0.45, 0.365, 0.07],
        [-0.39, 0.38, 0.1],
      ],
      0.01,
    ),
  );
}
export const stickleback: Build = (kit) => {
  const g = fish(kit, { back: '#5c8f7a', belly: '#f2705a', fin: '#8fbfa4', high: 0.2 });
  // The three stickles that give it its name.
  for (const [x, y] of [
    [-0.18, 0.6],
    [0, 0.61],
    [0.17, 0.57],
  ] as const)
    g.add(kit.rod(kit.mat('#3f6d5b'), at(x, y - 0.03), at(x + 0.07, y + 0.19), 0.034, 0.005));
  for (const [x, y] of [
    [-0.12, 0.5],
    [0.04, 0.52],
    [0.18, 0.49],
  ] as const)
    g.add(kit.blob(kit.mat('#3f6d5b'), 0.03, 0.055, 0.02, x, y, 0.13));
  return g;
};
export const herring: Build = (kit) => {
  const g = fish(kit, { back: '#3f6fa8', belly: '#e9f1fa', fin: '#6f96c4', high: 0.165 });
  g.add(
    turn(kit.blob(kit.mat('#6f96c4', { roughness: 0.4 }), 0.12, 0.08, 0.03, 0, 0.6, 0), 0, 0, -0.3),
    turn(kit.blob(kit.mat('#6f96c4', { roughness: 0.4 }), 0.08, 0.05, 0.03, 0.12, 0.26, 0), 0, 0, 0.4), // prettier-ignore
  );
  for (let n = 0; n < 5; n++)
    g.add(kit.blob(kit.mat('#b9cfe8'), 0.022, 0.05, 0.02, -0.2 + n * 0.11, 0.43 + (n % 2) * 0.012, 0.135)); // prettier-ignore
  return g;
};
export const orca: Build = (kit) => {
  const black = kit.mat('#2f3346', { roughness: 0.35 });
  const white = kit.mat('#ffffff', { roughness: 0.4 });
  return group(
    turn(kit.blob(black, 0.55, 0.27, 0.25, -0.04, 0.38, 0), 0, 0, -0.04),
    kit.blob(white, 0.42, 0.15, 0.21, -0.12, 0.22, 0.05),
    tube(black, [[0.3, 0.4, 0], [0.58, 0.44, 0], [0.76, 0.6, 0]], (share) => 0.19 * (1 - share) + 0.045), // prettier-ignore
    turn(kit.blob(black, 0.2, 0.06, 0.12, 0.9, 0.72, 0.02), 0, 0, 0.45),
    turn(kit.blob(black, 0.17, 0.06, 0.11, 0.66, 0.74, 0.02), 0, 0, -0.5),
    // The tall fin on its back.
    turn(kit.blob(black, 0.1, 0.26, 0.035, 0.1, 0.72, 0), 0, 0, -0.32),
    turn(kit.blob(black, 0.17, 0.075, 0.05, -0.04, 0.2, 0.25), 0, 0, -0.65),
    turn(kit.blob(white, 0.1, 0.055, 0.03, -0.32, 0.5, 0.205), 0, 0, 0.12),
    kit.blob(kit.mat('#dfe5f2'), 0.13, 0.05, 0.03, 0.12, 0.55, 0.19),
    kit.blob(kit.mat(WHITE), 0.034, 0.038, 0.02, -0.42, 0.42, 0.185),
    kit.blob(kit.mat(DARK, { roughness: 0.2 }), 0.022, 0.026, 0.02, -0.425, 0.42, 0.2),
    tube(
      kit.mat('#8f96ad'),
      [
        [-0.57, 0.34, 0.06],
        [-0.48, 0.3, 0.17],
        [-0.36, 0.32, 0.225],
      ],
      0.012,
    ),
  );
};

// ---- Birds at the water ---------------------------------------------------------------------------------------

export const heron: Build = (kit) => {
  const grey = kit.mat('#93a3b8');
  const deep = kit.mat('#5d6c85');
  const legs = kit.mat('#c98a4a');
  const g = group(
    turn(kit.blob(grey, 0.29, 0.17, 0.15, 0.1, 0.62, 0), 0, 0, -0.35),
    turn(kit.blob(deep, 0.27, 0.11, 0.06, 0.17, 0.6, 0.12), 0, 0, -0.4),
    // The neck like an S.
    tube(
      kit.mat('#f1f3f7'),
      [
        [-0.08, 0.66, 0.02],
        [-0.22, 0.82, 0.02],
        [-0.1, 1.02, 0.02],
        [-0.18, 1.22, 0.02],
      ],
      (share) => 0.075 * (1 - share * 0.3),
    ),
    kit.blob(kit.mat('#f1f3f7'), 0.12, 0.095, 0.09, -0.22, 1.27, 0.02),
    kit.rod(kit.mat('#f2a63a'), at(-0.3, 1.26, 0.02), at(-0.66, 1.2, 0.02), 0.045, 0.008),
    // The dark feathers behind its eye.
    tube(kit.mat('#2f3346'), [[-0.24, 1.33, 0.07], [-0.08, 1.32, 0.04], [0.12, 1.24, 0]], (share) => 0.034 * (1 - share * 0.8)), // prettier-ignore
    kit.blob(kit.mat('#ffd23f'), 0.03, 0.03, 0.018, -0.25, 1.28, 0.1),
    kit.blob(kit.mat(DARK, { roughness: 0.2 }), 0.018, 0.02, 0.014, -0.255, 1.28, 0.114),
  );
  for (const x of [0.02, 0.14])
    g.add(
      kit.rod(legs, at(x, 0.52, 0.02), at(x + 0.02, 0.03, 0.03), 0.022),
      kit.blob(legs, 0.028, 0.028, 0.028, x + 0.01, 0.28, 0.03),
      ...[-0.5, 0, 0.5].map((a) => kit.rod(legs, at(x + 0.02, 0.025, 0.03), at(x - 0.1, 0.015, 0.03 + a * 0.12), 0.014, 0.008)), // prettier-ignore
    );
  return g;
};

export const kingfisher: Build = (kit) => {
  const blue = kit.mat('#1f8fd6', { roughness: 0.4 });
  const deep = kit.mat('#1668b0', { roughness: 0.4 });
  const orange = kit.mat('#f28a35');
  return group(
    turn(kit.blob(blue, 0.21, 0.28, 0.18, 0.06, 0.42, 0), 0, 0, 0.35),
    turn(kit.blob(orange, 0.15, 0.23, 0.13, -0.03, 0.38, 0.075), 0, 0, 0.35),
    kit.blob(blue, 0.21, 0.19, 0.18, -0.12, 0.76, 0),
    kit.blob(orange, 0.09, 0.055, 0.04, -0.09, 0.73, 0.165),
    kit.blob(kit.mat(WHITE), 0.055, 0.045, 0.04, 0.03, 0.72, 0.14),
    kit.blob(kit.mat(WHITE), 0.09, 0.05, 0.06, -0.15, 0.6, 0.12),
    kit.rod(kit.mat('#2f3346'), at(-0.26, 0.76, 0.03), at(-0.72, 0.72, 0.04), 0.05, 0.008),
    turn(kit.blob(deep, 0.1, 0.25, 0.06, 0.16, 0.43, 0.14), 0, 0, 0.5),
    turn(kit.blob(deep, 0.06, 0.14, 0.05, 0.27, 0.15, 0), 0, 0, 0.6),
    kit.blob(kit.mat(DARK, { roughness: 0.2 }), 0.034, 0.038, 0.02, -0.17, 0.81, 0.163),
    kit.blob(kit.mat(WHITE), 0.012, 0.012, 0.01, -0.162, 0.825, 0.182),
    ...[[0.02, 0.86], [0.06, 0.8], [0.12, 0.52]].map(([x, y]) => kit.blob(kit.mat('#9fdcff'), 0.018, 0.018, 0.014, x!, y!, 0.14)), // prettier-ignore
    // On its twig.
    ...[-0.04, 0.08].map((x) => kit.blob(kit.mat('#e2574c'), 0.045, 0.035, 0.05, x, 0.13, 0.08)),
    kit.rod(kit.mat('#8a5f3a'), at(-0.4, 0.06, 0.05), at(0.42, 0.12, 0.05), 0.045, 0.034),
  );
};

export const gannet: Build = (kit) => {
  const white = kit.mat('#ffffff');
  return group(
    turn(kit.blob(white, 0.34, 0.2, 0.18, 0.08, 0.36, 0), 0, 0, 0.3),
    // Its yellow head.
    tube(white, [[-0.14, 0.46, 0], [-0.24, 0.64, 0], [-0.24, 0.8, 0]], (share) => 0.13 * (1 - share * 0.25)), // prettier-ignore
    kit.blob(kit.mat('#ffd98a'), 0.15, 0.14, 0.13, -0.25, 0.84, 0),
    kit.rod(kit.mat('#b9cbe0'), at(-0.36, 0.83, 0.02), at(-0.64, 0.78, 0.02), 0.055, 0.008),
    kit.blob(kit.mat('#4b586d'), 0.05, 0.028, 0.03, -0.35, 0.86, 0.075),
    kit.blob(kit.mat('#8fd0ff'), 0.032, 0.034, 0.02, -0.29, 0.88, 0.113),
    kit.blob(kit.mat(DARK, { roughness: 0.2 }), 0.018, 0.02, 0.014, -0.294, 0.88, 0.13),
    turn(kit.blob(white, 0.29, 0.1, 0.06, 0.16, 0.4, 0.15), 0, 0, 0.05),
    turn(kit.blob(kit.mat('#2f3346'), 0.18, 0.055, 0.05, 0.42, 0.36, 0.135), 0, 0, -0.1),
    turn(kit.blob(white, 0.16, 0.05, 0.08, 0.44, 0.26, 0), 0, 0, -0.25),
    ...[-0.02, 0.12].flatMap((x) => [
      kit.rod(kit.mat('#4b586d'), at(x, 0.2, 0.06), at(x - 0.02, 0.04, 0.08), 0.026),
      kit.blob(kit.mat('#4b586d'), 0.085, 0.024, 0.055, x - 0.05, 0.025, 0.1),
    ]),
  );
};

export const penguin: Build = (kit) => {
  const black = kit.mat('#34384c', { roughness: 0.5 });
  const g = group(
    kit.blob(black, 0.27, 0.4, 0.23, 0, 0.45, 0),
    kit.blob(kit.mat(WHITE), 0.2, 0.33, 0.13, 0, 0.4, 0.13),
    kit.blob(black, 0.2, 0.19, 0.18, 0, 0.88, 0.01),
    ...[-1, 1].flatMap((side) => [
      kit.blob(kit.mat('#ffc42e'), 0.06, 0.085, 0.05, side * 0.14, 0.82, 0.1),
      turn(kit.blob(black, 0.07, 0.26, 0.11, side * 0.28, 0.46, 0.02), 0, 0, side * 0.3),
      kit.blob(kit.mat('#f28a35'), 0.1, 0.035, 0.13, side * 0.12, 0.035, 0.13),
      kit.blob(kit.mat(WHITE), 0.042, 0.046, 0.022, side * 0.075, 0.92, 0.168),
      kit.blob(kit.mat(DARK, { roughness: 0.2 }), 0.024, 0.028, 0.018, side * 0.072, 0.92, 0.184),
    ]),
    turn(kit.blob(kit.mat('#f28a35'), 0.045, 0.035, 0.1, 0, 0.855, 0.22), 0.15),
    box(kit.mat('#ffe39a'), 0.2, 0.05, 0.03, [0, 0.7, 0.2], 0.02),
  );
  return moved(g, 0, 0);
};
