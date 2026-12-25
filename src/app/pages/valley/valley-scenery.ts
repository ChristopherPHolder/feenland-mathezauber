import {
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three';
import type { LandId } from '../../core/valley/lands';
import type { Plant } from '../../shared/archipelago/climates';
import { addPlant } from '../../shared/archipelago/plants';
import { SoftParts } from '../../shared/archipelago/soft-parts';
import type { Kit } from '../../shared/three/toy-kit';
import { SHIP_SPOT } from './valley-layout';

/** How a land looks round its patches. */
interface Scenery {
  readonly sky: readonly [string, string];
  readonly ground: readonly [string, string];
  readonly soil: string;
  readonly crumb: string;
  readonly rim: string;
  /** Plants along the edge of the land, from the back row outwards. */
  readonly edge: readonly Plant[];
  readonly low: readonly Plant[];
  /** What lies round the flat middle: hills, the sea, a cliff over the clouds or cave walls. */
  readonly relief: Relief;
  /** The light: from above, from below, how much of it, and the sun with its strength. */
  readonly light: {
    readonly above: string;
    readonly below: string;
    readonly glow: number;
    readonly sun: string;
    readonly shine: number;
  };
}
type Relief = 'hills' | 'shore' | 'cliff' | 'cave';

export const SCENERY: Record<LandId, Scenery> = {
  meadow: {
    sky: ['#bfe6fb', '#f6fbe9'],
    ground: ['#8fd672', '#69bd62'],
    soil: '#a5734a',
    crumb: '#8d5f3b',
    rim: '#79c763',
    edge: ['oak', 'pine', 'blossom', 'oak', 'roundTree'],
    low: ['flowers', 'bush', 'tulip', 'rock', 'flowers', 'mushroom'],
    relief: 'hills',
    light: { above: '#fffaf0', below: '#8fbf8a', glow: 1.35, sun: '#fff0d6', shine: 2.2 },
  },
  lagoon: {
    sky: ['#8fdcf5', '#fff3d6'],
    ground: ['#fbe3a6', '#f3cf87'],
    soil: '#e0b26c',
    crumb: '#c9965a',
    rim: '#fff0c4',
    edge: ['palm', 'bush', 'palm', 'rock', 'palm'],
    low: ['flowers', 'rock', 'bush', 'flowers', 'rock'],
    relief: 'shore',
    light: { above: '#ffffff', below: '#e8cf9a', glow: 1.3, sun: '#fff0cc', shine: 2.3 },
  },
  snow: {
    sky: ['#9cc4ee', '#f4f1ff'],
    ground: ['#f7fbff', '#cfe0f5'],
    soil: '#a9c3e2',
    crumb: '#86a6cc',
    rim: '#ffffff',
    edge: ['snowPine', 'snowPine', 'pine', 'snowPine'],
    low: ['rock', 'snowPine', 'crystal', 'rock'],
    relief: 'hills',
    light: { above: '#f3f6ff', below: '#a9bfe6', glow: 1.15, sun: '#fff2e0', shine: 1.7 },
  },
  cave: {
    sky: ['#17122e', '#3a2f66'],
    ground: ['#5d5488', '#463d70'],
    soil: '#38305c',
    crumb: '#7ee0d2',
    rim: '#7a6fae',
    edge: ['crystal', 'glowMushroom', 'crystal', 'rock', 'crystal'],
    low: ['glowMushroom', 'crystal', 'rock', 'crystal', 'glowMushroom'],
    relief: 'cave',
    light: { above: '#d5ccff', below: '#5a4a96', glow: 2.3, sun: '#f0ecff', shine: 1.7 },
  },
  sky: {
    sky: ['#8ea8f5', '#ffd9ec'],
    ground: ['#b7ecc5', '#93d9bb'],
    soil: '#d6b6f0',
    crumb: '#b48fdd',
    rim: '#ffffff',
    edge: ['blossom', 'candy', 'blossom', 'bush'],
    low: ['flowers', 'candy', 'flowers', 'crystal'],
    relief: 'cliff',
    light: { above: '#ffffff', below: '#c9b2f0', glow: 1.35, sun: '#ffe9d6', shine: 2.1 },
  },
};

const SEA = -0.32;

/** Flat where things grow; what comes after that makes the land. */
export function groundHeight(land: LandId, x: number, z: number): number {
  const side = Math.max(0, Math.abs(x) - 5.6);
  const back = Math.max(0, -4.9 - z);
  const front = Math.max(0, z - 6);
  const away = side * side + back * back;
  const wave = Math.sin(x * 0.55 + 1) * 0.6 + Math.cos(z * 0.5 + x * 0.2) * 0.5;
  switch (SCENERY[land].relief) {
    case 'hills':
      return Math.min(1, away / 22) * (1.5 + wave) - front * 0.06;
    case 'shore':
      return 0.06 - Math.min(1, (away + front * 2) / (7 + wave * 2)) * 1.4;
    case 'cliff':
      return Math.max(0, away + front * front - 2.2 - wave * 0.6) ** 1.5 * -1.2;
    case 'cave':
      return Math.min(8, (away / 9) * (1.4 + wave * 0.4)) - front * 0.06;
  }
}

export function buildGround(land: LandId): Mesh {
  const { ground, relief } = SCENERY[land];
  const [light, deep] = ground.map((color) => new Color(color)) as [Color, Color];
  const cliff = new Color('#b79ae0');
  const shape = new PlaneGeometry(80, 60, 80, 60);
  shape.rotateX(-Math.PI / 2);
  shape.translate(0, 0, -8);
  const at = shape.getAttribute('position');
  const colors: number[] = [];
  const tint = new Color();
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i);
    const z = at.getZ(i);
    const y = groundHeight(land, x, z);
    at.setY(i, Math.max(-9, y));
    const patchy = 0.5 + 0.5 * Math.sin(x * 0.9 + Math.sin(z * 0.7) * 1.6) * Math.cos(z * 0.8);
    tint.copy(light).lerp(deep, patchy * 0.55 + Math.min(0.4, Math.max(0, y) * 0.2));
    if (relief === 'cliff' && y < -0.3) tint.copy(cliff);
    colors.push(tint.r, tint.g, tint.b);
  }
  shape.setAttribute('color', new Float32BufferAttribute(colors, 3));
  shape.computeVertexNormals();
  const mesh = new Mesh(shape, new MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  mesh.receiveShadow = true;
  return mesh;
}

/** The sea round the lagoon, or null where there is none. */
export function buildSea(land: LandId): Mesh | null {
  if (SCENERY[land].relief !== 'shore') return null;
  const shape = new PlaneGeometry(160, 120).rotateX(-Math.PI / 2).translate(0, SEA, -30);
  return new Mesh(
    shape,
    new MeshStandardMaterial({
      color: '#37bfd3',
      transparent: true,
      opacity: 0.82,
      roughness: 0.25,
    }),
  );
}

const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** Trees and bushes round the land. They never stand where something can be planted. */
export function buildEdge(kit: Kit, land: LandId): Mesh {
  const { edge, low, relief } = SCENERY[land];
  const mesh = kit.bake(`edge:${land}`, () => {
    const p = new SoftParts(kit);
    const random = dice(11);
    const put = (plant: Plant, x: number, z: number, size: number) => {
      const y = groundHeight(land, x, z);
      // Nothing grows in the sea, on the face of a cliff or where the ship is moored.
      const moored = Math.abs(x - SHIP_SPOT[0]) < 1.9 && z < -5.2 && z > -8.2;
      const dry = relief === 'shore' ? y > SEA + 0.1 : relief === 'cliff' ? y > -0.4 : y < 5;
      if (dry && !(moored && !low.includes(plant)))
        addPlant(p, plant, x, y - 0.04, z, size, random);
    };
    // Two rows behind the land, a loose wood on both sides and flowers in front of it.
    for (let i = 0; i < 15; i++) {
      const x = -13 + i * 1.86 + (random() - 0.5) * 0.7;
      put(edge[i % edge.length]!, x, -6.4 - random() * 1.1, 1.05 + random() * 0.4);
      put(edge[(i + 2) % edge.length]!, x + 0.9, -9 - random() * 1.6, 1.3 + random() * 0.5);
    }
    for (const side of [-1, 1])
      for (let i = 0; i < 11; i++) {
        const z = -4.6 + i * 1.25;
        const near = relief === 'shore' || relief === 'cliff' ? 6.1 : 7;
        put(edge[(i + (side > 0 ? 1 : 3)) % edge.length]!, side * (near + random()), z, 1.1);
        put(edge[(i * 2) % edge.length]!, side * (9.4 + random() * 1.6), z + 0.5, 1.35);
        put(low[i % low.length]!, side * (5.7 + random() * 0.5), z + 0.4, 0.95);
      }
    for (let i = 0; i < 9; i++) put(low[i % low.length]!, -4.6 + i * 1.15, -4.85, 0.9);
    for (let i = 0; i < 12; i++)
      put(low[(i * 5) % low.length]!, -6 + i * 1.1, 4.1 + (i % 3) * 0.8, 0.95);
    if (relief === 'shore') drawShore(p);
    if (relief === 'cliff') drawClouds(p, random);
    if (relief === 'cave') drawCrystalWalls(p, land, random);
    return p.group;
  });
  mesh.castShadow = mesh.receiveShadow = relief !== 'cliff';
  return mesh;
}

/** Little islands and a sail far out on the sea. */
function drawShore(p: SoftParts) {
  for (const [x, z, s] of [
    [-9.5, -12, 1.5],
    [1.5, -14.5, 1.2],
    [11, -11.5, 1.7],
  ] as const) {
    p.ball('#fbe3a6', [x, SEA - 0.1, z], [1.5 * s, 0.35 * s, 0.9 * s]);
    p.ball('#6cc46a', [x, SEA + 0.12 * s, z - 0.1], [0.9 * s, 0.45 * s, 0.55 * s]);
    p.rod('#a87545', [x, 0, z], [x + 0.3, 1.5 * s, z], 0.1);
    for (let leaf = 0; leaf < 6; leaf++) {
      const a = (leaf / 6) * Math.PI * 2;
      p.ball(
        '#3fae52',
        [x + 0.3 + Math.cos(a) * 0.4 * s, 1.5 * s, z + Math.sin(a) * 0.4 * s],
        [0.45 * s, 0.07 * s, 0.14 * s],
        [0, -a, -0.35],
      );
    }
  }
  // Foam along the beach.
  for (let i = 0; i < 26; i++) {
    const x = -13 + i;
    p.ball('#ffffff', [x, SEA + 0.02, -9.6 + Math.sin(i * 1.7) * 0.7], [0.5, 0.025, 0.09]);
  }
}

/** A sea of clouds under the sky isle. */
function drawClouds(p: SoftParts, random: () => number) {
  for (let i = 0; i < 120; i++) {
    const x = (random() - 0.5) * 44;
    const z = -26 + random() * 40;
    const inside = Math.abs(x) < 9.5 && z > -8.5;
    if (inside && z < 9) continue;
    const r = 1.1 + random() * 1.3;
    const color = ['#ffffff', '#f3ecff', '#ffeaf4', '#eaf1ff'][i % 4]!;
    p.ball(color, [x, -2.6 - random() * 1.4, z], [r * 1.5, r * 0.75, r]);
  }
}

/** Big crystals growing out of the cave's walls. */
function drawCrystalWalls(p: SoftParts, land: LandId, random: () => number) {
  const tints = ['#8f7bf0', '#5fd6e8', '#f08fd0', '#7a9bff'];
  const cluster = (x: number, z: number, lean: number, size: number, tint: string) => {
    const y = groundHeight(land, x, z);
    for (const [step, tall] of [
      [0, 1],
      [0.42, 0.62],
      [-0.4, 0.7],
    ] as const)
      p.gem(
        tint,
        [x + step * size, y + tall * size * 0.7, z],
        [0.26 * size, tall * size, 0.26 * size],
        [0.15, random(), lean + step * -0.7],
      );
  };
  for (let i = 0; i < 9; i++)
    cluster(-12 + i * 3 + random(), -8.6 - random(), random() * 0.4 - 0.2, 1.5, tints[i % 4]!);
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++)
      cluster(side * (8.4 + random()), -5 + i * 2.1, side * -0.4, 1.35, tints[(i + 1) % 4]!);
}

export function buildSoil(kit: Kit, land: LandId): Mesh {
  const { soil, crumb, rim } = SCENERY[land];
  const mesh = kit.bake(`soil:${land}`, () => {
    const p = new SoftParts(kit);
    p.ball(rim, [0, -0.02, 0], [0.86, 0.09, 0.66]);
    p.ball(soil, [0, 0.03, 0], [0.7, 0.09, 0.52]);
    for (const [x, z] of [
      [-0.3, 0.1],
      [0.22, 0.2],
      [0.1, -0.2],
      [-0.12, -0.05],
      [0.42, -0.04],
    ] as const)
      p.ball(crumb, [x, 0.1, z], [0.07, 0.035, 0.05]);
    return p.group;
  });
  mesh.receiveShadow = true;
  return mesh;
}

export const skyTexture = (land: LandId) => gradientTexture(SCENERY[land].sky);

/** A sky as a soft upright gradient. */
export function gradientTexture(colors: readonly [string, string]): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createLinearGradient(0, 0, 0, 128);
    colors.forEach((color, index) => gradient.addColorStop(index, color));
    context.fillStyle = gradient;
    context.fillRect(0, 0, 4, 128);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
