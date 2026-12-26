import { Group } from 'three';
import { seeded } from '../../core/random';
import { Heap } from '../../shared/three/heap';
import type { Kit } from '../../shared/three/toy-kit';
import type { LandId } from './wild-kinds';
import { DEPTH, groundOf, ROW } from './wild-layout';
import { AUTUMN, AUTUMN_HILLS, FOAM, LAND_LOOKS, SNOW, WATER, WATER_SIDE } from './wild-looks';
import { box } from '../../shared/three/toy-shapes';
import { group } from '../../shared/three/toy-things';

type Spot = readonly [x: number, y: number, z: number];
type Random = () => number;

const LEAF = { near: ['#4f9e4a', '#66b356'], far: ['#7fb884', '#93c795'] } as const;

function tree(heap: Heap, [x, y, z]: Spot, size: number, far = false, autumn = false) {
  const { near, far: pale } = autumn ? AUTUMN : LEAF;
  const [dark, light] = far ? pale : near;
  heap
    .rod('#8a6240', [x, y, z], [x, y + size * 0.9, z], size * 0.13, size * 0.09)
    .round(dark, [x, y + size * 1.25, z], [size * 0.55, size * 0.5, size * 0.45])
    .round(
      light,
      [x - size * 0.25, y + size * 1.5, z + 0.05],
      [size * 0.38, size * 0.35, size * 0.36],
    )
    .round(
      light,
      [x + size * 0.32, y + size * 1.4, z + 0.05],
      [size * 0.32, size * 0.3, size * 0.3],
    );
}
function fir(heap: Heap, [x, y, z]: Spot, size: number, far = false) {
  const color = far ? '#79ab86' : '#3f8a5a';
  heap.rod('#7d5a3c', [x, y, z], [x, y + size * 0.4, z], size * 0.1);
  for (let n = 0; n < 3; n++)
    heap.cone(color, [x, y + size * (0.6 + n * 0.42), z], size * (0.5 - n * 0.11), size * 0.75);
}
function acacia(heap: Heap, [x, y, z]: Spot, size: number) {
  heap
    .rod('#8a6240', [x, y, z], [x + size * 0.12, y + size * 0.9, z], size * 0.09, size * 0.06)
    .rod(
      '#8a6240',
      [x + size * 0.08, y + size * 0.6, z],
      [x - size * 0.3, y + size * 1.05, z],
      size * 0.05,
    )
    .round('#8fae4a', [x + size * 0.1, y + size * 1.15, z], [size * 0.85, size * 0.17, size * 0.5])
    .round(
      '#a3c05a',
      [x - size * 0.15, y + size * 1.27, z],
      [size * 0.5, size * 0.13, size * 0.35],
    );
}
function reeds(heap: Heap, [x, y, z]: Spot, size: number, random: Random) {
  for (let n = 0; n < 5; n++) {
    const at = x + (n - 2) * 0.13 * size;
    const high = size * (0.8 + random() * 0.6);
    const lean = (random() - 0.5) * 0.16;
    heap.rod('#5d9f45', [at, y, z], [at + lean, y + high, z], 0.03, 0.02);
    if (n % 2) heap.ball('#8a5a34', [at + lean, y + high, z], [0.055, 0.17, 0.055]);
  }
}
function rock(heap: Heap, [x, y, z]: Spot, size: number, color: string) {
  heap
    .round(color, [x, y + size * 0.2, z], [size * 0.6, size * 0.45, size * 0.45])
    .round(
      color,
      [x + size * 0.45, y + size * 0.1, z + 0.08],
      [size * 0.35, size * 0.28, size * 0.3],
    );
}
function iceberg(heap: Heap, [x, y, z]: Spot, size: number) {
  heap
    .cone('#f6fcff', [x, y + size * 0.6, z], size * 0.62, size * 1.3, [0, 0.4, 0.06])
    .cone(
      '#d9eefb',
      [x + size * 0.55, y + size * 0.4, z + 0.1],
      size * 0.45,
      size * 0.85,
      [0, 0, -0.1],
    );
}
function coral(heap: Heap, [x, y, z]: Spot, size: number, color: string) {
  for (const [dx, dy] of [
    [-0.35, 0.7],
    [0, 1],
    [0.35, 0.75],
  ] as const) {
    heap.rod(color, [x, y, z], [x + dx * size, y + dy * size, z], 0.09 * size, 0.06 * size);
    heap.ball(color, [x + dx * size, y + dy * size, z], 0.1 * size);
  }
}

interface Growth {
  readonly land: LandId;
  readonly wet: boolean;
  /** Behind the last step, and pale. */
  readonly far: boolean;
  readonly autumn: boolean;
}
/** What grows beside a step. */
function plantAt(heap: Heap, at: Spot, random: Random, { land, wet, far, autumn }: Growth) {
  const size = (far ? 1.15 : 1) * (0.9 + random() * 0.45);
  const roll = random();
  switch (land) {
    case 'pond':
      if (wet || roll < 0.45) return reeds(heap, at, size * 1.1, random);
      return tree(heap, at, size * 1.1, far);
    case 'meadow':
      return roll < 0.7
        ? tree(heap, at, size * 1.15, far, autumn)
        : rock(heap, at, size * 0.7, '#b9b4a8');
    case 'forest':
      return roll < 0.55 ? fir(heap, at, size * 1.3, far) : tree(heap, at, size * 1.3, far, autumn);
    case 'alps':
      return roll < 0.5 ? fir(heap, at, size * 1.05, far) : rock(heap, at, size * 0.85, '#aeb4c0');
    case 'sea':
      return rock(heap, at, size * (far ? 0.75 : 0.65), roll < 0.5 ? '#a39a8c' : '#b9b0a0');
    case 'kelp':
      return roll < 0.5
        ? coral(heap, at, size * 0.9, roll < 0.25 ? '#ff9c7a' : '#f7c14e')
        : rock(heap, at, size * 0.8, '#a8a38c');
    case 'savanna':
      return roll < 0.7 ? acacia(heap, at, size * 1.3) : rock(heap, at, size * 0.6, '#c08a4e');
    case 'ice':
      return iceberg(heap, at, size * (far ? 1.1 : 0.75));
  }
}

/** The steps of a land with everything that stands still, as one shape. `half` is half of the width. */
export function buildLand(
  kit: Kit,
  { land, water, half, autumn }: { land: LandId; water: readonly boolean[]; half: number; autumn: boolean }, // prettier-ignore
): Group {
  const heap = new Heap(kit);
  const random = seeded(land.length * 97 + water.length);
  const look = LAND_LOOKS[land];
  const tiers = water.length;
  water.forEach((wet, tier) => {
    const { y, z } = groundOf(tier);
    const top = wet ? WATER[tier]! : look.ground[tier]!;
    const last = tier === tiers - 1;
    // The lowest step comes far to the front, under the desk; the last one goes far back.
    const front = tier ? z + DEPTH / 2 : z + DEPTH / 2 + 14;
    const back = last ? z - DEPTH / 2 - 1.6 : z - DEPTH / 2 - 0.3;
    const deep = front - back;
    const at = (front + back) / 2;
    heap.root.add(
      box(
        kit.mat(wet ? WATER_SIDE : look.side),
        half * 2,
        1.1,
        deep - 0.12,
        [0, y - 0.62, at],
        0.02,
      ),
      box(
        kit.mat(top, { roughness: wet ? 0.35 : 0.9 }),
        half * 2,
        0.2,
        deep,
        [0, y - 0.1, at],
        0.09,
      ),
    );
    // The edge is never straight: turf hangs over it, or foam.
    if (tier || wet) {
      const edge = tier ? front : z + DEPTH / 2 + 0.2;
      for (let x = -half; x < half; x += 0.34 + random() * 0.3) {
        const size = 0.1 + random() * 0.12;
        if (tier) heap.ball(wet ? FOAM : top, [x, y - (wet ? 0.05 : 0.07), edge - 0.05], [size * 1.9, size * (wet ? 0.42 : 0.8), wet ? 0.09 : 0.11]); // prettier-ignore
        else if (random() < 0.4) heap.speck(FOAM, [x, y + 0.005, edge + random() * 1.4], [size * 2, 0.012, 0.035]); // prettier-ignore
      }
    }
    // Flowers, shells, crumbs of snow: only where nobody stands.
    for (let x = -half; x < half; x += 0.7 + random() * 0.9) {
      if (wet) {
        const far = z + (random() - 0.5) * DEPTH * 0.8;
        heap.speck(
          WATER[Math.min(3, tier + 1)]!,
          [x, y + 0.004, far],
          [0.2 + random() * 0.2, 0.01, 0.03],
        );
        continue;
      }
      const color = look.dots[Math.floor(random() * look.dots.length)]!;
      const to: Spot = [x, y + 0.05, front - 0.12 - random() * 0.12];
      // In front of the lowest step there is the pool; the flowers grow beside it.
      if (tier || Math.abs(x) > ROW / 2) heap.speck(color, tier ? to : [x, y + 0.04, z + DEPTH / 2 + 0.2 + random()], 0.055 + random() * 0.03); // prettier-ignore
    }
    // Beside the row there is room for more.
    for (const side of [-1, 1])
      for (let x = ROW / 2 + 1 + random() * 0.5; x < half; x += 1.5 + random() * 1.1)
        plantAt(heap, [side * x, y, z - 0.1 + random() * 0.3], random, { land, wet, far: false, autumn }); // prettier-ignore
  });
  const { y, z } = groundOf(tiers - 1);
  for (let x = -half + random(); x < half; x += 1.35 + random() * 1.1)
    if (random() < 0.8)
      plantAt(heap, [x, y - 0.05, z - DEPTH / 2 - 1.1], random, { land, wet: false, far: true, autumn }); // prettier-ignore
  return heap.root;
}

/** Hills, mountains or the horizon, far behind. */
export function buildFar(
  kit: Kit,
  { land, tiers, half, autumn }: { land: LandId; tiers: number; half: number; autumn: boolean }, // prettier-ignore
): Group {
  // prettier-ignore
  const heap = new Heap(kit);
  const random = seeded(land.length * 31 + tiers);
  const far = autumn && land !== 'alps' ? AUTUMN_HILLS : LAND_LOOKS[land].far;
  const { y, z } = groundOf(tiers - 1);
  far.forEach((color, row) => {
    const back = z - 5.5 + row * 1.6;
    for (let x = -half - 1; x < half + 1; x += 2.6 + random() * 1.6) {
      const high = (land === 'sea' || land === 'kelp' ? 0.9 : 1.9) * (1.15 - row * 0.35) * (0.75 + random() * 0.5); // prettier-ignore
      if (land === 'ice') heap.cone(color, [x, y + high * 0.5, back], 1.9, high * 2.2);
      else if (land === 'alps') {
        // Rock below, and snow on every top, also in summer.
        const top = high * 2.6;
        heap
          .cone(color, [x, y + high * 0.75, back], 2.1, top)
          .cone(SNOW, [x, y + high * 0.75 + top * 0.31, back + 0.04], 0.83, top * 0.39);
      } else heap.round(color, [x, y - 0.5, back], [2.5 + random(), high + 0.6, 0.5]);
    }
  });
  return heap.root;
}

/** Snow on every step, with a soft edge. Lowered by `SNOW_DEEP` it is out of sight. */
export const SNOW_DEEP = 0.24;
export function buildSnow(kit: Kit, { tiers, half }: { tiers: number; half: number }): Group {
  const heap = new Heap(kit);
  const random = seeded(tiers * 7 + 2);
  const snow = kit.mat(SNOW, { roughness: 0.95 });
  for (let tier = 0; tier < tiers; tier++) {
    const { z } = groundOf(tier);
    const front = tier ? z + DEPTH / 2 + 0.03 : z + DEPTH / 2 + 14;
    const back = tier === tiers - 1 ? z - DEPTH / 2 - 1.7 : z - DEPTH / 2 - 0.1;
    const sheet = group(box(snow, half * 2, 0.1, front - back, [0, 0.02, (front + back) / 2], 0.04)); // prettier-ignore
    sheet.name = `step ${tier}`;
    const one = new Heap(kit);
    for (let x = -half; x < half; x += 0.3 + random() * 0.35) {
      const size = 0.1 + random() * 0.1;
      if (tier) one.ball(SNOW, [x, 0, front - 0.06], [size * 2, size * 0.75, 0.12]);
      else one.ball(SNOW, [x, 0.03, z + DEPTH / 2 + 0.5 + random() * 2], [size * 2.6, size * 0.5, size]); // prettier-ignore
    }
    sheet.add(one.root);
    sheet.position.y = groundOf(tier).y;
    heap.root.add(sheet);
  }
  return heap.root;
}
