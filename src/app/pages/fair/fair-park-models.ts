import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  type Object3D,
} from 'three';
import { Parts } from '../../shared/archipelago/parts';
import { approach } from '../../shared/three/motion';
import type { Kit } from '../../shared/three/toy-kit';
import { BALLOON_COLORS } from './fair-art';
import { FAIR_PARTS, type FairPart } from './fair-things';

/*
 * The fair by night: its rides and stands, each one unit high with its foot at the origin.
 * A part whose level is done has its lamps on and its ride turning; the others stand in the dark.
 */

/** Lamps are drawn apart from the ride, so they can be switched. */
interface Look {
  readonly still: Parts;
  readonly lamps: Parts;
  /** Makes a part that turns or swings about `at` while the ride is on. */
  readonly moving: (motion: Motion, at?: readonly [number, number, number]) => Parts;
  /** Lamps that ride along with the last moving part. */
  readonly riding: Parts[];
}
type Motion = {
  readonly kind: 'spin' | 'wheel' | 'sway' | 'rock' | 'ride' | 'bob';
  readonly speed: number;
};

const TAU = Math.PI * 2;
const BULB = '#ffffff';
const bulbs = (p: Parts, points: readonly (readonly [number, number, number])[], r = 0.022) => {
  for (const point of points) p.ball(BULB, point, r);
};
const ring = (count: number, r: number, y: number, z = 0): [number, number, number][] =>
  Array.from({ length: count }, (_, n) => {
    const a = (n / count) * TAU;
    return [Math.cos(a) * r, y, z + Math.sin(a) * r];
  });

function horse(
  p: Parts,
  x: number,
  y: number,
  z: number,
  turn: number,
  body: string,
  saddle: string,
) {
  // Rides along the circle, so it is built from points turned round the middle.
  const at = (along: number, up: number): [number, number, number] => [
    x - Math.sin(turn) * along,
    y + up,
    z + Math.cos(turn) * along,
  ];
  p.ball(body, at(0, 0), [0.05, 0.045, 0.05]);
  p.ball(body, at(0.045, 0.012), 0.042).ball(body, at(-0.045, 0.01), 0.042);
  p.rod(body, at(0.06, 0.02), at(0.095, 0.085), 0.026, 0.02);
  p.ball(body, at(0.118, 0.09), 0.028).ball('#5a3a5e', at(0.075, 0.075), 0.018);
  for (const along of [-0.055, 0.055]) p.rod(body, at(along, -0.02), at(along * 1.4, -0.09), 0.012);
  p.ball(saddle, at(0, 0.035), [0.035, 0.022, 0.035]);
}

const BUILD: Readonly<Record<FairPart, (look: Look) => void>> = {
  gate: ({ still, lamps }) => {
    for (const side of [-1, 1]) {
      for (let n = 0; n < 6; n++)
        still.can(n % 2 ? '#fff3ea' : '#e8588a', [side * 0.36, 0.055 + n * 0.11, 0], 0.065, 0.11);
      still
        .cone('#ffc83d', [side * 0.36, 0.74, 0], 0.1, 0.18)
        .ball('#ff6f8f', [side * 0.36, 0.85, 0], 0.03);
    }
    still.ring('#7f5fd0', [0, 0.6, 0], 0.36, 0.055, [0, 0, 0], 0.5);
    still.ring('#ffd76a', [0, 0.6, 0.03], 0.43, 0.014, [0, 0, 0], 0.5);
    still.star('#ffd76a', [0, 1.02, 0.04], 0.09);
    bulbs(
      lamps,
      Array.from({ length: 11 }, (_, n) => {
        const a = (Math.PI * (n + 0.5)) / 11;
        return [Math.cos(a) * 0.36, 0.6 + Math.sin(a) * 0.36, 0.062];
      }),
      0.024,
    );
  },
  balloons: ({ still, lamps, moving }) => {
    still
      .box('#c98a4a', [0, 0.05, 0], [0.24, 0.1, 0.2])
      .box('#e2a552', [0, 0.11, 0], [0.27, 0.03, 0.23]);
    const bunch = moving({ kind: 'sway', speed: 1.1 }, [0, 0.1, 0]);
    const spots: [number, number, number, number][] = [
      [-0.21, 0.5, 0, 0],
      [0.02, 0.62, -0.05, 1],
      [0.23, 0.48, 0, 2],
      [-0.09, 0.36, 0.09, 4],
      [0.12, 0.34, 0.09, 3],
      [-0.12, 0.72, -0.08, 2],
      [0.17, 0.72, -0.08, 0],
    ];
    for (const [x, y, z, tone] of spots) {
      bunch.rod('#e9defb', [0, 0, 0], [x, y - 0.12, z], 0.005);
      bunch.ball(BALLOON_COLORS[tone], [x, y, z], [0.105, 0.125, 0.105]);
      bunch.ball('#ffffff', [x - 0.04, y + 0.05, z + 0.088], [0.016, 0.026, 0.01]);
    }
    bulbs(lamps, ring(8, 0.13, 0.125), 0.016);
  },
  tent: ({ still, lamps, moving }) => {
    const count = 14;
    for (let n = 0; n < count; n++) {
      const a = (n / count) * TAU;
      const tone = n % 2 ? '#fff3ea' : '#e2404e';
      still.box(
        tone,
        [Math.cos(a) * 0.4, 0.21, Math.sin(a) * 0.4],
        [0.03, 0.42, 0.185],
        [0, -a, 0],
      );
      still.rod(tone, [Math.cos(a) * 0.45, 0.43, Math.sin(a) * 0.45], [0, 0.9, 0], 0.1, 0.012);
      still.ball(tone, [Math.cos(a) * 0.45, 0.42, Math.sin(a) * 0.45], [0.09, 0.05, 0.09]);
    }
    still.dome('#5c1a38', [0, 0, 0.36], [0.12, 0.34, 0.08]);
    for (const side of [-1, 1])
      still.ball('#ffd76a', [side * 0.13, 0.2, 0.43], [0.02, 0.16, 0.02], [0, 0, side * 0.2]);
    still.rod('#8a5a2b', [0, 0.88, 0], [0, 1.02, 0], 0.012);
    moving({ kind: 'sway', speed: 3 }, [0, 1, 0]).box(
      '#ffc83d',
      [0.08, -0.03, 0],
      [0.16, 0.085, 0.012],
    );
    bulbs(lamps, ring(18, 0.485, 0.4), 0.02);
  },
  carousel: ({ still, lamps, moving, riding }) => {
    still.can('#b8558f', [0, 0.045, 0], 0.46, 0.09).can('#ffd76a', [0, 0.095, 0], 0.44, 0.02);
    const round = moving({ kind: 'spin', speed: 0.55 });
    round.can('#ffe9b8', [0, 0.38, 0], 0.09, 0.58);
    for (let n = 0; n < 4; n++)
      round.ball(
        n % 2 ? '#8a63cf' : '#ff8fb8',
        [Math.cos((n * TAU) / 4) * 0.09, 0.4, Math.sin((n * TAU) / 4) * 0.09],
        0.035,
      );
    for (let n = 0; n < 8; n++) {
      const a = (n / 8) * TAU;
      const [x, z] = [Math.cos(a) * 0.33, Math.sin(a) * 0.33];
      round.rod('#ffd765', [x, 0.1, z], [x, 0.68, z], 0.011);
      horse(
        round,
        x,
        0.29 + (n % 2) * 0.07,
        z,
        a,
        n % 2 ? '#ffffff' : '#ffc9dc',
        BALLOON_COLORS[n % 5],
      );
    }
    for (let n = 0; n < 16; n++) {
      const a = (n / 16) * TAU;
      round.rod(
        n % 2 ? '#fff3c4' : '#8a63cf',
        [Math.cos(a) * 0.43, 0.7, Math.sin(a) * 0.43],
        [0, 0.95, 0],
        0.088,
        0.014,
      );
      round.ball(
        n % 2 ? '#ff8fb8' : '#e8588a',
        [Math.cos(a) * 0.455, 0.69, Math.sin(a) * 0.455],
        [0.09, 0.05, 0.09],
      );
    }
    round.ball('#ffd765', [0, 0.99, 0], 0.04);
    bulbs(riding[0], ring(16, 0.5, 0.66), 0.021);
    bulbs(lamps, ring(20, 0.462, 0.05), 0.014);
  },
  candy: ({ still, lamps, moving }) => {
    still
      .box('#5aa9e6', [0, 0.2, 0], [0.72, 0.4, 0.4])
      .box('#ffeec2', [0, 0.41, 0.05], [0.8, 0.04, 0.5]);
    for (const x of [-0.36, 0.36])
      still
        .rod('#fff3ea', [x, 0.4, 0.2], [x, 0.7, 0.2], 0.018)
        .rod('#fff3ea', [x, 0.4, -0.18], [x, 0.74, -0.18], 0.018);
    for (let n = 0; n < 8; n++) {
      const x = -0.385 + n * 0.11;
      const tone = n % 2 ? '#fff3ea' : '#ff8fb8';
      still
        .box(tone, [x, 0.75, 0.02], [0.11, 0.03, 0.54], [0.2, 0, 0])
        .ball(tone, [x, 0.69, 0.285], [0.055, 0.05, 0.02]);
    }
    for (const [x, tone] of [
      [-0.2, '#ffb3d6'],
      [0, '#a8dcff'],
      [0.2, '#ffe08a'],
    ] as const)
      still
        .rod('#c98a4a', [x, 0.42, 0.12], [x, 0.52, 0.12], 0.01)
        .ball(tone, [x, 0.58, 0.12], 0.075)
        .ball(tone, [x + 0.03, 0.62, 0.14], 0.045);
    const floss = moving({ kind: 'bob', speed: 1.5 }, [0, 0.82, 0]);
    floss.cone('#e9ad5c', [0, 0.02, 0], 0.05, 0.12, [Math.PI, 0, 0]);
    for (const [x, y, r] of [
      [0, 0.14, 0.12],
      [-0.09, 0.12, 0.08],
      [0.09, 0.12, 0.08],
      [0, 0.23, 0.08],
    ])
      floss.ball('#ffb3d6', [x, y, 0], r);
    bulbs(
      lamps,
      Array.from({ length: 9 }, (_, n) => [-0.36 + n * 0.09, 0.65, 0.3]),
      0.018,
    );
  },
  ferris: ({ still, lamps, moving, riding }) => {
    for (const z of [-0.09, 0.09])
      for (const side of [-1, 1])
        still.rod('#8a7be0', [0, 0.54, z], [side * 0.22, 0, z * 1.8], 0.022);
    still.box('#5d4db0', [0, 0.02, 0], [0.62, 0.04, 0.4]);
    const wheel = moving({ kind: 'wheel', speed: 0.28 }, [0, 0.54, 0]);
    for (const z of [-0.055, 0.055]) {
      wheel.ring('#ff8fb8', [0, 0, z], 0.4, 0.014).ring('#ffd9e8', [0, 0, z], 0.24, 0.008);
      for (let n = 0; n < 5; n++) {
        const a = (n * Math.PI) / 5;
        const [x, y] = [Math.cos(a) * 0.4, Math.sin(a) * 0.4];
        wheel.rod('#ffd9e8', [-x, -y, z], [x, y, z], 0.007);
      }
    }
    wheel
      .can('#ffd765', [0, 0, 0], 0.05, 0.2, [Math.PI / 2, 0, 0])
      .star('#fff6cf', [0, 0, 0.11], 0.07);
    bulbs(
      riding[0],
      Array.from({ length: 20 }, (_, n) => {
        const a = ((n + 0.5) / 20) * TAU;
        return [Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.075];
      }),
      0.016,
    );
    bulbs(
      lamps,
      [
        [-0.18, 0.1, 0.17],
        [0.18, 0.1, 0.17],
        [-0.11, 0.28, 0.13],
        [0.11, 0.28, 0.13],
      ],
      0.016,
    );
  },
  slide: ({ still, lamps }) => {
    for (let n = 0; n < 7; n++)
      still.can(n % 2 ? '#f06a4a' : '#ffc83d', [0, 0.05 + n * 0.1, 0], 0.17 - n * 0.006, 0.1);
    still.cone('#8a63cf', [0, 0.83, 0], 0.22, 0.24).ball('#ffd76a', [0, 0.96, 0], 0.028);
    still.dome('#5b2c6e', [0, 0, 0.15], [0.06, 0.13, 0.04]);
    // The slide winds down round the tower.
    const steps = 46;
    const at = (n: number): [number, number, number] => {
      const s = n / steps;
      const a = 0.4 + s * TAU * 2.05;
      const r = 0.25 + s * 0.09;
      return [Math.cos(a) * r, 0.68 - s * 0.63, Math.sin(a) * r];
    };
    for (let n = 0; n < steps; n++) {
      still.rod('#fff3ea', at(n), at(n + 1), 0.045);
      const [ax, ay, az] = at(n);
      const [bx, by, bz] = at(n + 1);
      still.rod('#5aa9e6', [ax, ay + 0.026, az], [bx, by + 0.026, bz], 0.033);
    }
    bulbs(
      lamps,
      [
        ...ring(9, 0.2, 0.72),
        ...Array.from({ length: 8 }, (_, n) => {
          const [x, y, z] = at(4 + n * 5);
          return [x * 1.16, y + 0.03, z * 1.16] as [number, number, number];
        }),
      ],
      0.018,
    );
  },
  icecream: ({ still, lamps, moving }) => {
    still
      .box('#fff3ea', [0, 0.3, 0], [0.64, 0.3, 0.34])
      .box('#7fd6bd', [0, 0.24, 0.005], [0.65, 0.07, 0.35]);
    for (const x of [-0.18, 0.18]) {
      still
        .ring('#8a5a2b', [x, 0.12, 0.2], 0.1, 0.022)
        .can('#ffd765', [x, 0.12, 0.2], 0.03, 0.05, [Math.PI / 2, 0, 0]);
      for (let n = 0; n < 4; n++) {
        const a = (n * Math.PI) / 4;
        still.rod(
          '#ffd765',
          [x - Math.cos(a) * 0.1, 0.12 - Math.sin(a) * 0.1, 0.2],
          [x + Math.cos(a) * 0.1, 0.12 + Math.sin(a) * 0.1, 0.2],
          0.007,
        );
      }
    }
    still
      .rod('#c98a4a', [0.32, 0.36, 0], [0.48, 0.42, 0], 0.016)
      .rod('#fff3ea', [0, 0.4, 0], [0, 0.82, 0], 0.014);
    for (let n = 0; n < 10; n++) {
      const a = (n / 10) * TAU;
      still.rod(
        n % 2 ? '#fff3ea' : '#7fd6bd',
        [Math.cos(a) * 0.36, 0.74, Math.sin(a) * 0.3],
        [0, 0.92, 0],
        0.1,
        0.01,
      );
    }
    [-0.16, 0, 0.16].forEach((x, n) =>
      still
        .can('#c9e9ff', [x, 0.46, 0.03], 0.055, 0.03)
        .dome(['#ffeeb5', '#ff92b4', '#9fe6c4'][n], [x, 0.47, 0.03], 0.055),
    );
    const cone = moving({ kind: 'bob', speed: 1.8 }, [0, 0.93, 0]);
    cone
      .cone('#e9ad5c', [0, 0.05, 0], 0.045, 0.13, [Math.PI, 0, 0])
      .ball('#ff92b4', [0, 0.14, 0], 0.06)
      .ball('#d92544', [0, 0.21, 0], 0.02);
    bulbs(lamps, ring(14, 0.385, 0.7), 0.017);
  },
  train: ({ still, lamps, moving, riding }) => {
    still
      .box('#8a7a6a', [0, 0.02, 0.08], [1.24, 0.015, 0.02])
      .box('#8a7a6a', [0, 0.02, -0.08], [1.24, 0.015, 0.02]);
    for (let n = 0; n < 11; n++)
      still.box('#7c4a22', [-0.55 + n * 0.11, 0.012, 0], [0.035, 0.018, 0.24]);
    const train = moving({ kind: 'ride', speed: 0.7 });
    const wheels = (x: number, wide: number) => {
      for (const dx of [-wide, wide])
        train
          .can('#4a3a56', [x + dx, 0.065, 0.1], 0.045, 0.03, [Math.PI / 2, 0, 0])
          .ball('#ffd76a', [x + dx, 0.065, 0.12], 0.014);
    };
    train
      .can('#e2404e', [-0.28, 0.18, 0], 0.085, 0.24, [0, 0, Math.PI / 2])
      .box('#2f7ce6', [-0.12, 0.23, 0], [0.13, 0.26, 0.19]);
    train
      .box('#ffc83d', [-0.12, 0.375, 0], [0.17, 0.03, 0.23])
      .can('#3b3468', [-0.34, 0.31, 0], 0.03, 0.12)
      .can('#ffc83d', [-0.34, 0.375, 0], 0.045, 0.025);
    train.cone('#ffc83d', [-0.42, 0.09, 0], 0.06, 0.09, [0, 0, Math.PI / 2]);
    wheels(-0.24, 0.09);
    [
      [0.08, '#2fa35a'],
      [0.32, '#8a63cf'],
    ].forEach(([x, tone]) => {
      train
        .box(tone as string, [x as number, 0.17, 0], [0.19, 0.13, 0.18])
        .box('#ffd76a', [x as number, 0.24, 0], [0.205, 0.018, 0.195]);
      wheels(x as number, 0.055);
      train.ball(tone === '#2fa35a' ? '#f0833a' : '#b3b1c4', [x as number, 0.29, 0], 0.055);
      train.rod('#8a7a6a', [(x as number) - 0.15, 0.1, 0], [(x as number) - 0.08, 0.1, 0], 0.012);
    });
    bulbs(
      riding[0],
      [
        [-0.4, 0.2, 0.03],
        [0.02, 0.24, 0.1],
        [0.08, 0.24, 0.1],
        [0.14, 0.24, 0.1],
        [0.26, 0.24, 0.1],
        [0.32, 0.24, 0.1],
        [0.38, 0.24, 0.1],
      ],
      0.018,
    );
    bulbs(
      lamps,
      [
        [-0.6, 0.05, 0.12],
        [0.6, 0.05, 0.12],
      ],
      0.018,
    );
  },
  theatre: ({ still, lamps, moving }) => {
    still
      .box('#6b3fa0', [0, 0.22, 0], [0.7, 0.44, 0.24])
      .box('#ffd76a', [0, 0.45, 0.02], [0.78, 0.04, 0.32]);
    for (const side of [-1, 1]) {
      still.box('#8a5ac0', [side * 0.31, 0.62, 0], [0.09, 0.32, 0.22]);
      for (let n = 0; n < 3; n++)
        still.ball('#e2404e', [side * (0.255 - n * 0.045), 0.62, 0.06], [0.03, 0.17, 0.03]);
    }
    still.box('#2a1d52', [0, 0.62, -0.09], [0.56, 0.32, 0.03]);
    for (let n = 0; n < 7; n++)
      still.ball(n % 2 ? '#e2404e' : '#c92f44', [-0.27 + n * 0.09, 0.77, 0.08], [0.05, 0.05, 0.03]);
    still
      .cone('#ffc83d', [0, 0.92, 0], 0.4, 0.2, [0, Math.PI / 4, 0])
      .star('#fff6cf', [0, 0.92, 0.2], 0.07);
    const fox = moving({ kind: 'sway', speed: 2.4 }, [-0.1, 0.46, 0.02]);
    fox
      .ball('#4b9bd8', [0, 0.05, 0], [0.045, 0.07, 0.04])
      .ball('#f0833a', [0, 0.15, 0], 0.055)
      .cone('#f0833a', [-0.035, 0.21, 0], 0.02, 0.05)
      .cone('#f0833a', [0.035, 0.21, 0], 0.02, 0.05)
      .ball('#241a30', [0, 0.145, 0.055], 0.01);
    const bear = moving({ kind: 'bob', speed: 2.1 }, [0.11, 0.46, 0.02]);
    bear
      .ball('#58a94e', [0, 0.05, 0], [0.045, 0.07, 0.04])
      .ball('#a8703f', [0, 0.15, 0], 0.055)
      .ball('#a8703f', [-0.04, 0.2, 0], 0.02)
      .ball('#a8703f', [0.04, 0.2, 0], 0.02)
      .ball('#241a30', [0, 0.145, 0.055], 0.01);
    bulbs(
      lamps,
      Array.from({ length: 9 }, (_, n) => [-0.34 + n * 0.085, 0.46, 0.185]),
      0.018,
    );
  },
  lanterns: ({ still, lamps, moving }) => {
    still.rod('#7a4f2c', [0, 0, 0], [0.02, 0.5, 0], 0.07, 0.045);
    for (const [x, y, z] of [
      [-0.26, 0.66, 0.02],
      [0.27, 0.7, 0],
      [0.02, 0.8, -0.08],
    ])
      still.rod('#7a4f2c', [0.01, 0.4, 0], [x, y, z], 0.032, 0.015);
    for (const [x, y, z, r] of [
      [0, 0.8, -0.06, 0.24],
      [-0.25, 0.7, -0.04, 0.19],
      [0.26, 0.73, -0.04, 0.19],
      [0.02, 0.66, 0.06, 0.18],
      [-0.12, 0.88, -0.05, 0.14],
      [0.15, 0.89, -0.05, 0.14],
    ])
      still.ball('#3f7f5c', [x, y, z], [r, r * 0.82, r]);
    ['#ff6f8f', '#ffc83d', '#58b6f0', '#ff9a4a', '#b98af5', '#7fd06a'].forEach((tone, n) => {
      const x = -0.35 + n * 0.14;
      const y = 0.5 + (n % 2) * 0.09;
      const z = 0.19 - Math.abs(n - 2.5) * 0.03;
      const lamp = moving({ kind: 'sway', speed: 1.2 + n * 0.13 }, [x, y + 0.1, z]);
      lamp
        .rod('#7a4f2c', [0, 0, 0], [0, -0.05, 0], 0.005)
        .ball(tone, [0, -0.1, 0], [0.056, 0.06, 0.056])
        .can('#7a4f2c', [0, -0.045, 0], 0.022, 0.014);
      lamps.ball(tone, [x, y, z], [0.05, 0.054, 0.066]);
    });
  },
  fireworks: ({ still, lamps }) => {
    still.box('#5d4db0', [0, 0.04, 0], [0.56, 0.08, 0.26]);
    ['#e2404e', '#ffc83d', '#58b6f0'].forEach((tone, n) => {
      const x = -0.18 + n * 0.18;
      still.can(tone, [x, 0.22, 0], 0.045, 0.28).cone('#fff3ea', [x, 0.42, 0], 0.062, 0.13);
      still.rod('#c98a4a', [x + 0.05, 0.05, 0], [x + 0.05, 0.38, 0], 0.008);
      for (const y of [0.15, 0.27]) still.can('#fff3ea', [x, y, 0], 0.048, 0.03);
    });
    bulbs(
      lamps,
      Array.from({ length: 7 }, (_, n) => [-0.24 + n * 0.08, 0.09, 0.135]),
      0.016,
    );
  },
  crystal: ({ still, lamps, moving }) => {
    const count = 10;
    for (let n = 0; n < count; n++) {
      const a = ((n + 0.5) / count) * TAU + Math.PI / 2;
      // The front stays open: the ball shines out of the tent.
      if (n === 0 || n === count - 1) continue;
      still.rod(
        n % 2 ? '#6b4fc0' : '#3f7fc4',
        [Math.cos(a) * 0.36, 0, Math.sin(a) * 0.3],
        [0, 0.88, 0],
        0.13,
        0.02,
      );
    }
    for (const side of [-1, 1])
      still
        .rod('#ffd76a', [side * 0.2, 0, 0.3], [0, 0.86, 0.02], 0.016)
        .ball('#ffd76a', [side * 0.2, 0.02, 0.3], 0.03);
    still.can('#c98a4a', [0, 0.13, 0.14], 0.13, 0.26).can('#e8588a', [0, 0.27, 0.14], 0.15, 0.03);
    still.star('#ffd76a', [0, 0.95, 0], 0.09);
    lamps.ball('#a8f0ff', [0, 0.4, 0.15], 0.12);
    const sparks = moving({ kind: 'spin', speed: 0.9 }, [0, 0.4, 0.15]);
    for (let n = 0; n < 5; n++) {
      const a = (n / 5) * TAU;
      sparks.ball(
        '#fff6cf',
        [Math.cos(a) * 0.17, Math.sin(a * 2) * 0.05, Math.sin(a) * 0.17],
        0.018,
      );
    }
    bulbs(
      lamps,
      [-1, 1].flatMap((side) =>
        [0.25, 0.5, 0.75].map((s): [number, number, number] => [
          side * 0.2 * (1 - s),
          0.86 * s,
          0.32 - 0.28 * s,
        ]),
      ),
      0.018,
    );
  },
  swings: ({ still, lamps, moving, riding }) => {
    still.can('#b8558f', [0, 0.04, 0], 0.3, 0.08);
    for (let n = 0; n < 6; n++)
      still.can(n % 2 ? '#fff3ea' : '#ffc83d', [0, 0.13 + n * 0.1, 0], 0.07, 0.1);
    const round = moving({ kind: 'spin', speed: 0.8 });
    for (let n = 0; n < 12; n++) {
      const a = (n / 12) * TAU;
      round.rod(
        n % 2 ? '#fff3ea' : '#e8588a',
        [Math.cos(a) * 0.36, 0.74, Math.sin(a) * 0.36],
        [0, 0.95, 0],
        0.1,
        0.02,
      );
    }
    round.ball('#ffd76a', [0, 0.98, 0], 0.04);
    for (let n = 0; n < 8; n++) {
      const a = (n / 8) * TAU;
      const [x, z] = [Math.cos(a), Math.sin(a)];
      // The chairs fly outwards.
      round
        .rod('#e9defb', [x * 0.35, 0.72, z * 0.35], [x * 0.48, 0.34, z * 0.48], 0.007)
        .ball('#7f5fd0', [x * 0.48, 0.32, z * 0.48], [0.045, 0.02, 0.045])
        .ball(BALLOON_COLORS[n % 5], [x * 0.48, 0.37, z * 0.48], 0.045);
    }
    bulbs(riding[0], ring(14, 0.43, 0.7), 0.019);
    bulbs(lamps, ring(12, 0.3, 0.08), 0.015);
  },
  popcorn: ({ still, lamps, moving }) => {
    still
      .box('#e2404e', [0, 0.24, 0], [0.5, 0.12, 0.34])
      .box('#fff0b0', [0, 0.4, 0], [0.42, 0.2, 0.26]);
    for (const x of [-0.16, 0.16])
      still
        .ring('#8a5a2b', [x, 0.1, 0.19], 0.085, 0.02)
        .can('#ffd765', [x, 0.1, 0.19], 0.028, 0.04, [Math.PI / 2, 0, 0]);
    for (const x of [-0.23, 0.23])
      for (const z of [-0.15, 0.15]) still.rod('#c92f44', [x, 0.28, z], [x, 0.74, z], 0.016);
    for (let n = 0; n < 8; n++)
      still.box(n % 2 ? '#fff3ea' : '#e2404e', [-0.245 + n * 0.07, 0.76, 0], [0.07, 0.07, 0.4]);
    still.dome('#e2404e', [0, 0.79, 0], [0.18, 0.13, 0.16]).ball('#ffd76a', [0, 0.93, 0], 0.03);
    // The heap of popcorn, and a few that hop.
    for (let n = 0; n < 16; n++)
      still.ball(
        n % 3 ? '#fffaf0' : '#ffe9a0',
        [-0.17 + (n % 6) * 0.068, 0.5 + (n % 3) * 0.025, 0.13 - Math.floor(n / 6) * 0.1],
        0.042,
      );
    const hop = moving({ kind: 'bob', speed: 6 }, [0, 0.58, 0]);
    for (const [x, y] of [
      [-0.11, 0],
      [0.02, 0.05],
      [0.12, 0.01],
    ])
      hop.ball('#fffaf0', [x, y, 0.08], 0.034);
    bulbs(
      lamps,
      Array.from({ length: 7 }, (_, n) => [-0.24 + n * 0.08, 0.71, 0.21]),
      0.018,
    );
  },
  pirate: ({ still, lamps, moving, riding }) => {
    for (const z of [-0.17, 0.17])
      for (const side of [-1, 1])
        still.rod('#8a7be0', [0, 0.86, z], [side * 0.3, 0, z * 1.3], 0.024);
    still.rod('#ffd76a', [0, 0.86, -0.19], [0, 0.86, 0.19], 0.03);
    const ship = moving({ kind: 'rock', speed: 1.1 }, [0, 0.86, 0]);
    for (const side of [-1, 1]) ship.rod('#ffd765', [0, 0, 0], [side * 0.2, -0.55, 0], 0.012);
    // The hull is a bow of planks, high at both ends.
    for (let n = -5; n <= 5; n++) {
      const x = n * 0.075;
      const y = -0.62 + (n / 5) ** 2 * 0.17;
      ship
        .box('#a8602c', [x, y, 0], [0.085, 0.15, 0.24], [0, 0, n * 0.09])
        .box('#ffd76a', [x, y + 0.08, 0], [0.085, 0.022, 0.26], [0, 0, n * 0.09]);
    }
    ship.ball('#ffc83d', [-0.42, -0.36, 0], 0.045).ball('#ffc83d', [0.42, -0.36, 0], 0.045);
    [-0.2, -0.07, 0.07, 0.2].forEach((x, n) =>
      ship.ball(['#ff6f8f', '#58b6f0', '#7fd06a', '#ffc83d'][n], [x, -0.48, 0.04], 0.052),
    );
    bulbs(
      riding[0],
      Array.from({ length: 7 }, (_, n) => {
        const x = (n - 3) * 0.12;
        return [x, -0.62 + (x / 0.375) ** 2 * 0.17, 0.135];
      }),
      0.018,
    );
    bulbs(
      lamps,
      [-1, 1].flatMap((side) =>
        [0.25, 0.5, 0.75].map((s): [number, number, number] => [
          side * 0.3 * s,
          0.86 * (1 - s),
          0.23,
        ]),
      ),
      0.018,
    );
  },
  teacups: ({ still, lamps, moving }) => {
    still.can('#7f5fd0', [0, 0.03, 0], 0.48, 0.06);
    const round = moving({ kind: 'spin', speed: 0.5 });
    round.can('#a98fe6', [0, 0.07, 0], 0.45, 0.03);
    // The teapot in the middle.
    round
      .can('#fff3ea', [0, 0.2, 0], 0.07, 0.24)
      .ball('#e8588a', [0, 0.45, 0], [0.16, 0.14, 0.16])
      .ball('#ffd76a', [0, 0.61, 0], 0.03)
      .rod('#e8588a', [0.12, 0.42, 0], [0.24, 0.55, 0], 0.03)
      .ring('#e8588a', [-0.17, 0.46, 0], 0.07, 0.018);
    ['#ff8fb8', '#7fd6bd', '#ffc83d', '#58b6f0'].forEach((tone, n) => {
      const a = (n / 4) * TAU + 0.4;
      const [x, z] = [Math.cos(a) * 0.3, Math.sin(a) * 0.3];
      round
        .can('#fff3ea', [x, 0.1, z], 0.14, 0.02)
        .can(tone, [x, 0.19, z], 0.115, 0.15)
        .ring(tone, [x, 0.265, z], 0.115, 0.014, [Math.PI / 2, 0, 0])
        .ring(tone, [x + 0.13, 0.19, z], 0.045, 0.014)
        .ball(['#f0833a', '#f4ece4', '#a8703f', '#b3b1c4'][n], [x, 0.31, z], 0.06);
    });
    bulbs(lamps, ring(16, 0.48, 0.05), 0.017);
  },
  cans: ({ still, lamps, moving }) => {
    still
      .box('#2f9f86', [0, 0.17, 0.12], [0.76, 0.34, 0.12])
      .box('#fff3ea', [0, 0.35, 0.12], [0.8, 0.03, 0.18])
      .box('#22163f', [0, 0.52, -0.16], [0.72, 0.5, 0.03])
      .box('#7c4a22', [0, 0.36, -0.06], [0.6, 0.03, 0.14]);
    for (const x of [-0.36, 0.36]) still.rod('#fff3ea', [x, 0.34, 0.1], [x, 0.78, 0.1], 0.018);
    const tones = ['#e2404e', '#ffc83d', '#58b6f0', '#7fd06a', '#ff8fb8', '#fff3ea'];
    [
      [-0.12, 0],
      [0, 0],
      [0.12, 0],
      [-0.06, 1],
      [0.06, 1],
      [0, 2],
    ].forEach(([x, row], n) =>
      still
        .can(tones[n], [x, 0.435 + row * 0.115, -0.05], 0.05, 0.108)
        .can('#d9d6ec', [x, 0.49 + row * 0.115, -0.05], 0.044, 0.008),
    );
    for (const [x, tone] of [
      [-0.25, '#ff9a4a'],
      [0.24, '#b98af5'],
      [0.31, '#ff9a4a'],
    ] as const)
      still.ball(tone, [x, 0.395, 0.12], 0.035);
    for (let n = 0; n < 8; n++)
      still.box(
        n % 2 ? '#fff3ea' : '#2f9f86',
        [-0.385 + n * 0.11, 0.82, 0.02],
        [0.11, 0.03, 0.42],
        [0.2, 0, 0],
      );
    moving({ kind: 'sway', speed: 2 }, [0, 0.86, 0.02]).star('#ffd76a', [0, 0.06, 0], 0.08);
    bulbs(
      lamps,
      Array.from({ length: 9 }, (_, n) => [-0.36 + n * 0.09, 0.755, 0.235]),
      0.018,
    );
  },
  pretzels: ({ still, lamps, moving }) => {
    const pretzel = (p: Parts, x: number, y: number, z: number, r: number, tone: string) => {
      p.ring(tone, [x - r * 0.62, y + r * 0.15, z], r * 0.62, r * 0.2)
        .ring(tone, [x + r * 0.62, y + r * 0.15, z], r * 0.62, r * 0.2)
        .rod(tone, [x - r * 0.7, y - r * 0.4, z], [x + r * 0.35, y - r * 0.85, z], r * 0.2)
        .rod(tone, [x + r * 0.7, y - r * 0.4, z], [x - r * 0.35, y - r * 0.85, z], r * 0.2);
    };
    still
      .box('#c9743a', [0, 0.2, 0], [0.7, 0.4, 0.36])
      .box('#ffe3b0', [0, 0.41, 0.03], [0.78, 0.04, 0.44])
      .box('#ffe3b0', [0, 0.22, 0.185], [0.5, 0.18, 0.01]);
    pretzel(still, 0, 0.23, 0.2, 0.07, '#8a4a1c');
    for (const x of [-0.33, 0.33]) still.rod('#fff3ea', [x, 0.42, 0.18], [x, 0.74, 0.18], 0.018);
    still.rod('#7c4a22', [-0.33, 0.64, 0.18], [0.33, 0.64, 0.18], 0.012);
    for (const x of [-0.2, 0, 0.2]) pretzel(still, x, 0.55, 0.18, 0.07, '#a85c24');
    for (let n = 0; n < 8; n++)
      still.box(
        n % 2 ? '#c9743a' : '#ffc83d',
        [-0.35 + n * 0.1, 0.76, 0.02],
        [0.1, 0.03, 0.46],
        [0.2, 0, 0],
      );
    pretzel(moving({ kind: 'sway', speed: 1.4 }, [0, 0.78, 0]), 0, 0.15, 0, 0.12, '#d98a3f');
    bulbs(
      lamps,
      Array.from({ length: 8 }, (_, n) => [-0.33 + n * 0.094, 0.7, 0.25]),
      0.018,
    );
  },
  swans: ({ still, lamps, moving }) => {
    still.can('#e0a963', [0, 0.03, 0], 0.55, 0.06).can('#3f8fd6', [0, 0.055, 0], 0.5, 0.03);
    const pond = moving({ kind: 'spin', speed: 0.3 });
    pond.can('#58b6f0', [0, 0.066, 0], 0.47, 0.02);
    for (let n = 0; n < 3; n++) {
      const a = (n / 3) * TAU;
      const at = (along: number, up: number): [number, number, number] => [
        Math.cos(a) * 0.29 - Math.sin(a) * along,
        up,
        Math.sin(a) * 0.29 + Math.cos(a) * along,
      ];
      pond
        .ball('#ffffff', at(0, 0.13), 0.1)
        .ball('#ffffff', at(0.09, 0.13), 0.085)
        .ball('#ffffff', at(-0.09, 0.13), 0.085)
        .rod('#ffffff', at(0.15, 0.13), at(0.19, 0.3), 0.024)
        .ball('#ffffff', at(0.2, 0.32), 0.04)
        .ball('#ff9a4a', at(0.245, 0.31), 0.02)
        .ball(['#f0833a', '#a8703f', '#6fc24f'][n], at(0.05, 0.26), 0.052)
        .ball(['#f4ece4', '#b3b1c4', '#ffb3c4'][n], at(-0.07, 0.26), 0.052);
    }
    bulbs(lamps, ring(18, 0.545, 0.075), 0.017);
  },
};

interface Moving {
  readonly object: Object3D;
  readonly motion: Motion;
  readonly home: readonly [number, number, number];
}

/** One ride: dark or lit, its glow round it, and what turns. */
export class Ride {
  readonly root = new Group();
  private readonly body = new MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
  private readonly bulbs = new MeshBasicMaterial({ vertexColors: true });
  private readonly glow: Sprite;
  private readonly moving: Moving[] = [];
  private light = 0;
  private goal = 0;
  /** Seconds of flicker left while the lamps come on. */
  private flicker = 0;
  private clock = 0;

  constructor(
    kit: Kit,
    readonly id: FairPart,
    halo: SpriteMaterial,
  ) {
    const still = new Parts(kit);
    const lamps = new Parts(kit);
    const riding = [new Parts(kit)];
    const movers: { parts: Parts; motion: Motion; home: readonly [number, number, number] }[] = [];
    BUILD[id]({
      still,
      lamps,
      riding,
      moving: (motion, home = [0, 0, 0]) => {
        const parts = new Parts(kit);
        movers.push({ parts, motion, home });
        return parts;
      },
    });
    const mesh = (
      key: string,
      parts: Parts,
      material: MeshStandardMaterial | MeshBasicMaterial,
    ) => {
      const baked = kit.bake(`ride-${id}-${key}`, () => parts.group);
      baked.material = material as MeshStandardMaterial;
      return baked;
    };
    this.root.add(mesh('still', still, this.body), mesh('lamps', lamps, this.bulbs));
    movers.forEach(({ parts, motion, home }, n) => {
      const object = new Group();
      object.position.set(...home);
      object.add(mesh(`move${n}`, parts, this.body));
      if (n === 0 && riding[0].group.children.length)
        object.add(mesh('riding', riding[0], this.bulbs));
      this.root.add(object);
      this.moving.push({ object, motion, home });
    });
    this.glow = new Sprite(halo.clone());
    this.glow.scale.set(1.9, 1.7, 1);
    this.glow.position.set(0, 0.5, -0.35);
    this.root.add(this.glow);
    this.paint();
  }

  /** Switches the lamps; `fresh` lets them flicker on. */
  set(lit: boolean, fresh: boolean) {
    const goal = lit ? 1 : 0;
    if (goal === this.goal && !fresh) return;
    this.goal = goal;
    if (fresh) this.flicker = 0.9;
    else this.light = goal;
    this.paint();
  }

  update(dt: number, t: number, calm: boolean) {
    if (this.light !== this.goal) {
      this.light = approach(this.light, this.goal, 3, dt);
      if (Math.abs(this.light - this.goal) < 0.01) this.light = this.goal;
      this.paint();
    } else if (this.flicker > 0) {
      this.paint();
    }
    if (this.flicker > 0) this.flicker = calm ? 0 : this.flicker - dt;
    // A ride runs as fast as its lamps are bright.
    if (!calm) this.clock += dt * this.light;
    for (const { object, motion, home } of this.moving) {
      const s = this.clock * motion.speed;
      switch (motion.kind) {
        case 'spin':
          object.rotation.y = s;
          break;
        case 'wheel':
          object.rotation.z = -s;
          break;
        case 'sway':
          object.rotation.z = Math.sin(s) * 0.09;
          break;
        case 'rock':
          object.rotation.z = Math.sin(s) * 0.55;
          break;
        case 'bob':
          object.position.y = home[1] + Math.abs(Math.sin(s)) * 0.035;
          break;
        case 'ride':
          object.position.x = Math.sin(s) * 0.17;
          break;
      }
    }
    if (this.light > 0 && !calm)
      this.glow.material.opacity =
        0.34 * this.light * (0.92 + 0.08 * Math.sin(t * 1.7 + this.id.length));
  }

  private paint() {
    const blink = this.flicker > 0 && Math.sin(this.flicker * 40) > 0.2 ? 0.35 : 1;
    const light = this.light * blink;
    this.body.color.copy(NIGHT).lerp(DAY, light);
    this.bulbs.color.copy(OFF).lerp(ON, light);
    this.glow.material.opacity = 0.34 * light;
    this.glow.visible = light > 0.01;
  }

  dispose() {
    this.body.dispose();
    this.bulbs.dispose();
    this.glow.material.dispose();
  }
}
const NIGHT = new Color('#4a4a86').multiplyScalar(0.55);
const DAY = new Color('#ffffff').multiplyScalar(1.25);
const OFF = new Color('#8a83b8').multiplyScalar(0.4);
const ON = new Color('#ffe9a0').multiplyScalar(1.6);

/** A soft round light, for halos and lamps. */
export function haloMaterial(color = '#ffc56a'): SpriteMaterial {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext('2d');
  if (pen) {
    const light = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
    light.addColorStop(0, 'rgba(255,255,255,1)');
    light.addColorStop(0.35, 'rgba(255,255,255,0.42)');
    light.addColorStop(1, 'rgba(255,255,255,0)');
    pen.fillStyle = light;
    pen.fillRect(0, 0, 128, 128);
  }
  return new SpriteMaterial({
    map: new CanvasTexture(canvas),
    color,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
}

export const makeRides = (kit: Kit, halo: SpriteMaterial): ReadonlyMap<FairPart, Ride> =>
  new Map(FAIR_PARTS.map((id) => [id, new Ride(kit, id, halo)]));

// ---- Sky and ground --------------------------------------------------------------------------------------

/** A night sky that glows over the horizon: a big sheet with its colours in its corners. */
export function makeNight(): Mesh {
  const geometry = new PlaneGeometry(1, 1, 1, 12);
  const position = geometry.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  const low = new Color('#c46aa0');
  const middle = new Color('#55408f');
  const high = new Color('#181338');
  const tone = new Color();
  for (let n = 0; n < position.count; n++) {
    const up = position.getY(n) + 0.5;
    if (up < 0.45) tone.copy(low).lerp(middle, up / 0.45);
    else tone.copy(middle).lerp(high, Math.min(1, (up - 0.45) / 0.45));
    tone.toArray(colors, n * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return new Mesh(
    geometry,
    new MeshBasicMaterial({ vertexColors: true, depthWrite: false, toneMapped: false }),
  );
}

export function makeStars(count: number, wide: number, high: number): Points {
  const at = new Float32Array(count * 3);
  for (let n = 0; n < count; n++) {
    at[n * 3] = (((n * 0.6180339) % 1) - 0.5) * wide;
    at[n * 3 + 1] = ((n * 0.7548776) % 1) * high;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(at, 3));
  return new Points(
    geometry,
    new PointsMaterial({
      color: '#fff3cf',
      size: 2.2,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      toneMapped: false,
    }),
  );
}

/** Round hills and a few dark trees behind the rides. */
export function makeHills(kit: Kit): Mesh {
  return kit.bake('hills', () => {
    const group = new Group();
    for (const [x, r, tone] of [
      [-26, 11, '#2c2a5c'],
      [-9, 14, '#322f66'],
      [10, 12, '#2c2a5c'],
      [27, 13, '#322f66'],
      [46, 12, '#2c2a5c'],
      [63, 14, '#322f66'],
      [82, 12, '#2c2a5c'],
    ] as const)
      group.add(kit.blob(kit.mat(tone), r, 3.2, 4, x, 0, 0));
    for (let n = 0; n < 28; n++) {
      const x = -30 + n * 4.3 + (n % 3);
      const h = 2 + (n % 4) * 0.5;
      const tree = new Mesh(new ConeGeometry(0.9, h, 9), kit.mat('#25285a'));
      tree.position.set(x, 1.6 + h / 2, 3.4);
      group.add(tree);
    }
    return group;
  });
}

/** Strings of small lamps between two poles: the bulbs shine in the four colours of the balls. */
export function makeString(kit: Kit, key: string, wide: number, sag: number, count: number): Mesh {
  return kit.bake(`string-${key}`, () => {
    const group = new Group();
    const wire = new TorusGeometry(1, 0.004, 4, 30, Math.PI);
    const cord = new Mesh(wire, kit.mat('#3a2d6b'));
    cord.rotation.z = Math.PI;
    cord.scale.set(wide / 2, sag, 1);
    group.add(cord);
    const tones = ['#ff8a94', '#7ab8ff', '#ffdf70', '#7fe09f'];
    for (let n = 1; n < count; n++) {
      const a = Math.PI + (n / count) * Math.PI;
      group.add(
        kit.blob(
          kit.mat(tones[n % 4]),
          0.055,
          0.07,
          0.055,
          (Math.cos(a) * wide) / 2,
          Math.sin(a) * sag - 0.05,
        ),
      );
    }
    return group;
  });
}
