import type { Xyz } from '../../shared/archipelago/parts';
import type { SoftParts } from '../../shared/archipelago/soft-parts';
import { type LandTools, scatter } from './duel-land-tools';

/** A cogwheel facing the camera. */
function cog(p: SoftParts, color: string, hub: string, r: number, teeth: number) {
  p.can(color, [0, 0, 0], r, 0.2, [Math.PI / 2, 0, 0]);
  for (let tooth = 0; tooth < teeth; tooth++) {
    const a = (tooth / teeth) * Math.PI * 2;
    p.box(
      color,
      [Math.cos(a) * r * 1.06, Math.sin(a) * r * 1.06, 0],
      [r * 0.3, r * 0.26, 0.2],
      [0, 0, a],
    );
  }
  p.ring(hub, [0, 0, 0.1], r * 0.66, r * 0.07);
  p.can(hub, [0, 0, 0.06], r * 0.24, 0.2, [Math.PI / 2, 0, 0]);
  for (let hole = 0; hole < 4; hole++) {
    const a = (hole / 4) * Math.PI * 2 + 0.4;
    p.ball(hub, [Math.cos(a) * r * 0.44, Math.sin(a) * r * 0.44, 0.1], [r * 0.1, r * 0.1, 0.03]);
  }
}

/** Clank's toy workshop: shelves with toys, big cogs that turn together, a train that drives by. */
export function clank(land: LandTools) {
  land.still('workshop', (p) => {
    p.block('#e8b478', [0, 3.6, -7.4], [18, 7.4, 0.4]);
    for (let board = 0; board < 12; board++)
      p.box('#d9a062', [-8.4 + board * 1.53, 3.6, -7.18], [0.06, 7.4, 0.04]);
    // Shelves full of building blocks, drums and rockets.
    for (const side of [-1, 1])
      for (const y of [1.2, 2.7]) {
        p.block('#8a5530', [side * 4.9, y, -6.4], [4.4, 0.16, 1], undefined, 0.05);
        for (let toy = 0; toy < 5; toy++) {
          const x = side * 4.9 - 1.7 + toy * 0.85;
          const color = ['#e0605a', '#5f9fd8', '#ffd23f', '#6cc48a', '#b58cf0'][
            (toy + (y > 2 ? 2 : 0)) % 5
          ];
          if (toy % 3 === 0)
            p.block(color, [x, y + 0.36, -6.3], [0.56, 0.56, 0.56], [0, toy, 0], 0.06);
          else if (toy % 3 === 1) {
            p.can(color, [x, y + 0.3, -6.3], 0.3, 0.42);
            p.can('#fff4e0', [x, y + 0.53, -6.3], 0.31, 0.06).can(
              '#fff4e0',
              [x, y + 0.1, -6.3],
              0.31,
              0.06,
            );
          } else {
            p.can(color, [x, y + 0.42, -6.3], 0.17, 0.6).cone(
              '#fff4e0',
              [x, y + 0.88, -6.3],
              0.18,
              0.34,
            );
            for (const fin of [-1, 1])
              p.cone('#e0605a', [x + fin * 0.17, y + 0.2, -6.3], 0.1, 0.26);
          }
        }
      }
    // A window with the evening behind it.
    p.block('#8a5530', [0, 3.5, -7.12], [2.5, 2.5, 0.2], undefined, 0.08);
    p.block('#ffe9a8', [0, 3.5, -7.02], [2.1, 2.1, 0.12]);
    p.box('#8a5530', [0, 3.5, -6.92], [0.12, 2.1, 0.08]).box(
      '#8a5530',
      [0, 3.5, -6.92],
      [2.1, 0.12, 0.08],
    );
    // Rails for the toy train, and blocks on the floor.
    for (const z of [-2.66, -2.24]) p.rod('#7c6a5c', [-9, 0.06, z], [9, 0.06, z], 0.03);
    for (let index = 0; index < 24; index++)
      p.box('#8a5f3c', [-8 + index * 0.7, 0.03, -2.45], [0.14, 0.05, 0.62]);
    for (const [x, z, color, turn] of [
      [-3.6, 0.7, '#e0605a', 0.4],
      [-4.2, 1.1, '#5f9fd8', 1.1],
      [3.7, 0.7, '#6cc48a', 0.3],
      [4.4, 1.2, '#ffd23f', 0.9],
    ] as const)
      p.block(color, [x, 0.24, z], [0.48, 0.48, 0.48], [0, turn, 0], 0.06);
  });
  // Neighbours turn against each other, the bigger one slower.
  for (const [index, [x, y, r, teeth, color, hub]] of (
    [
      [-1.05, 1.7, 0.78, 13, '#f2a53a', '#c97f22'],
      [0.5, 1.98, 0.6, 10, '#9fb2c0', '#6f8494'],
      [1.9, 1.62, 0.7, 12, '#6fb0a8', '#4a8a84'],
      [-2.36, 2.1, 0.5, 9, '#e07a5a', '#b4553a'],
    ] as const
  ).entries())
    land.live(
      `cog-${index}`,
      [x, y, -6.9],
      (p) => cog(p, color, hub, r, teeth),
      (wheel, t) => (wheel.rotation.z = (index % 2 ? 1 : -1) * t * (0.55 / r)),
    );
  land.live(
    'train',
    [0, 0, -2.45],
    (p) => {
      p.block('#e0504a', [0, 0.36, 0], [0.9, 0.34, 0.42], undefined, 0.06);
      p.can('#e0504a', [0.2, 0.52, 0], 0.2, 0.62, [0, 0, Math.PI / 2]);
      p.block('#3f7fd0', [-0.32, 0.72, 0], [0.42, 0.5, 0.46], undefined, 0.05);
      p.block('#ffd23f', [-0.32, 1, 0], [0.54, 0.09, 0.56], undefined, 0.04);
      p.can('#4c4452', [0.34, 0.82, 0], 0.08, 0.32);
      for (const car of [-1.15, -2.1]) {
        p.block(
          car < -2 ? '#6cc48a' : '#ffd23f',
          [car, 0.38, 0],
          [0.78, 0.36, 0.42],
          undefined,
          0.05,
        );
        p.ball(car < -2 ? '#e0605a' : '#5f9fd8', [car - 0.14, 0.64, 0], 0.17);
        p.ball('#b58cf0', [car + 0.18, 0.62, 0], 0.15);
      }
      for (const x of [0.3, -0.25, -0.95, -1.35, -1.9, -2.3])
        p.can('#4c4452', [x, 0.16, 0.22], 0.13, 0.07, [Math.PI / 2, 0, 0]);
    },
    (train, t) => (train.position.x = ((t * 0.9 + 6) % 16) - 7),
  );
}

/** Flicker's lantern house: a crooked old manor with friendly pumpkins, bats and a full moon. */
export function flicker(land: LandTools) {
  land.still('manor', (p) => {
    p.ball('#4a4468', [-6, 0, -12], [5.4, 2.6, 2]).ball('#554e76', [5.6, 0, -12.6], [6, 3, 2]);
    // The manor stands a little crooked.
    p.block('#6d5a8e', [0, 1.6, -6.6], [3.2, 3.2, 1.6], [0, 0, 0.02], 0.06);
    p.block('#7a669c', [-2.3, 2.1, -6.8], [1.5, 4.2, 1.4], [0, 0, -0.03], 0.06);
    p.cone('#3a2f5c', [-2.3, 5.1, -6.8], 1.25, 2, [0, 0, -0.06]);
    p.slab(
      '#3a2f5c',
      [
        [-2, 0],
        [2, 0],
        [0.2, 1.7],
      ],
      1.9,
      [0.1, 3.1, -6.6],
    );
    p.block('#5a4a7a', [1.1, 4.4, -6.7], [0.42, 1.2, 0.5], [0, 0, 0.08]);
    p.ball('#4c3324', [0.1, 0.8, -5.82], [0.42, 0.84, 0.08]);
    p.box('#8a7a9a', [0.1, 0.06, -5.3], [1.4, 0.12, 0.9]);
    p.band(
      '#a08ea8',
      [
        [0.1, -5],
        [-0.2, -3.6],
        [0.2, -2],
      ],
      0.9,
      0.014,
    );
    // Bare trees reach over the fence.
    for (const [x, z, s] of [
      [-4.9, -3.8, 1.2],
      [5, -4, 1.3],
    ]) {
      p.rod('#3f3350', [x, 0, z], [x * 0.98, 1.9 * s, z], 0.2 * s, 0.13 * s);
      for (const [dx, up, from] of [
        [-0.9, 3, 1.7],
        [0.9, 2.9, 1.5],
        [-0.3, 3.3, 1.9],
        [0.35, 3.4, 1.9],
      ])
        p.rod('#3f3350', [x * 0.98, from * s, z], [x + dx * s, up * s, z], 0.1 * s, 0.05 * s);
    }
    for (let bar = 0; bar < 22; bar++) {
      const x = -7 + bar * 0.67;
      if (Math.abs(x) < 0.8) continue;
      p.rod('#2f284a', [x, 0, -4.7], [x, 0.95, -4.7], 0.035);
      p.cone('#2f284a', [x, 1.05, -4.7], 0.07, 0.2);
    }
    for (const side of [-1, 1])
      p.rod('#2f284a', [side * 0.95, 0.7, -4.7], [side * 7, 0.7, -4.7], 0.03);
    // Pumpkins on both sides of the floor.
    for (const [x, z, s] of PUMPKINS) {
      for (let rib = 0; rib < 6; rib++) {
        const a = (rib / 6) * Math.PI * 2;
        p.ball(
          '#f08a2f',
          [x + Math.cos(a) * 0.17 * s, 0.32 * s, z + Math.sin(a) * 0.15 * s],
          [0.24 * s, 0.32 * s, 0.24 * s],
        );
      }
      p.rod('#5a7a3c', [x, 0.56 * s, z], [x + 0.06, 0.8 * s, z], 0.05 * s);
    }
  });
  land.shine('manor-lights', (p) => {
    p.ball('#fff0c4', [3.6, 6, -16], 1.25);
    for (const [x, y, z] of [
      [-0.9, 2.2, -5.78],
      [1, 2.25, -5.78],
      [-2.3, 3.2, -6.08],
      [-2.3, 1.7, -6.06],
    ]) {
      p.ball('#ffd36b', [x, y, z], [0.28, 0.4, 0.05]);
    }
    // The pumpkins smile.
    for (const [x, z, s] of PUMPKINS) {
      for (const side of [-1, 1])
        p.ball(
          '#fff0a0',
          [x + side * 0.13 * s, 0.42 * s, z + 0.37 * s],
          [0.06 * s, 0.07 * s, 0.03],
        );
      p.ball('#fff0a0', [x, 0.24 * s, z + 0.38 * s], [0.16 * s, 0.05 * s, 0.03]);
    }
    for (let index = 0; index < 26; index++)
      p.ball(
        '#fff6e0',
        [-10 + scatter(index) * 20, 3.6 + scatter(index, 2) * 6, -17],
        0.03 + scatter(index, 3) * 0.04,
      );
  });
  for (let index = 0; index < 5; index++)
    land.live(
      'bat',
      [0, 4, -6],
      (p) => {
        p.ball('#33284f', [0, 0, 0], [0.12, 0.15, 0.1]);
        for (const side of [-1, 1]) {
          p.cone('#33284f', [side * 0.06, 0.17, 0], 0.045, 0.12);
          p.slab(
            '#4a3a70',
            [
              [0, 0.06],
              [side * 0.3, 0.2],
              [side * 0.58, 0.04],
              [side * 0.4, -0.02],
              [side * 0.3, -0.12],
              [side * 0.18, -0.03],
              [0, -0.08],
            ],
            0.03,
            [side * 0.06, 0, 0],
            undefined,
            0.005,
          );
        }
      },
      (bat, t) => {
        const a = t * (0.4 + index * 0.05) + index * 1.26;
        bat.position.set(
          Math.cos(a) * (2.6 + index * 0.4),
          3.7 + Math.sin(a * 2 + index) * 0.6,
          -5 + Math.sin(a) * 0.8,
        );
        bat.scale.x = 0.45 + Math.abs(Math.sin(t * 8 + index)) * 0.55;
      },
    );
  // Three kind ghosts look over the fence.
  for (const [index, x] of [-3.6, 3.1, 5.9].entries())
    land.live(
      'ghost',
      [x, 1.2, -5.4],
      (p) => {
        p.ball('#f4f0ff', [0, 0.5, 0], [0.42, 0.44, 0.3]).can('#f4f0ff', [0, 0.1, 0], 0.4, 0.8);
        for (const hem of [-0.26, 0, 0.26]) p.ball('#f4f0ff', [hem, -0.3, 0.05], [0.15, 0.18, 0.2]);
        for (const side of [-0.14, 0.14])
          p.ball('#33284f', [side, 0.54, 0.38], [0.055, 0.08, 0.03]);
        p.ball('#33284f', [0, 0.32, 0.4], [0.07, 0.05, 0.03]);
      },
      (ghost, t) => {
        ghost.position.y = 1.2 + Math.sin(t * 0.9 + index * 2) * 0.35;
        ghost.position.x = x + Math.sin(t * 0.4 + index) * 0.3;
      },
    );
  land.swarm('#ffc86b', 0.03, 16, (index, t) => [
    -4.4 + scatter(index) * 8.8 + Math.sin(t * 0.7 + index * 2) * 0.4,
    0.5 + scatter(index, 2) * 2.4 + Math.sin(t * 1.1 + index) * 0.25,
    -3 + scatter(index, 3) * 1.6,
  ]);
}

const PUMPKINS: readonly (readonly [number, number, number])[] = [
  [-3.3, -2, 1.2],
  [-4.1, -1.7, 0.8],
  [3.3, -2.1, 1.3],
  [4.2, -1.8, 0.85],
  [-3.7, 0.9, 0.7],
  [3.9, 0.9, 0.75],
];

/** Gumdrop's candy land: lollipop trees, a gingerbread house, cream hills and a rain of sugar. */
export function gumdrop(land: LandTools) {
  land.clouds('#fff4fa', '#ffc0de', [
    [-5.2, 5.4, -13],
    [0.6, 6.9, -14.5],
    [5.6, 5.6, -13.6],
  ]);
  land.still('candy', (p) => {
    for (const [x, z, r, h, color, top] of [
      [-6, -11.4, 4.4, 3.4, '#ffb0d4', '#fff6ee'],
      [0.4, -13, 4.4, 2.2, '#c6b0f4', '#fff6ee'],
      [6, -12, 4.8, 3.8, '#8fdccb', '#fff6ee'],
    ] as const) {
      p.ball(color, [x, 0, z], [r, h, 1.7]);
      p.ball(top, [x, h * 0.72, z + 0.3], [r * 0.6, h * 0.34, 1.4]);
    }
    p.band(
      '#8a5236',
      [
        [-14, -4.8],
        [-6, -4.2],
        [0, -4.9],
        [6, -4.2],
        [14, -4.8],
      ],
      1,
      0.016,
    );
    p.band(
      '#a8683f',
      [
        [-14, -4.9],
        [-6, -4.3],
        [0, -5],
        [6, -4.3],
        [14, -4.9],
      ],
      0.34,
      0.022,
    );
    // The gingerbread house.
    p.block('#b9713e', [3.7, 0.9, -3.4], [2, 1.8, 1.2], undefined, 0.08);
    p.slab(
      '#8a4a28',
      [
        [-1.3, 0],
        [1.3, 0],
        [0, 1.3],
      ],
      1.5,
      [3.7, 1.75, -3.4],
    );
    for (let drop = 0; drop < 7; drop++) {
      const s = drop / 6;
      const x = 3.7 - 1.3 + s * 2.6;
      p.ball('#fffaf4', [x, 1.8 + (1 - Math.abs(s - 0.5) * 2) * 1.2, -2.62], [0.24, 0.16, 0.12]);
      p.ball(
        ['#ff6f91', '#6fd0e8', '#ffd23f'][drop % 3],
        [x, 2 + (1 - Math.abs(s - 0.5) * 2) * 1.2, -2.6],
        0.1,
      );
    }
    p.ball('#ff8cc0', [3.7, 0.5, -2.78], [0.32, 0.62, 0.06]).ball(
      '#fffaf4',
      [3.9, 0.5, -2.7],
      0.05,
    );
    for (const x of [3.05, 4.35]) p.block('#fff2a8', [x, 1.1, -2.78], [0.36, 0.36, 0.06]);
    // Candy canes.
    for (const [x, z, flip] of [
      [-3, -2.3, 1],
      [-4.7, -3.1, -1],
      [2.2, -2.5, -1],
    ]) {
      for (let part = 0; part < 8; part++)
        p.can(part % 2 ? '#e8415c' : '#fffaf4', [x, 0.11 + part * 0.22, z], 0.11, 0.23);
      for (let part = 0; part < 6; part++) {
        const a = Math.PI - (part + 0.5) * (Math.PI / 6);
        p.ball(
          part % 2 ? '#e8415c' : '#fffaf4',
          [x + flip * (0.27 + Math.cos(a) * 0.27), 1.78 + Math.sin(a) * 0.27, z],
          0.12,
        );
      }
    }
    for (let index = 0; index < 26; index++) {
      const side = index % 2 ? 1 : -1;
      const color = ['#ff6f91', '#ffd23f', '#6fd0e8', '#b58cf0'][index % 4];
      p.dome(
        color,
        [side * (2.6 + scatter(index) * 2.6), 0, -1.6 + scatter(index, 2) * 3.4],
        0.12 + scatter(index, 3) * 0.1,
      );
    }
  });
  const pops: readonly (readonly [number, number, number, string])[] = [
    [-3.9, -3.7, 2.5, '#ff6f91'],
    [-5.7, -4.6, 3.3, '#6fd0e8'],
    [-2.1, -5.8, 2.3, '#ffb84a'],
    [1.7, -5.8, 2.5, '#b58cf0'],
    [5.9, -4.4, 3.4, '#ff8cc0'],
  ];
  pops.forEach(([x, z, tall, color], index) =>
    land.live(
      `pop-${index}`,
      [x, 0, z],
      (p) => {
        p.rod('#fffaf4', [0, 0, 0], [0, tall, 0], 0.08);
        p.can(color, [0, tall, 0], tall * 0.3, 0.2, [Math.PI / 2, 0, 0]);
        // The swirl: beads along a spiral.
        for (let bead = 0; bead < 26; bead++) {
          const a = bead * 0.52;
          const out = (bead / 26) * tall * 0.27;
          p.ball(
            '#fffaf4',
            [Math.cos(a) * out, tall + Math.sin(a) * out, 0.11],
            [0.07, 0.07, 0.03],
          );
        }
        p.ball(color, [0.2, tall * 0.62, 0.05], [0.18, 0.1, 0.05], [0, 0, 0.5]);
        p.ball(color, [-0.2, tall * 0.62, 0.05], [0.18, 0.1, 0.05], [0, 0, -0.5]);
      },
      (pop, t) => (pop.rotation.z = Math.sin(t * 1.1 + index * 1.4) * 0.05),
    ),
  );
  for (const [index, color] of ['#ff6f91', '#6fd0e8', '#ffd23f'].entries())
    land.swarm(color, 0.035, 10, (sugar, t) => {
      const n = sugar + index * 30;
      const fall = (scatter(n) * 4.6 + t * 0.5) % 4.6;
      return [-4.8 + scatter(n, 2) * 9.6, 4.6 - fall, -3 + scatter(n, 3) * 2];
    });
}

/** Dash's launch pad on a small moon: a rocket, craters, ringed planets and shooting stars. */
export function dash(land: LandTools) {
  land.still('moon', (p) => {
    p.ball('#7c80b8', [-6.4, -0.4, -8], [4.6, 1.8, 2]).ball(
      '#868ac0',
      [6, -0.5, -8.6],
      [5.4, 2.1, 2],
    );
    for (const [x, z, r] of [
      [-3.9, -2.2, 0.8],
      [4.3, -2.4, 0.95],
      [-5.3, -0.4, 0.6],
      [5.2, -0.2, 0.55],
      [0.8, -4.2, 0.8],
      [-1.9, -5.4, 0.7],
    ]) {
      p.patch('#6d71a8', [x, 0.02, z], r * 0.8, r * 0.44);
      p.ring('#a5a9d8', [x, 0.02, z], r * 0.86, r * 0.12, [Math.PI / 2, 0, 0]);
    }
    // The rocket on its pad.
    p.can('#565a90', [3.5, 0.12, -4], 1.15, 0.24);
    p.can('#f6f4ff', [3.5, 1.7, -4], 0.56, 2.1).cone('#ff6f6a', [3.5, 3.25, -4], 0.57, 1.05);
    p.ball('#f6f4ff', [3.5, 0.75, -4], [0.56, 0.42, 0.56]);
    p.can('#ff6f6a', [3.5, 1, -4], 0.575, 0.2);
    p.ball('#4f5a90', [3.5, 2.15, -3.5], [0.31, 0.31, 0.12]).ball(
      '#8fe0f4',
      [3.5, 2.15, -3.43],
      [0.23, 0.23, 0.1],
    );
    for (const side of [-1, 1])
      p.slab(
        '#ff6f6a',
        [
          [0, 1.05],
          [0, 0.35],
          [side * 0.62, -0.2],
          [side * 0.62, 0.35],
        ],
        0.12,
        [3.5 + side * 0.5, 0.4, -4],
      );
    // A small dish that listens, and a flag.
    p.rod('#b8bce4', [-3.4, 0, -2.9], [-3.4, 1, -2.9], 0.07);
    p.dome('#e4e6fa', [-3.4, 1.3, -2.9], [0.62, 0.34, 0.62], [2.3, 0, 0.5]);
    p.rod('#ff6f6a', [-3.4, 1.2, -2.8], [-3.1, 1.75, -2.35], 0.025).ball(
      '#ff6f6a',
      [-3.1, 1.75, -2.35],
      0.07,
    );
    for (const [x, z, r] of [
      [-3.6, 0.9, 0.26],
      [3.7, 0.8, 0.3],
      [4.4, 1.4, 0.2],
      [-4.4, 1.5, 0.22],
    ])
      p.gem('#6d71a8', [x, r * 0.5, z], [r * 1.2, r, r], [0.3, x, 0.2]);
  });
  land.shine('space', (p) => {
    p.ball('#ffb46b', [-4.3, 5.2, -16], 1.35);
    p.ball('#ff9a4f', [-4.3, 5.5, -15], [0.98, 0.14, 0.4]).ball(
      '#ffd29a',
      [-4.3, 4.9, -14.9],
      [0.94, 0.12, 0.4],
    );
    p.ring('#ffe0b0', [-4.3, 5.2, -15.8], 2.1, 0.11, [1.25, 0.35, 0]);
    p.ball('#6fd0c0', [1.2, 6.8, -17], 0.62).ball(
      '#4fb0a8',
      [1.36, 6.94, -16.5],
      [0.24, 0.15, 0.2],
    );
    p.ball('#f08fc0', [6.4, 4.6, -16], 0.5);
    for (let index = 0; index < 60; index++)
      p.ball(
        '#ffffff',
        [-12 + scatter(index) * 24, 1.6 + scatter(index, 2) * 9, -19],
        0.03 + scatter(index, 3) * 0.05,
      );
  });
  // The light on the tip of the rocket's flame: it is always nearly ready to go.
  const flame = land.live(
    'flame',
    [3.5, 0.42, -3.9],
    (p) =>
      p
        .cone('#ffd23f', [0, 0, 0], 0.3, 0.5, [Math.PI, 0, 0])
        .cone('#ff8a3a', [0, 0.02, -0.05], 0.4, 0.4, [Math.PI, 0, 0]),
    (part, t) => part.scale.set(1 + Math.sin(t * 9) * 0.12, 1 + Math.sin(t * 13) * 0.25, 1),
  );
  flame.material = land.shine('flame-light', (p) =>
    p.ball('#ffd23f', [3.5, 0.3, -4.2], 0.05),
  ).material;
  // Shooting stars, one after the other.
  for (let index = 0; index < 3; index++) {
    const star = land.live(
      'shooting-star',
      [0, 20, -15],
      (p) => {
        p.ball('#fffbe0', [0, 0, 0], 0.11);
        for (let part = 1; part < 7; part++)
          p.ball(
            '#ffe9a0',
            [part * 0.24, part * 0.11, 0],
            [0.15, 0.06 - part * 0.007, 0.05],
            [0, 0, 0.43],
          );
      },
      (part, t) => {
        const share = (t * 0.22 + index / 3) % 1;
        part.position.set(6 - share * 13 + index, 8.4 - share * 5.6, -15);
        part.scale.setScalar(Math.sin(share * Math.PI));
      },
    );
    star.material = flame.material;
  }
  land.live(
    'saucer',
    [-1.4, 3.2, -8],
    (p) => {
      p.ball('#b8bce4', [0, 0, 0], [0.7, 0.18, 0.5]).dome(
        '#8fe0f4',
        [0, 0.08, 0],
        [0.32, 0.32, 0.28],
      );
      for (let lamp = 0; lamp < 5; lamp++)
        p.ball('#ffd23f', [-0.44 + lamp * 0.22, -0.04, 0.46 - Math.abs(lamp - 2) * 0.05], 0.05);
    },
    (saucer, t) => {
      saucer.position.set(-1.2 + Math.sin(t * 0.4) * 1.6, 3.1 + Math.sin(t * 1.3) * 0.18, -8);
      saucer.rotation.z = Math.cos(t * 0.4) * 0.16;
    },
  );
}

/** Jack's circus: a striped tent from the inside, bunting, a trapeze, balloons and confetti. */
export function jack(land: LandTools) {
  const cloth = ['#e0415e', '#fff6e4'];
  land.still('tent', (p) => {
    // The wall of the tent bends round the ring.
    for (let strip = 0; strip < 18; strip++) {
      const a = -1.15 + (strip / 17) * 2.3;
      const at: Xyz = [Math.sin(a) * 9, 2.2, 0.6 - Math.cos(a) * 9];
      p.box(cloth[strip % 2], at, [1.36, 4.5, 0.1], [0, -a, 0]);
      p.dome(
        cloth[(strip + 1) % 2],
        [at[0], 4.45, at[2] + 0.12],
        [0.62, 0.5, 0.12],
        [Math.PI, 0, 0],
      );
    }
    // Rows of benches with a red rail in front.
    for (let row = 0; row < 2; row++)
      p.block(
        row ? '#a8683f' : '#c4824e',
        [0, 0.35 + row * 0.42, -5.6 - row * 0.8],
        [11.5, 0.24, 0.72],
        undefined,
        0.06,
      );
    for (let part = 0; part < 12; part++) {
      const a = -1.05 + (part / 11) * 2.1;
      p.block(
        part % 2 ? '#3f7fd0' : '#ffd23f',
        [Math.sin(a) * 4.7, 0.22, 0.9 - Math.cos(a) * 4.5],
        [0.86, 0.42, 0.26],
        [0, -a, 0],
        0.06,
      );
    }
    for (const side of [-1, 1]) {
      p.rod('#c98a3e', [side * 3.7, 0, -4], [side * 3.7, 6.4, -4], 0.12);
      for (let turn = 0; turn < 9; turn++)
        p.can('#e0415e', [side * 3.7, 0.4 + turn * 0.66, -4], 0.135, 0.2);
      // Podiums with stars.
      p.can('#3f7fd0', [side * 3.7, 0.26, -2.1], 0.62, 0.52).can(
        '#ffd23f',
        [side * 3.7, 0.54, -2.1],
        0.66,
        0.08,
      );
      p.star('#ffd23f', [side * 3.7, 0.28, -1.46], 0.18);
    }
    p.ball('#e0415e', [-3.7, 0.96, -2.1], 0.38).ring(
      '#fff6e4',
      [-3.7, 0.96, -2.1],
      0.37,
      0.05,
      [0, 0.4, 0.4],
    );
    // A cannon that only ever fires confetti.
    p.can('#4a4a7a', [3.75, 0.98, -2.05], 0.27, 1.05, [0, 0, 0.75]);
    p.ring('#ffd23f', [3.4, 1.36, -2.05], 0.27, 0.05, [Math.PI / 2, 0.75, 0]);
  });
  land.shine('spotlights', (p) => {
    for (let lamp = 0; lamp < 11; lamp++) {
      const x = -5 + lamp;
      p.ball(lamp % 2 ? '#fff0a8' : '#ffd23f', [x, 4.95 - (1 - (x / 5) ** 2) * 0.5, -6.9], 0.13);
    }
  });
  // Bunting between the poles.
  land.live(
    'bunting',
    [0, 5, -4],
    (p) => {
      const at = (share: number): Xyz => [-3.7 + share * 7.4, -Math.sin(share * Math.PI) * 0.75, 0];
      for (let part = 0; part < 10; part++) {
        p.rod('#8a5a34', at(part / 10), at((part + 1) / 10), 0.018);
        const [x, y] = at((part + 0.5) / 10);
        p.slab(
          ['#3f7fd0', '#ffd23f', '#6cc48a', '#b58cf0'][part % 4],
          [
            [-0.24, 0],
            [0.24, 0],
            [0, -0.5],
          ],
          0.04,
          [x, y, 0],
          undefined,
          0.01,
        );
      }
    },
    (flags, t) => (flags.rotation.x = Math.sin(t * 1.2) * 0.2),
  );
  land.live(
    'trapeze',
    [0, 6, -4.8],
    (p) => {
      for (const side of [-0.45, 0.45]) p.rod('#fff6e4', [side, 0, 0], [side, -2.5, 0], 0.025);
      p.rod('#8a5a34', [-0.6, -2.5, 0], [0.6, -2.5, 0], 0.05);
    },
    (bar, t) => (bar.rotation.x = Math.sin(t * 1.4) * 0.35),
  );
  for (let index = 0; index < 5; index++)
    land.live(
      `balloon-${index % 3}`,
      [0, 3, -3],
      (p) => {
        p.ball(['#ff6f91', '#5f9fd8', '#ffd23f'][index % 3], [0, 0, 0], [0.27, 0.33, 0.27]);
        p.rod('#fff6e4', [0, -0.32, 0], [0.04, -1.1, 0], 0.012);
      },
      (balloon, t) => {
        const side = index % 2 ? 1 : -1;
        balloon.position.set(
          side * (4.4 + (index % 3) * 0.55) + Math.sin(t * 0.6 + index) * 0.12,
          2.5 + (index % 3) * 0.55 + Math.sin(t * 0.8 + index * 2) * 0.16,
          -3 - (index % 2) * 0.4,
        );
      },
    );
  for (const [index, color] of ['#5f9fd8', '#ffd23f', '#6cc48a'].entries())
    land.swarm(color, 0.032, 10, (bit, t) => {
      const n = bit + index * 30;
      const fall = (scatter(n) * 4.8 + t * 0.55) % 4.8;
      return [
        -4.6 + scatter(n, 2) * 9.2 + Math.sin(t * 2 + n) * 0.2,
        4.8 - fall,
        -3 + scatter(n, 3) * 2,
      ];
    });
}

/** Umbra's palace on the dark side of the moon: crystals, floating rocks and the eclipse itself. */
export function umbra(land: LandTools) {
  const stone = ['#5c5590', '#6b64a4', '#4a4578'];
  const crystals = ['#c8a8ff', '#7fd8f0', '#ff9fd8'];
  land.still('palace', (p) => {
    p.ball('#3a3568', [-6.6, -0.4, -9], [4.6, 2.2, 2]).ball(
      '#423c72',
      [6.4, -0.4, -9.4],
      [5, 2.4, 2],
    );
    // Two wings of the palace, with the sky open between them.
    for (const side of [-1, 1]) {
      for (const [x, tall, wide] of [
        [3, 3, 0.6],
        [4.2, 4.6, 0.78],
        [5.5, 3.6, 0.7],
      ]) {
        p.can(stone[0], [side * x, tall / 2, -6], wide, tall);
        p.can(stone[1], [side * x, tall, -6], wide * 1.18, 0.24);
        p.cone('#ffb63d', [side * x, tall + 0.75, -6], wide * 0.95, 1.3);
        p.ball('#2a2452', [side * x, tall * 0.6, -6 + wide * 0.94], [0.17, 0.34, 0.06]);
      }
      p.block(stone[1], [side * 4.2, 0.8, -5.6], [3.4, 1.6, 0.6], undefined, 0.08);
      p.ring(stone[1], [side * 2.2, 0, -4.6], 0.95, 0.17, [0, side * 0.5, 0], 0.5);
      // Pillars beside the floor, each with a crystal on top.
      for (const [x, z, tall] of [
        [3.2, -2.4, 1.3],
        [4.5, -2.8, 2],
      ]) {
        p.can(stone[2], [side * x, 0.1, z], 0.42, 0.2).can(
          stone[1],
          [side * x, tall / 2, z],
          0.24,
          tall,
        );
        p.can(stone[0], [side * x, tall, z], 0.36, 0.14);
      }
    }
    // Stairs lead up to where the eclipse stands.
    for (let step = 0; step < 5; step++)
      p.block(
        stone[step % 3],
        [0, 0.08 + step * 0.16, -4.4 - step * 0.5],
        [2.8 - step * 0.26, 0.2, 0.6],
        undefined,
        0.05,
      );
    for (const [x, z, r] of [
      [-3.6, 0.8, 0.3],
      [3.7, 0.7, 0.34],
      [4.4, 1.4, 0.22],
      [-4.4, 1.5, 0.24],
    ])
      p.gem(stone[2], [x, r * 0.5, z], [r * 1.2, r, r], [0.3, x, 0.2]);
  });
  land.shine('eclipse', (p) => {
    // A black disc in front of the sun: only the burning edge shows.
    p.ball('#ffcf6b', [0, 4.1, -18], 1.75).ball('#fff0c0', [0, 4.1, -17.6], 1.6);
    p.ball('#17123a', [0, 4.1, -16], [1.36, 1.36, 0.3]);
    for (let ray = 0; ray < 16; ray++) {
      const a = (ray / 16) * Math.PI * 2;
      const long = ray % 2 ? 0.55 : 1;
      p.cone(
        '#ffb63d',
        [Math.cos(a) * (1.62 + long / 2), 4.1 + Math.sin(a) * (1.62 + long / 2), -18.2],
        0.24,
        long,
        [0, 0, a - Math.PI / 2],
      );
    }
    for (let index = 0; index < 60; index++) {
      const x = -12 + scatter(index) * 24;
      if (Math.abs(x) < 3.2) continue;
      p.ball('#ffffff', [x, 1.6 + scatter(index, 2) * 9, -19], 0.03 + scatter(index, 3) * 0.05);
    }
    for (const side of [-1, 1])
      for (let index = 0; index < 5; index++) {
        const x = side * (2.6 + scatter(index, side + 5) * 2.8);
        const z = -3.2 - scatter(index, side + 8) * 1.2;
        const tall = 0.35 + scatter(index, side + 2) * 0.5;
        p.gem(
          crystals[index % 3],
          [x, tall * 0.6, z],
          [tall * 0.32, tall, tall * 0.32],
          [0, index, side * -0.2],
        );
      }
    p.band(
      '#ffb63d',
      [
        [-14, -3.6],
        [-5, -3.5],
        [-2.4, -3.8],
      ],
      0.12,
      0.02,
    );
    p.band(
      '#ffb63d',
      [
        [14, -3.6],
        [5, -3.5],
        [2.4, -3.8],
      ],
      0.12,
      0.02,
    );
  });
  // The crystals on the pillars turn slowly in the air.
  for (const [index, [x, y, z]] of [
    [-3.2, 1.9, -2.4],
    [3.2, 1.9, -2.4],
    [-4.5, 2.6, -2.8],
    [4.5, 2.6, -2.8],
  ].entries()) {
    const gem = land.live(
      `gem-${index % 3}`,
      [x, y, z],
      (p) => p.gem(crystals[index % 3], [0, 0, 0], [0.26, 0.46, 0.26]),
      (part, t) => {
        part.rotation.y = t * 0.8 + index;
        part.position.y = y + Math.sin(t * 1.1 + index) * 0.09;
      },
    );
    gem.castShadow = false;
  }
  for (let index = 0; index < 5; index++)
    land.live(
      `rock-${index % 2}`,
      [0, 0, 0],
      (p) => {
        p.gem(stone[index % 2], [0, 0, 0], [0.5, 0.36, 0.4], [0.2, 0.4, 0.1]);
        p.ball(stone[1], [0, 0.16, 0], [0.4, 0.14, 0.3]);
      },
      (rock, t) => {
        const side = index % 2 ? 1 : -1;
        rock.position.set(
          side * (3.3 + (index % 3) * 1.1),
          3.6 + (index % 3) * 0.7 + Math.sin(t * 0.6 + index * 1.7) * 0.25,
          -7.5,
        );
        rock.rotation.y = t * 0.2 + index;
      },
    );
  land.swarm('#ffcf8a', 0.028, 26, (index, t) => {
    const rise = (scatter(index) * 4 + t * (0.25 + scatter(index, 4) * 0.25)) % 4;
    return [
      -4.6 + scatter(index, 2) * 9.2 + Math.sin(t + index) * 0.2,
      rise,
      -3.2 + scatter(index, 3) * 1.8,
    ];
  });
}
