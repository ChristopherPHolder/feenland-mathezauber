import { eye, GOLD, INK } from '../figures';
import { DARK_WOOD, PINK, type Scene, WOOD } from './scene';

const crocodile: Scene = (p, move, put) => {
  // Kiki's pond fills the island, between reeds and palms.
  p.patch('#e9dc9e', [0, 0.05, 0.25], 3.3, 2.25);
  p.patch('#35a9cf', [0, 0.062, 0.25], 3.02, 2).patch('#7fdcea', [0, 0.074, 0.3], 2.45, 1.55);
  p.patch('#b9f2f4', [0, 0.086, 0.4], 1.5, 0.9);
  for (const [x, z, r, bloom] of [
    [2.1, 1.1, 0.45, true],
    [-1.95, 1.05, 0.38, false],
    [2.35, 0.1, 0.32, false],
    [-2.35, -0.1, 0.36, true],
  ] as const) {
    p.can('#5cbf5a', [x, 0.12, z], r, 0.05);
    if (bloom)
      p.ball('#ff9cc4', [x, 0.24, z], [0.2, 0.14, 0.2]).ball('#fff0b8', [x, 0.34, z], 0.08);
  }
  const kiki = move('bob', 1.6, 0.06);
  const G = '#62c24c';
  kiki
    .ball(G, [0, 0.62, -0.25], [0.86, 0.72, 0.85])
    .ball('#dcf29a', [0, 0.4, 0.15], [0.6, 0.45, 0.6]);
  kiki.ball(G, [0, 1.35, 0.35], [0.58, 0.3, 0.95], [-0.42, 0, 0]);
  kiki.ball(G, [0, 0.72, 0.62], [0.54, 0.2, 0.85], [0.12, 0, 0]);
  kiki.ball('#ff7fa8', [0, 0.92, 0.6], [0.42, 0.12, 0.68], [-0.08, 0, 0]);
  for (const x of [-0.34, -0.12, 0.12, 0.34]) {
    kiki.cone('#ffffff', [x, 1.32, 1.02 - Math.abs(x) * 0.5], 0.08, 0.2, [Math.PI, 0, 0]);
    kiki.cone('#ffffff', [x, 0.92, 1.18 - Math.abs(x) * 0.5], 0.07, 0.18);
  }
  for (const x of [-0.32, 0.32]) {
    kiki.ball(G, [x, 1.75, -0.12], 0.3);
    eye(kiki, x, 1.8, 0.02, 0.23);
  }
  // The crown she wears when both sides are the same, and her tail in the water.
  for (const [dx, h] of [
    [-0.18, 0.3],
    [0, 0.42],
    [0.18, 0.3],
  ] as const)
    kiki.cone(GOLD, [dx, 2.25, -0.3], 0.11, h);
  for (let bump = 0; bump < 5; bump++)
    kiki.cone(
      '#4aa53a',
      [-0.5 - bump * 0.3, 0.75 - bump * 0.12, -0.75 - bump * 0.05],
      0.15 - bump * 0.015,
      0.32,
    );
  kiki.rod(G, [-0.4, 0.45, -0.7], [-1.95, 0.12, -0.95], 0.36, 0.1);
  kiki.group.scale.setScalar(1.35);
  for (const [x, z, s] of [
    [-2.95, -0.95, 1.1],
    [-0.95, -2, 1.05],
    [1.05, -2.05, 1.15],
    [2.95, -0.85, 1.05],
  ] as const)
    put('reeds', x, z, s * 1.25);
  put('palm', -2.05, -1.85, 1.35);
  put('palm', 2.1, -1.9, 1.35);
};

const beaverBridge: Scene = (p, move, put) => {
  // The river cuts the island in two; Benno's bridge joins it up again.
  const river = [
    [0.7, -3.1],
    [0.2, -1.6],
    [0, 0],
    [0.15, 1.5],
    [-0.2, 3.1],
  ] as const;
  p.band('#efe0ae', river, 2.75, 0.05)
    .band('#3fa9d6', river, 2.35, 0.062)
    .band('#8fdcef', river, 0.5, 0.074);
  for (let log = 0; log < 9; log++)
    p.can(log % 2 ? '#b97d47' : '#a86f3f', [-1.72 + log * 0.43, 0.62, 0.35], 0.215, 1.45, [
      Math.PI / 2,
      0,
      0,
    ]);
  for (const z of [-0.45, 1.15]) {
    for (const x of [-1.85, 0, 1.85]) p.can(DARK_WOOD, [x, 0.75, z], 0.13, 1.5);
    p.rod(WOOD, [-1.95, 1.35, z], [1.95, 1.35, z], 0.08);
  }
  // The ruler every gap is measured with.
  p.box('#ffd95e', [0, 0.95, 1.3], [3.2, 0.32, 0.08]);
  for (let mark = 0; mark < 11; mark++)
    p.box(
      INK,
      [-1.45 + mark * 0.29, mark % 5 ? 1.03 : 0.99, 1.35],
      [0.035, mark % 5 ? 0.13 : 0.22, 0.02],
    );
  p.dome('#8f623a', [-2.35, 0, -1.2], [1.2, 1.25, 0.95]).dome(
    '#3a2a20',
    [-2.1, 0, -0.35],
    [0.3, 0.5, 0.15],
  );
  for (let twig = 0; twig < 8; twig++)
    p.rod(
      twig % 2 ? '#7d4f2b' : '#b98252',
      [-3.4 + twig * 0.3, 0.2, -0.45],
      [-2.75 + twig * 0.13, 1.3, -1.1],
      0.07,
    );
  const beaver = move('bob', 2.4, 0.08);
  beaver
    .ball('#9b6238', [0.75, 1.35, 0.35], [0.56, 0.66, 0.5])
    .ball('#d9a872', [0.75, 1.26, 0.68], [0.37, 0.46, 0.26]);
  beaver
    .ball('#a86c40', [0.75, 2.2, 0.4], [0.51, 0.45, 0.45])
    .ball('#e0b684', [0.75, 2.05, 0.79], [0.3, 0.21, 0.18])
    .ball(INK, [0.75, 2.18, 0.96], 0.09);
  beaver.box('#ffffff', [0.75, 1.86, 0.9], [0.2, 0.2, 0.05]);
  for (const side of [-1, 1]) {
    eye(beaver, 0.75 + side * 0.24, 2.35, 0.72, 0.12);
    beaver.ball('#8a5530', [0.75 + side * 0.38, 2.6, 0.35], 0.14);
  }
  beaver.ball('#6f4526', [1.45, 1, 0.05], [0.6, 0.11, 0.34], [0, 0, 0.35]);
  put('stump', 2.75, 0.55, 1.25);
  put('logs', 2.6, -0.75, 1.35);
  put('stump', -2.95, 0.7, 1.05);
  put('pine', 1.95, -2, 1.15);
};

const suitcase: Scene = (p, move, put) => {
  // Off on a trip: the case lies open by the road, and the balloon is about to go.
  p.band(
    '#b8a58c',
    [
      [-3.8, -1.5],
      [-1.8, -1.75],
      [0.4, -1.55],
      [2.2, -1.85],
      [3.9, -1.3],
    ],
    0.85,
    0.05,
  );
  for (let dash = 0; dash < 6; dash++)
    p.box('#fff6e2', [-3 + dash * 1.15, 0.07, -1.62], [0.45, 0.03, 0.08]);
  const leather = '#a85f3a';
  const trim = '#6b3520';
  const lining = '#ffd9e4';
  p.box(leather, [-0.55, 0.5, 0.65], [3.3, 0.9, 1.65]).box(
    lining,
    [-0.55, 0.94, 0.65],
    [3, 0.06, 1.35],
  );
  p.box(trim, [-0.55, 0.93, 1.45], [3.36, 0.14, 0.1]).box(
    trim,
    [-0.55, 0.93, -0.15],
    [3.36, 0.14, 0.1],
  );
  p.box(leather, [-0.55, 1.85, -0.5], [3.3, 1.75, 0.5], [-0.2, 0, 0]);
  p.box(lining, [-0.55, 1.87, -0.24], [2.96, 1.42, 0.06], [-0.2, 0, 0]);
  p.box(PINK, [-0.55, 1.75, -0.19], [2.96, 0.2, 0.05], [-0.2, 0, 0]);
  for (const side of [-1, 1]) {
    p.box(trim, [-0.55 + side * 0.95, 0.5, 1.49], [0.3, 0.92, 0.06]);
    p.box(GOLD, [-0.55 + side * 0.95, 0.76, 1.55], [0.36, 0.26, 0.08]);
  }
  p.ball('#6cb8f0', [-1.5, 1.05, 0.7], [0.55, 0.28, 0.55]).ball(
    '#ffd45e',
    [-1.4, 1.24, 0.55],
    [0.45, 0.2, 0.42],
  );
  p.ball('#c98a4e', [-0.45, 1.3, 0.5], [0.36, 0.42, 0.32]).ball(
    '#c98a4e',
    [-0.45, 1.92, 0.54],
    [0.38, 0.35, 0.34],
  );
  p.ball('#f0cf9c', [-0.45, 1.84, 0.82], [0.18, 0.14, 0.12]).ball(
    INK,
    [-0.45, 1.9, 0.93],
    [0.07, 0.05, 0.05],
  );
  for (const side of [-1, 1]) {
    p.ball('#c98a4e', [-0.45 + side * 0.3, 2.22, 0.5], 0.15).ball(
      INK,
      [-0.45 + side * 0.14, 2, 0.84],
      0.05,
    );
  }
  const duck = move('bob', 2.6, 0.45);
  duck.ball(GOLD, [0.5, 1.35, 0.7], [0.42, 0.32, 0.36]).ball(GOLD, [0.45, 1.78, 0.82], 0.27);
  duck.cone('#ff8f3a', [0.43, 1.74, 1.12], 0.1, 0.22, [Math.PI / 2, 0, 0]);
  for (const side of [-1, 1]) duck.ball(INK, [0.45 + side * 0.12, 1.86, 1.04], 0.045);
  // The hot-air balloon that sets the pace.
  const balloon = move('bob', 0.9, 0.5);
  ['#ff6f91', '#ffffff', '#5cc8f2', '#ffffff', '#ffc73d'].forEach((c, gore) => {
    const lean = (gore - 2) * 0.36;
    balloon.ball(
      c,
      [2.35 + lean, 3.15, -0.6],
      [0.5, 1.12 - Math.abs(lean) * 0.42, 0.95 - Math.abs(lean) * 0.35],
    );
  });
  for (const side of [-1, 1])
    balloon.rod(DARK_WOOD, [2.35 + side * 0.5, 2.3, -0.6], [2.35 + side * 0.26, 1.35, -0.6], 0.03);
  balloon
    .box('#c98d4d', [2.35, 1.1, -0.6], [0.66, 0.5, 0.55])
    .box('#a86f3f', [2.35, 1.35, -0.6], [0.74, 0.1, 0.63]);
  put('signpost', -2.95, -0.35, 1.3);
  put('luggage', 2.2, 1, 1.25);
};

export const WATER_LANDS: Readonly<Record<string, Scene>> = {
  'compare-crocodile': crocodile,
  'beaver-bridge': beaverBridge,
  'pack-my-suitcase': suitcase,
};
