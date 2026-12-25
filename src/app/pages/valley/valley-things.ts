import { Mesh } from 'three';
import type { ThingId } from '../../core/valley/lands';
import { SoftParts } from '../../shared/archipelago/soft-parts';
import type { Kit } from '../../shared/three/toy-kit';
import { CAVE_THINGS } from './models/cave';
import type { DrawThing } from './models/face';
import { LAGOON_THINGS } from './models/lagoon';
import { SKY_THINGS } from './models/sky';
import { SNOW_THINGS } from './models/snow';

/*
 * What a child can plant, about a unit and a half wide with its foot at the origin. Each is baked
 * into one mesh, so a full land stays cheap to draw.
 */

const WOOD = '#a4703f';
const BARK = '#80522e';
const LEAF = '#58b356';
const DEEP_LEAF = '#3f9a4c';

const MEADOW_THINGS = {
  flowers(p) {
    p.ball(DEEP_LEAF, [0, 0.04, 0], [0.62, 0.13, 0.48]);
    const bloom = ['#ff7fb0', '#ffd23f', '#ffffff', '#b78cf5', '#ff9d5c', '#ff7fb0', '#7cc7ff'];
    bloom.forEach((color, i) => {
      const angle = (i / 6) * Math.PI * 2;
      const [x, z] = i === 6 ? [0, 0] : [Math.cos(angle) * 0.42, Math.sin(angle) * 0.3];
      const y = i === 6 ? 0.66 : 0.42 + (i % 3) * 0.1;
      p.rod(DEEP_LEAF, [x * 0.7, 0, z * 0.7], [x, y, z], 0.025);
      for (let petal = 0; petal < 6; petal++) {
        const turn = (petal / 6) * Math.PI * 2;
        p.ball(
          color,
          [x + Math.cos(turn) * 0.1, y + Math.sin(turn) * 0.1, z + 0.02],
          [0.075, 0.075, 0.04],
        );
      }
      p.ball(color === '#ffd23f' ? '#ff9d3c' : '#ffcf3a', [x, y, z + 0.05], 0.06);
    });
  },
  mushroom(p) {
    const one = (x: number, z: number, s: number, cap: string) => {
      p.rod('#fff1da', [x, 0, z], [x, 0.55 * s, z], 0.17 * s, 0.13 * s);
      p.dome(cap, [x, 0.48 * s, z], [0.48 * s, 0.42 * s, 0.48 * s]);
      p.ball('#ffe9cf', [x, 0.49 * s, z], [0.4 * s, 0.05 * s, 0.4 * s]);
      for (const [dx, dy, dz] of [
        [0.16, 0.76, 0.26],
        [-0.2, 0.7, 0.3],
        [0.02, 0.86, 0.12],
        [0.34, 0.62, 0.16],
      ] as const)
        p.ball('#fffaf2', [x + dx * s, dy * s, z + dz * s], 0.065 * s);
    };
    one(-0.08, 0, 1.25, '#ee5a50');
    one(0.55, 0.2, 0.7, '#f58a4c');
    one(-0.55, 0.32, 0.5, '#ee5a50');
  },
  berries(p) {
    p.ball(DEEP_LEAF, [0, 0.34, 0], [0.62, 0.46, 0.5]);
    p.ball(LEAF, [0.36, 0.3, 0.12], [0.38, 0.34, 0.36]);
    p.ball(LEAF, [-0.36, 0.28, 0.14], [0.36, 0.32, 0.34]);
    p.ball('#6cc463', [0, 0.62, 0.05], [0.4, 0.3, 0.36]);
    for (let i = 0; i < 16; i++) {
      const angle = i * 2.4;
      const up = 0.16 + ((i * 0.37) % 0.62);
      const out = Math.sqrt(1 - (up / 0.95) ** 2) * 0.62;
      const [x, z] = [Math.sin(angle) * out, Math.abs(Math.cos(angle)) * 0.5 * out + 0.2];
      p.ball(i % 3 ? '#e8406a' : '#7a56d6', [x, up + 0.06, z], 0.075);
    }
  },
  log(p) {
    const turn = [0, 0, Math.PI / 2] as const;
    p.can(BARK, [0, 0.3, 0], 0.3, 1.25, turn);
    for (const side of [-1, 1]) {
      p.can('#e8c48f', [side * 0.63, 0.3, 0], 0.26, 0.03, turn);
      p.can('#c99a62', [side * 0.645, 0.3, 0], 0.17, 0.03, turn);
      p.can('#5a3a22', [side * 0.66, 0.3, 0], 0.11, 0.03, turn);
    }
    p.ball(LEAF, [-0.15, 0.57, 0.02], [0.42, 0.09, 0.22]);
    p.ball('#7bcf6a', [0.3, 0.55, 0.08], [0.24, 0.07, 0.17]);
    p.rod(BARK, [0.2, 0.5, 0], [0.42, 0.88, 0.02], 0.09, 0.07);
    p.ball(LEAF, [0.48, 0.94, 0.03], [0.16, 0.08, 0.1], [0, 0, 0.6]);
    p.ball('#7bcf6a', [0.36, 1, 0.03], [0.13, 0.07, 0.09], [0, 0, -0.5]);
    p.ball('#ff8a5c', [-0.42, 0.64, 0.12], [0.09, 0.06, 0.09]);
    p.ball('#ff8a5c', [-0.28, 0.66, 0.16], [0.07, 0.05, 0.07]);
  },
  lantern(p) {
    p.ball('#8b8f9c', [0, 0.05, 0], [0.4, 0.12, 0.34]);
    p.rod(WOOD, [0, 0, 0], [0, 1.6, 0], 0.075, 0.06);
    p.rod(WOOD, [0, 1.52, 0], [0.55, 1.62, 0], 0.05);
    p.rod(BARK, [0.5, 1.6, 0], [0.5, 1.42, 0], 0.02);
    p.can('#c4572f', [0.5, 1.4, 0], 0.17, 0.07);
    p.ball('#ffe07a', [0.5, 1.17, 0], [0.25, 0.25, 0.25]);
    p.ball('#fff6c9', [0.5, 1.17, 0.14], [0.15, 0.17, 0.12]);
    p.can('#c4572f', [0.5, 0.95, 0], 0.15, 0.06);
    p.ball(LEAF, [-0.2, 0.12, 0.2], [0.22, 0.13, 0.16]);
    for (const [x, y] of [
      [-0.35, 1.25],
      [0.1, 0.75],
      [0.85, 1.45],
    ] as const)
      p.ball('#fff3a6', [x, y, 0.25], 0.045);
  },
  pond(p) {
    p.ball('#d9c39a', [0, 0.02, 0], [0.98, 0.1, 0.72]);
    p.ball('#4db8e8', [0, 0.07, 0], [0.84, 0.075, 0.59]);
    p.ball('#8fdcf7', [-0.2, 0.12, 0.1], [0.42, 0.035, 0.2]);
    for (const [x, z, s] of [
      [0.35, 0.18, 1],
      [-0.42, -0.15, 0.8],
      [0.1, -0.3, 0.6],
    ] as const)
      p.can('#5cc06a', [x, 0.155, z], 0.2 * s, 0.025);
    p.ball('#ff9cc4', [0.35, 0.21, 0.18], [0.1, 0.07, 0.1]);
    p.ball('#ffd6e6', [0.35, 0.25, 0.18], [0.06, 0.06, 0.06]);
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * Math.PI * 2 + 0.3;
      p.ball(
        i % 2 ? '#b7bec9' : '#a2abb8',
        [Math.cos(angle) * 0.93, 0.07, Math.sin(angle) * 0.68],
        [0.14, 0.11, 0.12],
      );
    }
    for (const [x, tall] of [
      [-0.72, 0.95],
      [-0.6, 0.75],
      [-0.82, 0.68],
    ] as const) {
      p.rod('#4c9b4a', [x, 0, -0.42], [x + 0.03, tall, -0.42], 0.025);
      p.ball('#8a5a35', [x + 0.03, tall, -0.42], [0.05, 0.13, 0.05]);
    }
  },
  tree(p) {
    p.rod(BARK, [0, 0, 0], [0.04, 1, 0], 0.2, 0.14);
    p.rod(BARK, [0.02, 0.7, 0], [0.4, 1.15, 0.05], 0.09, 0.06);
    p.ball(DEEP_LEAF, [0, 1.42, -0.05], [0.8, 0.62, 0.7]);
    p.ball(LEAF, [0.42, 1.35, 0.12], [0.5, 0.44, 0.5]);
    p.ball(LEAF, [-0.44, 1.38, 0.14], [0.48, 0.42, 0.48]);
    p.ball('#74cb66', [0.02, 1.82, 0.05], [0.56, 0.42, 0.52]);
    for (const [x, y, z] of [
      [-0.62, 1.3, 0.5],
      [-0.2, 1.12, 0.62],
      [0.26, 1.42, 0.66],
      [0.66, 1.2, 0.5],
      [-0.3, 1.72, 0.54],
      [0.28, 1.86, 0.5],
    ] as const) {
      p.ball('#ee4a45', [x, y, z], 0.115);
      p.rod(BARK, [x, y + 0.09, z], [x + 0.02, y + 0.17, z], 0.015);
    }
    p.ball('#ee4a45', [0.5, 0.1, 0.4], 0.11);
  },
  hive(p) {
    p.rod(BARK, [-0.42, 0, 0], [-0.42, 1.5, 0], 0.09, 0.07);
    p.rod(BARK, [-0.42, 1.42, 0], [0.3, 1.52, 0], 0.07, 0.055);
    p.rod('#d9b36a', [0.12, 1.5, 0], [0.12, 1.3, 0], 0.03);
    const bands = [
      [1.26, 0.2],
      [1.08, 0.33],
      [0.88, 0.4],
      [0.68, 0.37],
      [0.5, 0.26],
    ] as const;
    bands.forEach(([y, r], i) => p.ball(i % 2 ? '#f7bd4b' : '#efa937', [0.12, y, 0], [r, 0.14, r]));
    p.ball('#5a3620', [0.12, 0.72, 0.36], [0.1, 0.1, 0.05]);
    for (const [x, y, z] of [
      [0.72, 1.25, 0.2],
      [-0.12, 0.4, 0.45],
      [0.62, 0.62, 0.35],
    ] as const) {
      p.ball('#ffd23f', [x, y, z], [0.095, 0.07, 0.07]);
      p.ball('#3a2a1c', [x + 0.03, y, z], [0.025, 0.073, 0.073]);
      p.ball('#ffffff', [x - 0.02, y + 0.09, z], [0.05, 0.05, 0.03]);
    }
    p.ball(LEAF, [-0.42, 1.56, 0], [0.3, 0.17, 0.24]);
    p.ball('#ffb52e', [0.2, 0.28, 0.1], [0.05, 0.08, 0.05]);
    p.can('#f2e3c4', [0.2, 0.1, 0.15], 0.17, 0.2);
    p.ball('#ffb52e', [0.2, 0.2, 0.15], [0.15, 0.05, 0.15]);
  },
} satisfies Partial<Record<ThingId, DrawThing>>;

const THINGS: Record<ThingId, DrawThing> = {
  ...MEADOW_THINGS,
  ...LAGOON_THINGS,
  ...SNOW_THINGS,
  ...CAVE_THINGS,
  ...SKY_THINGS,
};

/** What lies flat or stands like a house: no wind moves it. */
export const FLAT_THINGS: ReadonlySet<ThingId> = new Set<ThingId>([
  'pond',
  'log',
  'shells',
  'sandcastle',
  'chest',
  'rowboat',
  'lighthouse',
  'icerink',
  'igloo',
  'cabin',
  'sled',
  'spring',
  'cart',
  'geode',
  'belltower',
]);

export function buildThing(kit: Kit, id: ThingId): Mesh {
  const mesh = kit.bake(`thing:${id}`, () => {
    const parts = new SoftParts(kit);
    THINGS[id](parts);
    return parts.group;
  });
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
