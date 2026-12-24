import { Group, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import { bunting } from '../../shared/archipelago/figures';
import type { Xyz } from '../../shared/archipelago/parts';
import { arch, SoftParts } from '../../shared/archipelago/soft-parts';
import type { Kit } from '../../shared/three/toy-kit';
import { PLATFORM } from './express-layout';
import { shaded } from './express-train';

const LEVEL: Xyz = [Math.PI / 2, 0, 0];

type Tree = 'round' | 'pine' | 'poplar' | 'palm' | 'blossom' | 'autumn';
type Extra = 'sheep' | 'rocks' | 'hay' | 'boat' | 'lavender' | 'pumpkins';
type Landmark = 'mill' | 'peaks' | 'farm' | 'lighthouse' | 'castle' | 'village';

/** The land a stop lies in; the flat scene has the same six (`express-map.ts`). */
export interface Land {
  readonly sky: readonly [top: string, low: string];
  readonly ground: string;
  readonly lawn: string;
  readonly far: string;
  readonly near: string;
  readonly tree: Tree;
  readonly extra: Extra;
  readonly landmark: Landmark;
}
export const LANDS: readonly Land[] = [
  {
    sky: ['#7cc6f2', '#e2f5ff'],
    ground: '#8fcf6a',
    lawn: '#7fc25c',
    far: '#a5d49a',
    near: '#7dbd66',
    tree: 'round',
    extra: 'sheep',
    landmark: 'mill',
  },
  {
    sky: ['#8dbdec', '#eef6ff'],
    ground: '#86c78c',
    lawn: '#74b87c',
    far: '#8fb0d6',
    near: '#62a57c',
    tree: 'pine',
    extra: 'rocks',
    landmark: 'peaks',
  },
  {
    sky: ['#ffc98a', '#fff2d4'],
    ground: '#e8cb6c',
    lawn: '#b9c763',
    far: '#ecc489',
    near: '#cdbd62',
    tree: 'poplar',
    extra: 'hay',
    landmark: 'farm',
  },
  {
    sky: ['#77d2e6', '#e6fbf6'],
    ground: '#93d59a',
    lawn: '#7cc78a',
    far: '#5fbfd6',
    near: '#5fae84',
    tree: 'palm',
    extra: 'boat',
    landmark: 'lighthouse',
  },
  {
    sky: ['#9f9be8', '#f6e4fa'],
    ground: '#a3cc8a',
    lawn: '#8dbf7d',
    far: '#b3a9e0',
    near: '#86b388',
    tree: 'blossom',
    extra: 'lavender',
    landmark: 'castle',
  },
  {
    sky: ['#ffa98c', '#ffeeda'],
    ground: '#d3b45a',
    lawn: '#a9b257',
    far: '#e6a48c',
    near: '#b09a58',
    tree: 'autumn',
    extra: 'pumpkins',
    landmark: 'village',
  },
];

export function buildTree(kit: Kit, tree: Tree): Mesh {
  return shaded(
    kit.bake(`tree-${tree}`, () => {
      const p = new SoftParts(kit);
      const trunk = '#8a5a36';
      if (tree === 'pine') {
        p.rod(trunk, [0, 0, 0], [0, 0.4, 0], 0.09);
        for (const [y, r, h, c] of [
          [0.6, 0.52, 0.72, '#2f7f5a'],
          [0.98, 0.41, 0.64, '#38916a'],
          [1.34, 0.28, 0.56, '#46a67a'],
        ] as const)
          p.cone(c, [0, y, 0], r, h);
      } else if (tree === 'poplar') {
        p.rod(trunk, [0, 0, 0], [0, 0.4, 0], 0.07);
        p.ball('#7fa83e', [0, 1.05, 0], [0.26, 0.86, 0.26]);
        p.ball('#94bb4c', [-0.05, 1.2, 0.08], [0.18, 0.6, 0.2]);
      } else if (tree === 'palm') {
        p.rod(trunk, [0, 0, 0], [0.1, 0.62, 0], 0.09, 0.075);
        p.rod(trunk, [0.1, 0.62, 0], [0.3, 1.18, 0], 0.075, 0.06);
        for (let leaf = 0; leaf < 7; leaf++) {
          const turn = (leaf / 7) * Math.PI * 2;
          const [x, z] = [Math.cos(turn), Math.sin(turn)];
          p.ball(
            leaf % 2 ? '#3f9f5c' : '#55b56c',
            [0.3 + x * 0.32, 1.18, z * 0.32],
            [0.36, 0.045, 0.11],
            [0, -turn, 0],
          );
          p.ball('#3f9f5c', [0.3 + x * 0.6, 1.08, z * 0.6], [0.14, 0.12, 0.07], [0, -turn, 0]);
        }
        p.ball('#7a4a2a', [0.26, 1.1, 0.1], 0.07).ball('#7a4a2a', [0.37, 1.08, 0.06], 0.07);
      } else {
        const [dark, light] = {
          round: ['#4f9f45', '#6cbc55'],
          blossom: ['#e58fb8', '#ffc0da'],
          autumn: ['#d9702e', '#f2a03c'],
        }[tree] as [string, string];
        p.rod(trunk, [0, 0, 0], [0, 0.72, 0], 0.1, 0.07);
        p.rod(trunk, [0, 0.45, 0], [0.24, 0.8, 0], 0.05, 0.04);
        for (const [x, y, z, r, c] of [
          [0, 1.02, 0, 0.44, dark],
          [-0.3, 0.86, 0.08, 0.3, dark],
          [0.32, 0.92, 0.04, 0.32, dark],
          [-0.08, 1.24, 0.12, 0.34, light],
          [0.2, 1.12, 0.22, 0.24, light],
        ] as const)
          p.ball(c, [x, y, z], [r, r * 0.9, r]);
      }
      return p.group;
    }),
  );
}

export function buildExtra(kit: Kit, extra: Extra): Mesh {
  return shaded(
    kit.bake(`extra-${extra}`, () => {
      const p = new SoftParts(kit);
      switch (extra) {
        case 'sheep':
          for (const [x, z, s] of [
            [0, 0, 1],
            [0.9, -0.3, 0.8],
          ] as const) {
            for (const [dx, dy, dz] of [
              [0, 0.34, 0],
              [-0.16, 0.38, 0.05],
              [0.16, 0.38, 0.03],
              [0, 0.46, 0.04],
            ] as const)
              p.ball('#fffaf0', [x + dx * s, dy * s, z + dz * s], 0.2 * s);
            p.ball('#4a3a3a', [x - 0.36 * s, 0.42 * s, z + 0.08], [0.11 * s, 0.13 * s, 0.1 * s]);
            for (const dx of [-0.13, 0.13])
              p.rod(
                '#4a3a3a',
                [x + dx * s, 0, z + 0.06],
                [x + dx * s, 0.24 * s, z + 0.06],
                0.03 * s,
              );
          }
          break;
        case 'rocks':
          p.ball('#a7b0bd', [0, 0.14, 0], [0.4, 0.28, 0.3]);
          p.ball('#c1c9d3', [0.36, 0.09, 0.1], [0.24, 0.17, 0.2]);
          p.ball('#7fbf8a', [-0.06, 0.34, 0.04], [0.2, 0.06, 0.16]);
          break;
        case 'hay':
          p.can('#f0c95a', [0, 0.32, 0], 0.32, 0.56, LEVEL);
          p.ring('#c99a2e', [0, 0.32, 0.285], 0.2, 0.02).ring(
            '#c99a2e',
            [0, 0.32, 0.285],
            0.1,
            0.02,
          );
          p.can('#e6bb48', [0.86, 0.28, -0.24], 0.28, 0.5, LEVEL);
          break;
        case 'boat':
          p.ball('#4fb3d0', [0.1, -0.02, 0], [1.2, 0.05, 0.42]);
          p.ball('#8fdcea', [-0.2, 0.01, 0.06], [0.6, 0.03, 0.16]);
          p.ball('#c8372d', [0.1, 0.1, 0], [0.4, 0.14, 0.16]);
          p.rod('#8a5530', [0.1, 0.16, 0], [0.1, 0.92, 0], 0.025);
          p.slab(
            '#fff6e0',
            [
              [0, 0],
              [0.42, 0],
              [0, 0.62],
            ],
            0.03,
            [0.13, 0.24, 0],
            undefined,
            0.008,
          );
          break;
        case 'lavender':
          for (let row = 0; row < 3; row++)
            for (let bush = 0; bush < 5; bush++)
              p.ball(
                bush % 2 ? '#8a6fd0' : '#a58be4',
                [bush * 0.28 - 0.56 + row * 0.08, 0.1, row * 0.3 - 0.3],
                [0.16, 0.17, 0.12],
              );
          break;
        case 'pumpkins':
          for (const [x, z, r] of [
            [0, 0, 0.24],
            [0.44, 0.14, 0.17],
            [-0.36, 0.18, 0.15],
          ] as const) {
            for (const dx of [-0.45, 0, 0.45])
              p.ball(
                dx ? '#e5782a' : '#f79440',
                [x + dx * r, r * 0.75, z],
                [r * 0.66, r * 0.8, r * 0.9],
              );
            p.rod('#5b7a34', [x, r * 1.4, z], [x + 0.03, r * 1.85, z], 0.025);
          }
      }
      return p.group;
    }),
  );
}

/** What stands far away on the hills of each land; about 3 high. */
export function buildLandmark(kit: Kit, landmark: Landmark): Mesh {
  return kit.bake(`landmark-${landmark}`, () => {
    const p = new SoftParts(kit);
    const window = '#ffe9a0';
    switch (landmark) {
      case 'mill':
        p.rod('#fff3dc', [0, 0, 0], [0, 1.7, 0], 0.55, 0.36);
        p.cone('#c8372d', [0, 1.98, 0], 0.48, 0.6);
        p.slab('#7a4a2a', arch(0.24, 0.42), 0.05, [0, 0.02, 0.54]);
        p.ball(window, [0, 1.1, 0.42], [0.1, 0.12, 0.05]);
        for (let blade = 0; blade < 4; blade++) {
          const turn = (blade / 4) * Math.PI * 2 + 0.5;
          const [x, y] = [Math.cos(turn), Math.sin(turn)];
          p.rod('#8a5530', [0, 1.62, 0.5], [x * 1.05, 1.62 + y * 1.05, 0.5], 0.03);
          p.block(
            '#fffaf0',
            [x * 0.66 - y * 0.1, 1.62 + y * 0.66 + x * 0.1, 0.5],
            [0.72, 0.22, 0.03],
            [0, 0, turn],
          );
        }
        p.ball('#ffcb3d', [0, 1.62, 0.54], 0.09);
        break;
      case 'peaks':
        for (const [x, r, h] of [
          [-1.5, 1.2, 2.3],
          [0, 1.5, 3],
          [1.6, 1.1, 2],
        ] as const) {
          p.cone('#8396b8', [x, h / 2, 0], r, h);
          p.cone('#ffffff', [x, h * 0.835, 0], r * 0.36, h * 0.36);
        }
        break;
      case 'farm':
        p.block('#c8372d', [0, 0.45, 0], [1.3, 0.9, 0.8]);
        p.slab(
          '#7a3a2a',
          [
            [-0.8, 0.85],
            [0.8, 0.85],
            [0.42, 1.35],
            [0, 1.52],
            [-0.42, 1.35],
          ],
          0.95,
          [0, 0, 0],
        );
        p.slab('#fff3dc', arch(0.4, 0.55), 0.04, [0, 0, 0.42]);
        p.can('#d5dbe0', [1.15, 0.8, 0], 0.34, 1.6).dome('#9fb0bd', [1.15, 1.6, 0], 0.34);
        break;
      case 'lighthouse':
        p.ball('#a7b0bd', [0, 0.05, 0], [0.9, 0.3, 0.5]);
        for (let band = 0; band < 5; band++)
          p.rod(
            band % 2 ? '#ffffff' : '#d8433b',
            [0, 0.2 + band * 0.38, 0],
            [0, 0.6 + band * 0.38, 0],
            0.42 - band * 0.04,
            0.38 - band * 0.04,
          );
        p.can('#3b4a5c', [0, 2.13, 0], 0.32, 0.06);
        p.can(window, [0, 2.3, 0], 0.18, 0.3);
        p.cone('#d8433b', [0, 2.58, 0], 0.28, 0.28);
        break;
      case 'castle':
        p.block('#f3e6f7', [0, 0.6, 0], [1.5, 1.2, 0.6]);
        for (const [x, h, r] of [
          [-0.85, 1.7, 0.28],
          [0.85, 1.7, 0.28],
          [0, 2.2, 0.32],
        ] as const) {
          p.can('#fff6fb', [x, h / 2, 0.1], r, h);
          p.cone('#8a5fd0', [x, h + 0.35, 0.1], r * 1.25, 0.75);
          p.ball('#ffcb3d', [x, h + 0.76, 0.1], 0.06);
          p.ball(window, [x, h * 0.78, 0.1 + r], [0.07, 0.11, 0.03]);
        }
        p.slab('#7a4a2a', arch(0.42, 0.6), 0.05, [0, 0, 0.42]);
        break;
      case 'village':
        for (const [x, w, h, c] of [
          [-1.2, 0.7, 0.6, '#fff0d8'],
          [1.1, 0.8, 0.65, '#ffe3c8'],
          [0, 0.7, 1.25, '#fff6e6'],
        ] as const) {
          p.block(c, [x, h / 2, 0], [w, h, 0.6]);
          p.slab(
            '#b5452f',
            [
              [-w * 0.62, h],
              [w * 0.62, h],
              [0, h + (x ? 0.42 : 0.9)],
            ],
            0.7,
            [x, 0, 0],
          );
          p.ball(window, [x, h * 0.6, 0.31], [0.09, 0.12, 0.03]);
        }
    }
    return p.group;
  });
}

export function buildCloud(kit: Kit): Mesh {
  return kit.bake('cloud', () => {
    const p = new SoftParts(kit);
    for (const [x, y, r] of [
      [0, 0, 0.5],
      [-0.55, -0.12, 0.34],
      [0.55, -0.1, 0.38],
      [0.95, -0.2, 0.22],
      [-0.92, -0.22, 0.2],
      [0.2, 0.2, 0.36],
    ] as const)
      p.ball('#ffffff', [x, y, 0], [r, r * 0.78, r * 0.6]);
    return p.group;
  });
}

/** Flowers and tufts beside the line; they show how fast the train goes. */
export function buildTuft(kit: Kit, kind: number): Mesh {
  return kit.bake(`tuft-${kind}`, () => {
    const p = new SoftParts(kit);
    const color = ['#ff7f9f', '#ffd84a', '#ffffff', '#b58cf0'][kind % 4]!;
    for (const [x, z] of [
      [0, 0],
      [0.16, 0.08],
      [-0.14, 0.1],
    ] as const) {
      p.rod('#4f9a3e', [x, 0, z], [x * 1.2, 0.17, z], 0.014);
      p.ball(color, [x * 1.2, 0.19, z], [0.06, 0.04, 0.06]).ball(
        '#ffb52e',
        [x * 1.2, 0.215, z],
        0.024,
      );
    }
    return p.group;
  });
}

export function buildPole(kit: Kit): Mesh {
  return shaded(
    kit.bake('pole', () => {
      const p = new SoftParts(kit);
      p.rod('#8a6a4c', [0, 0, 0], [0, 2.1, 0], 0.045, 0.035);
      p.block('#8a6a4c', [0, 1.92, 0], [0.62, 0.05, 0.05], undefined, 0.015);
      for (const x of [-0.26, 0, 0.26]) p.ball('#e8f4f7', [x, 1.99, 0], [0.035, 0.05, 0.035]);
      return p.group;
    }),
  );
}

export interface StationModel {
  readonly root: Group;
  /** The hand of the station clock. */
  readonly hand: Mesh;
  readonly arm: Mesh;
  readonly red: Mesh;
  readonly green: Mesh;
}

/** The platform with its house, lamps, bench and signal. The last stop has a grand glass roof. */
export function buildStation(kit: Kit, grand: boolean, roof: string, wide: number): StationModel {
  const root = new Group();
  const { y, back, front } = PLATFORM;
  const deep = front - back;
  const middle = (back + front) / 2;
  const platform = kit.bake(`platform-${wide}`, () => {
    const p = new SoftParts(kit);
    p.block('#b9866a', [0, y - 0.24, middle], [wide, 0.4, deep], undefined, 0.02);
    p.block('#e6d8c3', [0, y - 0.03, middle], [wide + 0.04, 0.08, deep + 0.06], undefined, 0.02);
    p.block('#fffaf0', [0, y + 0.006, back + 0.09], [wide, 0.02, 0.13], undefined, 0.004);
    p.block('#fffaf0', [0, y + 0.006, front - 0.06], [wide, 0.02, 0.05], undefined, 0.004);
    // Joints between the slabs.
    for (let x = -wide / 2 + 0.8; x < wide / 2; x += 0.8)
      p.block(
        '#cdbba2',
        [x, y + 0.009, middle + 0.05],
        [0.018, 0.008, deep - 0.4],
        undefined,
        0.002,
      );
    return p.group;
  });
  platform.receiveShadow = true;
  root.add(platform);

  const house = new Group();
  house.position.set(0, -0.1, -2.35);
  root.add(house);
  house.add(
    shaded(
      kit.bake(`station-${grand}-${roof}`, () => {
        const p = new SoftParts(kit);
        const wall = grand ? '#fff3dc' : '#ffe9c9';
        const long = grand ? 5.4 : 3.2;
        p.block('#b98a6a', [0, 0.12, 0], [long + 0.2, 0.24, 1.3], undefined, 0.04);
        p.block(wall, [0, 0.95, 0], [long, 1.6, 1.1], undefined, 0.05);
        // The roof over the whole house, with a gable for the clock.
        const eave = long / 2 + 0.28;
        p.slab(
          roof,
          [
            [-eave, 0],
            [eave, 0],
            [eave - 0.55, 0.62],
            [-eave + 0.55, 0.62],
          ],
          1.5,
          [0, 1.72, 0],
          undefined,
          0.05,
        );
        p.slab(
          wall,
          [
            [-0.72, 0],
            [0.72, 0],
            [0.72, 0.5],
            [0, 1.12],
            [-0.72, 0.5],
          ],
          0.4,
          [0, 1.62, 0.5],
        );
        for (const side of [-1, 1])
          p.block(roof, [side * 0.4, 2.52, 0.52], [1.04, 0.09, 0.62], [0, 0, -side * 0.71], 0.03);
        for (let at = -1; at <= 1; at++) {
          const x = at * (grand ? 1.75 : 1.02);
          p.slab('#fff8ea', arch(0.56, 0.98), 0.05, [x, 0.4, 0.55]);
          p.slab(at ? '#8fd0ee' : '#7a4a2a', arch(0.44, 0.86), 0.05, [x, 0.44, 0.57]);
          if (at) p.block('#fff8ea', [x, 0.86, 0.6], [0.035, 0.8, 0.03]);
          if (at) p.block('#fff8ea', [x, 0.86, 0.6], [0.44, 0.035, 0.03]);
          if (at) {
            p.block('#8a5530', [x, 0.36, 0.64], [0.62, 0.11, 0.16], undefined, 0.02);
            for (const dx of [-0.2, 0, 0.2]) p.ball('#ff7f9f', [x + dx, 0.45, 0.66], 0.07);
          }
        }
        // A chimney with a pot, and flags at the last stop.
        p.block('#b5654a', [-long / 2 + 0.7, 2.5, -0.2], [0.26, 0.56, 0.26], undefined, 0.03);
        p.can('#8a4a34', [-long / 2 + 0.7, 2.82, -0.2], 0.1, 0.12);
        if (grand) {
          for (const side of [-1, 1]) {
            p.can('#fff3dc', [side * 2.75, 1.25, 0.15], 0.44, 2.5);
            p.cone(roof, [side * 2.75, 2.9, 0.15], 0.6, 0.9);
            p.ball('#ffcb3d', [side * 2.75, 3.38, 0.15], 0.08);
            p.slab('#8fd0ee', arch(0.3, 0.6), 0.05, [side * 2.75, 1.5, 0.58]);
          }
          bunting(p, [-2.7, 2.35, 0.8], [2.7, 2.35, 0.8], 13, [
            '#ff6f91',
            '#ffd35c',
            '#6fc3e8',
            '#8fd46b',
            '#b98be0',
          ]);
        }
        // The clock in the gable.
        p.can('#ffcb3d', [0, 2.2, 0.7], 0.3, 0.07, LEVEL);
        p.can('#ffffff', [0, 2.2, 0.73], 0.25, 0.05, LEVEL);
        for (let hour = 0; hour < 12; hour++) {
          const turn = (hour / 12) * Math.PI * 2;
          p.ball(
            '#3b2b28',
            [Math.sin(turn) * 0.2, 2.2 + Math.cos(turn) * 0.2, 0.76],
            [0.016, 0.016, 0.006],
          );
        }
        return p.group;
      }),
    ),
  );
  const hand = kit.bake('clock-hand', () => {
    const p = new SoftParts(kit);
    p.rod('#c8202f', [0, -0.05, 0], [0, 0.19, 0], 0.02, 0.012).ball('#3b2b28', [0, 0, 0], 0.032);
    return p.group;
  });
  hand.position.set(0, 2.2, 0.785);
  house.add(hand);

  const lamp = () =>
    shaded(
      kit.bake('lamp-post', () => {
        const p = new SoftParts(kit);
        p.can('#2f5f54', [0, 0.06, 0], 0.1, 0.12);
        p.rod('#2f5f54', [0, 0.1, 0], [0, 1.5, 0], 0.045, 0.032);
        p.ring('#2f5f54', [0, 1.34, 0], 0.06, 0.02, LEVEL);
        p.ball('#fff3b0', [0, 1.64, 0], [0.13, 0.15, 0.13]);
        p.cone('#2f5f54', [0, 1.82, 0], 0.17, 0.14);
        p.ball('#ffcb3d', [0, 1.91, 0], 0.035);
        return p.group;
      }),
    );
  for (const x of [-3, 3]) {
    const post = lamp();
    post.position.set(x, -0.1, -1.15);
    root.add(post);
  }

  // The signal: an arm that falls and a lamp that turns from red to green when the train may go.
  const signal = new Group();
  const mast = shaded(
    kit.bake('signal-mast', () => {
      const p = new SoftParts(kit);
      p.rod('#ffffff', [0, 0, 0], [0, 2.1, 0], 0.045);
      p.block('#3b2b28', [0.1, 1.62, 0.02], [0.16, 0.38, 0.1], undefined, 0.03);
      p.ball('#ffcb3d', [0, 2.15, 0], 0.07);
      return p.group;
    }),
  );
  const arm = shaded(
    kit.bake('signal-arm', () => {
      const p = new SoftParts(kit);
      p.block('#d3283a', [-0.3, 0, 0], [0.6, 0.15, 0.03], undefined, 0.01);
      p.block('#ffffff', [-0.44, 0, 0.004], [0.07, 0.152, 0.03], undefined, 0.004);
      return p.group;
    }),
  );
  arm.position.set(0, 1.98, 0.06);
  const glow = (color: string, at: number) => {
    const p = kit.blob(
      kit.mat(color, { emissive: color, emissiveIntensity: 1.1, roughness: 0.4 }),
      0.055,
      0.055,
      0.03,
      0.1,
      at,
      0.07,
    );
    return p;
  };
  const red = glow('#ff4a4a', 1.71);
  const green = glow('#37d67a', 1.54);
  signal.add(mast, arm, red, green);
  signal.position.set(0, -0.1, -0.95);
  signal.name = 'signal';
  root.add(signal);
  return { root, hand, arm, red, green };
}

const STEAM_VERTEX = /* glsl */ `
  varying vec2 at;
  void main() {
    at = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const STEAM_FRAGMENT = /* glsl */ `
  varying vec2 at;
  uniform float drift;
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(41.3, 289.1))) * 9871.7);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  float puffs(vec2 p) {
    return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.3 + noise(p * 4.3 + 3.0) * 0.15;
  }
  void main() {
    vec2 p = at * vec2(8.0, 5.0) + vec2(0.0, drift);
    float thick = puffs(p);
    // Ragged at both ends, whole in the middle.
    float end = min(at.x, 1.0 - at.x);
    float alpha = smoothstep(0.0, 0.07, end - thick * 0.11);
    float light = smoothstep(0.25, 0.75, puffs(p + vec2(0.35, -0.45)) * 0.6 + thick * 0.4);
    gl_FragColor = vec4(mix(vec3(0.76, 0.83, 0.92), vec3(1.0), light), alpha);
    #include <colorspace_fragment>
  }
`;
/** Steam, soft as mist: for a moment it hides the train, which comes out somewhere else. */
export function buildSteamBank(): Mesh<PlaneGeometry, ShaderMaterial> {
  const bank = new Mesh(
    new PlaneGeometry(9.2, 5.6),
    new ShaderMaterial({
      uniforms: { drift: { value: 0 } },
      vertexShader: STEAM_VERTEX,
      fragmentShader: STEAM_FRAGMENT,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    }),
  );
  bank.renderOrder = 50;
  return bank;
}
