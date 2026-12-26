import type { Xyz } from '../../shared/archipelago/parts';
import type { SoftParts } from '../../shared/archipelago/soft-parts';
import { type LandTools, scatter } from './duel-land-tools';

/** Smooth stones at both front corners of the floor, so that the ground is never bare. */
function corners(p: SoftParts, color: string, flat = 0.6) {
  for (const [x, z, r] of [
    [-3.6, 0.8, 0.3],
    [3.6, 0.7, 0.34],
    [4.3, 1.4, 0.22],
    [-4.3, 1.5, 0.24],
  ])
    p.ball(color, [x, r * 0.3, z], [r * 1.3, r * flat, r]);
}

/** Acorn's oak wood in autumn: golden trees, toadstools, a swing on a branch, falling leaves. */
export function acorn(land: LandTools) {
  const golds = ['#e8953a', '#f2b84a', '#d9662f', '#c9a23c'];
  land.still('oaks', (p) => {
    p.ball('#d9a04e', [-6, 0, -12], [5.4, 3, 2]).ball('#c98a3e', [5, 0, -12.5], [6, 3.4, 2]);
    for (const [x, z, s, c] of [
      [-4.4, -3.7, 1.15, 0],
      [4.5, -3.9, 1.25, 2],
      [-2.2, -6.6, 1.1, 1],
      [2.1, -7, 1.2, 3],
      [-6.8, -5.6, 1.4, 2],
      [7, -5.8, 1.4, 1],
    ]) {
      p.rod('#7a5334', [x, 0, z], [x + 0.1, 2.1 * s, z], 0.3 * s, 0.2 * s);
      p.rod('#7a5334', [x, 1.5 * s, z], [x - 0.8 * s, 2.3 * s, z], 0.12 * s, 0.08 * s);
      p.ball(golds[c], [x, 3 * s, z], [1.3 * s, 0.95 * s, 1]);
      p.ball(golds[(c + 1) % 4], [x - 0.8 * s, 2.6 * s, z + 0.2], [0.8 * s, 0.6 * s, 0.7]);
      p.ball(golds[(c + 3) % 4], [x + 0.85 * s, 2.7 * s, z + 0.2], [0.8 * s, 0.62 * s, 0.7]);
      p.ball('#4c3324', [x, 1.15 * s, z + 0.25 * s], [0.1 * s, 0.15 * s, 0.05]);
    }
    // Toadstools and heaps of leaves.
    for (const [x, z, s] of [
      [-3.1, -2, 1],
      [-3.5, -1.8, 0.6],
      [3.2, -2, 0.9],
      [3.6, -1.9, 0.55],
    ]) {
      p.can('#fff4e0', [x, 0.2 * s, z], 0.09 * s, 0.4 * s);
      p.dome('#d8402f', [x, 0.38 * s, z], [0.32 * s, 0.24 * s, 0.32 * s]);
      p.ball('#fffaf0', [x + 0.1 * s, 0.56 * s, z + 0.18 * s], 0.05 * s);
      p.ball('#fffaf0', [x - 0.14 * s, 0.52 * s, z + 0.2 * s], 0.045 * s);
    }
    for (let index = 0; index < 34; index++) {
      const side = index % 2 ? 1 : -1;
      p.ball(
        golds[index % 4],
        [side * (2.5 + scatter(index) * 2.8), 0.03, -1.8 + scatter(index, 3) * 3.8],
        [0.13, 0.03, 0.08],
        [0, index, 0],
      );
    }
    p.can('#8a5f3c', [-3.7, 0.2, 0.5], 0.34, 0.4).can('#e6c48a', [-3.7, 0.41, 0.5], 0.28, 0.03);
    p.rod('#6d4a30', [3.35, 3.3, -3.3], [5, 3.6, -3.7], 0.1);
  });
  // An acorn cup hangs from a branch as a swing.
  land.live(
    'swing',
    [3.5, 3.3, -3.2],
    (p) => {
      p.rod('#e6d3a8', [-0.22, 0, 0], [-0.3, -1.7, 0], 0.02);
      p.rod('#e6d3a8', [0.22, 0, 0], [0.3, -1.7, 0], 0.02);
      p.dome('#8a5a34', [0, -1.66, 0], [0.42, 0.34, 0.42], [Math.PI, 0, 0]);
      p.can('#a87444', [0, -1.66, 0], 0.42, 0.07);
    },
    (swing, t) => (swing.rotation.z = Math.sin(t * 1.5) * 0.26),
  );
  for (const [index, color] of ['#e8743b', '#ffc24a'].entries())
    land.swarm(color, 0.055, 14, (leaf, t) => {
      const n = leaf + index * 40;
      const fall = (scatter(n) * 4.6 + t * (0.35 + scatter(n, 4) * 0.25)) % 4.6;
      return [
        -4.8 + scatter(n, 2) * 9.6 + Math.sin(t * 1.3 + n) * 0.45,
        4.6 - fall,
        -3 + scatter(n, 3) * 2.2,
      ];
    });
}

/** Buzzy's flower field: sunflowers that nod, straw hives and bees on their way home. */
export function buzzy(land: LandTools) {
  land.clouds('#ffffff', '#dff2fb', [
    [-5.4, 5.8, -14],
    [5, 6.6, -15],
  ]);
  land.still('flowers', (p) => {
    p.ball('#a6dc6c', [-5.5, 0, -12], [6, 2.4, 2]).ball('#94d05e', [5.4, 0, -12.6], [6.4, 2.9, 2]);
    // Rows of tulips on the hills far away.
    for (let row = 0; row < 3; row++)
      p.band(
        ['#ff8fb0', '#ffd23f', '#b58cf0'][row],
        [
          [-9, -8.4 - row * 0.9],
          [-3, -7.8 - row * 0.9],
          [3, -8.2 - row * 0.9],
          [9, -7.8 - row * 0.9],
        ],
        0.5,
        0.02,
      );
    // Two straw hives on their stands.
    for (const [x, z, s] of [
      [-3.3, -3, 1],
      [3.4, -3.3, 1.2],
    ]) {
      p.block('#a0693c', [x, 0.34 * s, z], [1.25 * s, 0.12, 0.9], undefined, 0.04);
      for (const side of [-0.45, 0.45])
        p.rod('#8a5a34', [x + side * s, 0, z], [x + side * s, 0.34 * s, z], 0.07);
      for (let coil = 0; coil < 5; coil++)
        p.ball(
          coil % 2 ? '#e2ab48' : '#f0c266',
          [x, (0.55 + coil * 0.24) * s, z],
          [(0.6 - coil * coil * 0.027) * s, 0.17 * s, (0.56 - coil * coil * 0.025) * s],
        );
      p.ball('#5c3d22', [x, 0.72 * s, z + 0.53 * s], [0.15 * s, 0.13 * s, 0.07]);
    }
    for (let index = 0; index < 40; index++) {
      const side = index % 2 ? 1 : -1;
      const x = side * (2.6 + scatter(index) * 3);
      const z = -1.7 + scatter(index, 2) * 3.8;
      const petal = ['#ffffff', '#ff9fc4', '#ffd23f', '#a58cf0'][index % 4];
      p.rod('#5aa848', [x, 0, z], [x, 0.26, z], 0.016);
      for (let leaf = 0; leaf < 4; leaf++)
        p.ball(
          petal,
          [
            x + Math.cos(leaf * 1.57 + index) * 0.06,
            0.28 + Math.sin(leaf * 1.57 + index) * 0.06,
            z,
          ],
          0.05,
        );
    }
  });
  const suns: readonly (readonly [number, number, number])[] = [
    [-4.6, -2.7, 1.9],
    [-5.4, -3.4, 2.6],
    [-2.3, -4.4, 2],
    [2.1, -4.6, 2.2],
    [4.8, -2.8, 2],
    [5.6, -3.6, 2.7],
  ];
  suns.forEach(([x, z, tall], index) =>
    land.live(
      `sunflower-${tall}`,
      [x, 0, z],
      (p) => {
        p.rod('#5aa848', [0, 0, 0], [0, tall, 0], 0.07);
        p.ball('#6cbb55', [0.26, tall * 0.45, 0], [0.32, 0.1, 0.14], [0, 0, 0.5]);
        p.ball('#6cbb55', [-0.26, tall * 0.6, 0], [0.32, 0.1, 0.14], [0, 0, -0.5]);
        for (let leaf = 0; leaf < 12; leaf++) {
          const a = (leaf / 12) * Math.PI * 2;
          p.ball(
            leaf % 2 ? '#ffc928' : '#ffdc55',
            [Math.cos(a) * 0.4, tall + Math.sin(a) * 0.4, 0.06],
            [0.2, 0.1, 0.05],
            [0, 0, a],
          );
        }
        p.ball('#7a4a26', [0, tall, 0.1], [0.3, 0.3, 0.1]);
        p.ball('#96602f', [0, tall, 0.16], [0.17, 0.17, 0.07]);
      },
      (flower, t) => (flower.rotation.z = Math.sin(t * 0.9 + index * 1.3) * 0.05),
    ),
  );
  // Bees fly a figure of eight round the hives.
  for (let index = 0; index < 5; index++)
    land.live(
      'bee',
      [0, 2, -2.6],
      (p) => {
        p.ball('#ffc93c', [0, 0, 0], [0.13, 0.1, 0.1]).ball(
          '#4a3728',
          [0.02, 0, 0],
          [0.03, 0.105, 0.105],
        );
        p.ball('#4a3728', [-0.13, 0.01, 0], 0.05);
        for (const z of [-1, 1]) p.ball('#eaf8ff', [0.02, 0.12, z * 0.06], [0.05, 0.08, 0.03]);
      },
      (bee, t) => {
        const a = t * (0.55 + index * 0.07) + index * 1.3;
        const side = index % 2 ? 3.4 : -3.3;
        bee.position.set(
          side + Math.sin(a) * 1.3,
          1.9 + Math.sin(a * 2) * 0.4 + index * 0.12,
          -2.4 + Math.cos(a) * 0.4,
        );
        bee.rotation.y = Math.cos(a) > 0 ? Math.PI : 0;
      },
    );
}

/** Shelly's kitchen garden: rows of lettuce, giant carrots and a pumpkin, a bean tepee. */
export function shelly(land: LandTools) {
  land.clouds('#ffffff', '#e2f0f2', [
    [-4.6, 6, -14],
    [5.6, 5.4, -14],
  ]);
  land.still('beds', (p) => {
    p.ball('#a9cf6a', [-6, 0, -12], [5.6, 2.6, 2]).ball('#9cc65f', [5, 0, -12.6], [6, 2.2, 2]);
    for (let row = 0; row < 3; row++) {
      p.block('#8a5a3c', [0, 0.05, -3.4 - row * 1.35], [13, 0.18, 0.75], undefined, 0.09);
      for (let index = 0; index < 13; index++) {
        const x = -6 + index + (row % 2) * 0.4;
        const z = -3.4 - row * 1.35;
        if (row === 1) {
          // The tops of carrots stick out of the ground.
          p.cone('#ff8f3a', [x, 0.18, z], 0.17, 0.4, [Math.PI, 0, 0]);
          for (const lean of [-0.4, 0, 0.4])
            p.ball('#5fb04a', [x + lean * 0.24, 0.62, z], [0.05, 0.26, 0.05], [0, 0, -lean]);
        } else
          for (let leaf = 0; leaf < 5; leaf++) {
            const a = (leaf / 5) * Math.PI * 2;
            p.ball(
              leaf % 2 ? '#8ed05c' : '#6fba48',
              [x + Math.cos(a) * 0.17, 0.27, z + Math.sin(a) * 0.15],
              [0.17, 0.2, 0.1],
              [0, -a, 0],
            );
          }
      }
    }
    // The pumpkin of the year.
    for (let rib = 0; rib < 7; rib++) {
      const a = (rib / 7) * Math.PI;
      p.ball(
        '#f28c2f',
        [-3.6 + Math.cos(a) * 0.4, 0.62, -2.2 + Math.sin(a) * 0.3],
        [0.42, 0.6, 0.5],
      );
    }
    p.rod('#5a8a3c', [-3.6, 1.1, -2.1], [-3.45, 1.45, -2.1], 0.1);
    p.ball('#6fba48', [-3.05, 1.2, -2.1], [0.34, 0.08, 0.24], [0, 0, -0.3]);
    // Beans climb up a tepee of poles.
    for (let pole = 0; pole < 5; pole++) {
      const a = (pole / 5) * Math.PI * 2 + 0.3;
      const foot: Xyz = [3.8 + Math.cos(a) * 0.75, 0, -2.6 + Math.sin(a) * 0.45];
      p.rod('#b98555', foot, [3.8 - Math.cos(a) * 0.14, 2.9, -2.6], 0.05);
      for (let leaf = 1; leaf < 7; leaf++) {
        const s = leaf / 7.5;
        p.ball(
          leaf % 2 ? '#6fba48' : '#8ed05c',
          [foot[0] + (3.8 - foot[0]) * s + 0.08, 2.9 * s, foot[2] + (-2.6 - foot[2]) * s + 0.06],
          [0.17, 0.13, 0.07],
          [0, 0, leaf],
        );
      }
    }
    // A picket fence along the back.
    for (let post = 0; post < 21; post++) {
      const x = -8 + post * 0.8;
      p.block('#fffaf0', [x, 0.6, -7.6], [0.24, 1.2, 0.1], undefined, 0.04);
      p.cone('#fffaf0', [x, 1.28, -7.6], 0.15, 0.24);
    }
    for (const y of [0.45, 0.9]) p.box('#f2e8d4', [0, y, -7.66], [16.4, 0.12, 0.06]);
    corners(p, '#b0a89c');
  });
  // The watering can tips to and fro over the bed, and drops fall out of its rose.
  land.live(
    'can',
    [-1.9, 2.5, -4],
    (p) => {
      p.can('#5fa8d8', [0, 0, 0], 0.42, 0.62);
      p.ring('#4a8fc0', [0.1, 0.3, 0], 0.32, 0.05, undefined, 0.5);
      p.rod('#5fa8d8', [-0.3, -0.16, 0], [-1, 0.34, 0], 0.08);
      p.can('#4a8fc0', [-1.05, 0.38, 0], 0.17, 0.08, [0, 0, 0.9]);
    },
    (can, t) => {
      can.rotation.z = 0.42 + Math.sin(t * 0.9) * 0.16;
      can.position.y = 2.5 + Math.sin(t * 0.7) * 0.08;
    },
  );
  land.swarm('#a8e0fa', 0.035, 20, (index, t) => {
    const fall = (scatter(index) + t * 1.1) % 1;
    return [
      -2.95 - fall * 0.3 + (scatter(index, 2) - 0.5) * 0.3,
      2.3 - fall * 2,
      -4 + scatter(index, 3) * 0.2,
    ];
  });
  land.live(
    'butterfly',
    [0, 2, -2.4],
    (p) => {
      p.ball('#5c4a3c', [0, 0, 0], [0.03, 0.12, 0.03]);
      for (const side of [-1, 1]) {
        p.ball('#fff0a0', [side * 0.13, 0.05, 0], [0.13, 0.11, 0.02], [0, 0, side * 0.4]);
        p.ball('#ffd23f', [side * 0.1, -0.08, 0], [0.09, 0.08, 0.02]);
      }
    },
    (fly, t) => {
      fly.position.set(1.4 + Math.sin(t * 0.5) * 2.4, 2 + Math.sin(t * 1.7) * 0.35, -2.5);
      fly.scale.x = 0.35 + Math.abs(Math.sin(t * 7)) * 0.65;
    },
  );
}

/** Captain Pinch's beach: palms, a sandcastle with a flag, and a small ship on the waves. */
export function pinch(land: LandTools) {
  land.clouds('#ffffff', '#d6eef8', [
    [-5, 6, -15],
    [5.6, 5.2, -15],
  ]);
  land.still('beach', (p) => {
    p.patch('#2f9fd0', [0, 0.012, -13], 24, 9.4);
    p.patch('#5cc4dc', [0, 0.018, -7.4], 15, 3.6);
    p.patch('#a6e8ea', [0, 0.024, -5.4], 12, 1.4);
    p.patch('#f8e2ac', [0, 0.03, -3.6], 14, 1.9);
    p.ball('#8fcf7a', [-7.5, 0, -15], [3, 1.3, 1]).ball('#f2d79a', [-7.5, 0, -14.6], [3.8, 0.4, 1]);
    // The sandcastle.
    const sand = ['#edc98a', '#f6d9a2'];
    p.block(sand[0], [-3.5, 0.4, -2.5], [1.6, 0.8, 0.9], undefined, 0.08);
    for (const [x, tall] of [
      [-4.25, 1.3],
      [-2.75, 1.3],
      [-3.5, 1.8],
    ]) {
      p.can(sand[1], [x, tall / 2, -2.4], 0.34, tall);
      for (let tooth = 0; tooth < 5; tooth++) {
        const a = (tooth / 5) * Math.PI * 2;
        p.box(
          sand[0],
          [x + Math.cos(a) * 0.25, tall + 0.08, -2.4 + Math.sin(a) * 0.25],
          [0.15, 0.18, 0.15],
        );
      }
    }
    p.ball('#a87a48', [-3.5, 0.24, -2.03], [0.2, 0.34, 0.06]);
    // Bucket and spade.
    p.can('#e0504a', [3.4, 0.24, -1.9], 0.26, 0.46).ring('#fffaf0', [3.4, 0.48, -1.9], 0.24, 0.03);
    p.rod('#3f8fd8', [4, 0, -1.7], [4.2, 0.8, -1.8], 0.05);
    // Shells and starfish.
    p.star('#ff8a5c', [3.6, 0.06, 0.8], 0.26);
    for (let index = 0; index < 12; index++) {
      const side = index % 2 ? 1 : -1;
      p.ball(
        ['#fff4ec', '#ffc4c0', '#e8d0f0'][index % 3],
        [side * (2.7 + scatter(index) * 2.2), 0.05, -1 + scatter(index, 2) * 2.8],
        [0.11, 0.06, 0.09],
        [0, index, 0],
      );
    }
  });
  for (const [index, [x, z, s]] of [
    [4.6, -3.2, 1.05],
    [-5.7, -4, 1.3],
  ].entries())
    land.live(
      `palm-${index}`,
      [x, 0, z],
      (p) => {
        const lean = index ? 0.7 : -0.7;
        for (let part = 0; part < 6; part++)
          p.rod(
            part % 2 ? '#a87a4a' : '#b98a58',
            [lean * (part / 6) ** 1.6, part * 0.5 * s, 0],
            [lean * ((part + 1) / 6) ** 1.6, (part + 1) * 0.5 * s, 0],
            0.19 * s,
            0.14 * s,
          );
        for (let leaf = 0; leaf < 8; leaf++) {
          const a = (leaf / 8) * Math.PI * 2;
          for (let part = 0; part < 3; part++)
            p.ball(
              leaf % 2 ? '#4fae5a' : '#6cc46a',
              [
                lean + Math.cos(a) * (0.4 + part * 0.5) * s,
                (3.1 + 0.16 * part - 0.2 * part * part) * s,
                Math.sin(a) * (0.3 + part * 0.34) * s,
              ],
              [0.4 * s, 0.09, 0.2 * s],
              [0, -a, 0.24 - part * 0.4],
            );
        }
        for (const nut of [-0.16, 0.14]) p.ball('#7a4e2a', [lean + nut, 2.9 * s, 0.18], 0.17 * s);
      },
      (palm, t) => (palm.rotation.z = Math.sin(t * 0.8 + index * 2) * 0.025),
    );
  land.live(
    'flag',
    [-3.5, 1.8, -2.4],
    (p) => {
      p.rod('#8a5a34', [0, 0, 0], [0, 0.8, 0], 0.03);
      p.slab(
        '#e0504a',
        [
          [0, 0.8],
          [0.55, 0.62],
          [0, 0.42],
        ],
        0.05,
        [0, 0, 0],
      );
    },
    (flag, t) => (flag.rotation.y = Math.sin(t * 2.2) * 0.35),
  );
  land.live(
    'ship',
    [0.8, 0.25, -10],
    (p) => {
      p.slab(
        '#a0603a',
        [
          [-1.3, 0.5],
          [1.4, 0.5],
          [0.95, -0.2],
          [-0.9, -0.2],
        ],
        0.7,
        [0, 0, 0],
      );
      p.box('#ffd23f', [0.05, 0.46, 0.38], [2.5, 0.1, 0.05]);
      p.rod('#7a4a2c', [0, 0.4, 0], [0, 3, 0], 0.07);
      p.slab(
        '#fffaf0',
        [
          [-0.8, 0.9],
          [0.8, 0.9],
          [0.6, 2.5],
          [-0.6, 2.5],
        ],
        0.08,
        [0, 0, 0.1],
      );
      p.box('#e0504a', [0, 1.7, 0.17], [1.3, 0.28, 0.05]);
      p.slab(
        '#e0504a',
        [
          [0, 3],
          [0.6, 2.86],
          [0, 2.7],
        ],
        0.05,
        [0, 0, 0],
      );
    },
    (ship, t) => {
      ship.position.x = 0.8 + Math.sin(t * 0.16) * 2;
      ship.position.y = 0.25 + Math.sin(t * 1.1) * 0.08;
      ship.rotation.z = Math.sin(t * 0.9) * 0.06;
    },
  );
  // A wave runs up the sand and back.
  land.live(
    'wave',
    [0, 0.034, -4.7],
    (p) => {
      p.band(
        '#ffffff',
        [
          [-12, 0],
          [-6, 0.24],
          [-2, 0],
          [2, 0.26],
          [6, 0],
          [12, 0.24],
        ],
        0.16,
        0,
      );
      p.band(
        '#c8f2f0',
        [
          [-12, -0.4],
          [-6, -0.2],
          [-2, -0.42],
          [2, -0.2],
          [6, -0.4],
          [12, -0.2],
        ],
        0.5,
        -0.004,
      );
    },
    (wave, t) => (wave.position.z = -4.6 + Math.sin(t * 0.8) * 0.45),
  );
}

/** Inky's sea bed: corals, seaweed, an old anchor, a treasure chest, fish and bubbles. */
export function inky(land: LandTools) {
  land.still('sea-bed', (p) => {
    p.ball('#2f86a0', [-6, 0, -11], [5, 3.4, 2]).ball('#3a94a8', [5.4, 0, -12], [6, 2.8, 2]);
    const corals = ['#ff7f8f', '#ffb04a', '#c86ad8', '#ff9fc0'];
    for (const [x, z, s, c] of [
      [-3.3, -2.7, 1, 0],
      [-5, -3.6, 1.5, 2],
      [3.5, -2.8, 1.1, 1],
      [5.2, -3.8, 1.6, 3],
      [-1.9, -5.4, 1.2, 1],
      [2, -5.8, 1.2, 0],
    ])
      // Each coral is a small tree of round-ended twigs.
      for (let twig = 0; twig < 5; twig++) {
        const lean = (twig - 2) * 0.34;
        const tall = (1.5 - Math.abs(twig - 2) * 0.3) * s;
        const top: Xyz = [x + Math.sin(lean) * tall, Math.cos(lean) * tall, z];
        p.rod(corals[c], [x, 0, z], top, 0.13 * s, 0.1 * s);
        p.ball(corals[c], top, 0.15 * s);
        const half: Xyz = [x + Math.sin(lean) * tall * 0.55, Math.cos(lean) * tall * 0.55, z];
        const out: Xyz = [half[0] + 0.28 * s, half[1] + 0.3 * s, z + 0.1];
        p.rod(corals[c], half, out, 0.09 * s);
        p.ball(corals[c], out, 0.1 * s);
      }
    // The anchor leans against a rock.
    p.ball('#5f8a94', [-3.9, 0.3, -1.8], [0.7, 0.5, 0.45]);
    p.rod('#4a5668', [-3.7, 0.2, -1.4], [-3.3, 1.9, -1.8], 0.08);
    p.rod('#4a5668', [-3.75, 1.5, -1.7], [-2.95, 1.66, -1.7], 0.06);
    p.ring('#4a5668', [-3.25, 2.05, -1.8], 0.16, 0.045);
    p.ring('#4a5668', [-3.62, 0.62, -1.4], 0.52, 0.08, [0, 0, Math.PI + 0.24], 0.5);
    // A chest full of gold.
    p.block('#8a5530', [3.7, 0.3, -1.8], [1, 0.55, 0.62], [0, -0.3, 0], 0.06);
    p.block('#a0683c', [3.78, 0.86, -2.14], [1, 0.16, 0.62], [-1, -0.3, 0], 0.06);
    for (let coin = 0; coin < 9; coin++)
      p.ball(
        '#ffd23f',
        [3.4 + scatter(coin) * 0.62, 0.6, -1.95 + scatter(coin, 2) * 0.34],
        [0.13, 0.08, 0.13],
      );
    p.star('#ff8a5c', [-2.9, 0.07, 0.9], 0.24);
    corners(p, '#7fa8a4');
  });
  for (let index = 0; index < 9; index++) {
    const side = index % 2 ? 1 : -1;
    const x = side * (2.4 + scatter(index, 5) * 3.6);
    land.live(
      `weed-${index % 3}`,
      [x, 0, -4.2 - scatter(index, 6) * 1.6],
      (p) => {
        const tall = 1.8 + (index % 3) * 0.7;
        for (let part = 0; part < 7; part++)
          p.ball(
            part % 2 ? '#3fae7a' : '#58c48a',
            [Math.sin(part * 0.9) * 0.13, (part + 0.5) * (tall / 7), 0],
            [0.15, tall / 10, 0.06],
            [0, 0, Math.cos(part * 0.9) * 0.4],
          );
      },
      (weed, t) => (weed.rotation.z = Math.sin(t * 0.9 + index) * 0.13),
    );
  }
  for (let index = 0; index < 6; index++)
    land.live(
      `fish-${index % 3}`,
      [0, 2, -5],
      (p) => {
        const color = ['#ffb03a', '#ff7f9f', '#ffe45e'][index % 3];
        p.ball(color, [0, 0, 0], [0.32, 0.22, 0.1]);
        p.slab(
          color,
          [
            [0.2, 0],
            [0.52, 0.24],
            [0.52, -0.24],
          ],
          0.06,
          [0, 0, 0],
        );
        p.box('#fffaf0', [0, 0, 0.09], [0.07, 0.36, 0.03]);
        p.ball('#23305c', [-0.2, 0.05, 0.08], 0.035);
      },
      (fish, t) => {
        const way = index % 2 ? 1 : -1;
        const along = (t * (0.4 + scatter(index) * 0.3) + scatter(index, 2) * 14) % 14;
        fish.position.set(
          way * (along - 7),
          1.7 + scatter(index, 3) * 2.4 + Math.sin(t * 1.4 + index) * 0.14,
          -4.4 - scatter(index, 4) * 2.4,
        );
        fish.rotation.y = way > 0 ? Math.PI : 0;
      },
    );
  land.swarm('#e8fffa', 0.05, 30, (index, t) => {
    const rise = (scatter(index) * 5 + t * (0.5 + scatter(index, 4) * 0.5)) % 5;
    return [
      -4.8 + scatter(index, 2) * 9.6 + Math.sin(t * 1.8 + index) * 0.12,
      rise,
      -3.4 + scatter(index, 3) * 2.2,
    ];
  });
}

/** Prickle's desert: red table mountains, tall cacti, bones of a wagon and a rolling bush. */
export function prickle(land: LandTools) {
  land.still('desert', (p) => {
    const rock = ['#c8603c', '#d9784a', '#b85034', '#e89060'];
    for (const [x, z, wide, tall] of [
      [-6.4, -11, 4.4, 4.4],
      [-2.4, -13, 2.4, 3],
      [6, -11.6, 4.8, 3.8],
      [2.6, -13.4, 1.4, 4.6],
    ])
      for (let layer = 0; layer < 4; layer++)
        p.block(
          rock[layer],
          [x, (layer + 0.5) * (tall / 4), z],
          [wide * (1.08 - layer * 0.05 + (layer % 2) * 0.05), tall / 4 + 0.05, 2],
          undefined,
          0.18,
        );
    p.ball('#ecb878', [-5, -0.3, -6.6], [5, 1, 1.6]).ball(
      '#e4ac6a',
      [5, -0.3, -7],
      [5.4, 1.2, 1.6],
    );
    for (const [x, z, s] of [
      [-3.5, -2.7, 1],
      [4.4, -3.2, 1.35],
      [-5.6, -4.4, 1.5],
      [2.6, -5.2, 0.9],
    ]) {
      p.rod('#4f9a58', [x, 0, z], [x, 2.1 * s, z], 0.27 * s);
      p.ball('#4f9a58', [x, 2.1 * s, z], 0.27 * s);
      for (const side of [-1, 1]) {
        const up = side > 0 ? 0.8 : 1.15;
        p.rod('#5cab64', [x, up * s, z], [x + side * 0.62 * s, up * s, z], 0.16 * s);
        p.ball('#5cab64', [x + side * 0.62 * s, up * s, z], 0.16 * s);
        p.rod(
          '#5cab64',
          [x + side * 0.62 * s, up * s, z],
          [x + side * 0.62 * s, (up + 0.62) * s, z],
          0.16 * s,
        );
        p.ball('#ff7fa8', [x + side * 0.62 * s, (up + 0.72) * s, z], 0.17 * s);
      }
      for (let line = 0; line < 5; line++)
        p.ball(
          '#e4f2c0',
          [x + (line % 2 ? 0.1 : -0.1) * s, (0.4 + line * 0.36) * s, z + 0.26 * s],
          0.03 * s,
        );
    }
    // An old wagon wheel half buried in the sand.
    p.ring('#8a5a34', [3.3, 0.32, -1.9], 0.62, 0.08, [0, -0.3, 0.2]);
    for (let spoke = 0; spoke < 4; spoke++) {
      const a = (spoke / 4) * Math.PI + 0.2;
      p.rod(
        '#a06d42',
        [3.3 - Math.cos(a) * 0.6, 0.32 - Math.sin(a) * 0.6, -1.9],
        [3.3 + Math.cos(a) * 0.6, 0.32 + Math.sin(a) * 0.6, -1.9],
        0.045,
      );
    }
    corners(p, '#c8784c', 0.8);
  });
  land.shine('desert-sun', (p) => p.ball('#fff0b0', [-1, 4.6, -20], 1.3));
  // The bush rolls across the whole desert and comes back round.
  land.live(
    'tumbleweed',
    [0, 0.5, -2.8],
    (p) => {
      for (let loop = 0; loop < 7; loop++)
        p.ring(loop % 2 ? '#b08a50' : '#97713c', [0, 0, 0], 0.42 - (loop % 3) * 0.05, 0.03, [
          loop * 0.9,
          loop * 1.4,
          0,
        ]);
    },
    (bush, t) => {
      const along = (t * 1.1 + 5) % 13;
      bush.position.set(along - 6.5, 0.46 + Math.abs(Math.sin(t * 3)) * 0.3, -2.8);
      bush.rotation.z = -t * 2.6;
    },
  );
  land.live(
    'vulture',
    [0, 5, -11],
    (p) => {
      p.ball('#5c3f3c', [0, 0, 0], [0.24, 0.1, 0.12]);
      for (const side of [-1, 1])
        p.ball('#5c3f3c', [side * 0.5, 0.12, 0], [0.5, 0.05, 0.16], [0, 0, side * 0.3]);
    },
    (bird, t) =>
      bird.position.set(1.5 + Math.cos(t * 0.35) * 3.4, 5 + Math.sin(t * 0.7) * 0.3, -11),
  );
  land.swarm('#f8dcae', 0.024, 26, (index, t) => [
    ((scatter(index) * 11 + t * (0.8 + scatter(index, 4))) % 11) - 5.5,
    0.15 + scatter(index, 2) * 1.1 + Math.sin(t * 2 + index) * 0.08,
    -3 + scatter(index, 3) * 3,
  ]);
}
