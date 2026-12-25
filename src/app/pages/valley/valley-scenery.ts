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

/** How a land looks round its patches. */
interface Scenery {
  readonly sky: readonly [string, string];
  readonly ground: readonly [string, string];
  readonly soil: string;
  readonly rim: string;
  /** Plants along the edge of the land, from the back row outwards. */
  readonly edge: readonly Plant[];
  readonly low: readonly Plant[];
}

export const SCENERY: Record<LandId, Scenery> = {
  meadow: {
    sky: ['#bfe6fb', '#f6fbe9'],
    ground: ['#8fd672', '#69bd62'],
    soil: '#a5734a',
    rim: '#79c763',
    edge: ['oak', 'pine', 'blossom', 'oak', 'roundTree'],
    low: ['flowers', 'bush', 'tulip', 'rock', 'flowers', 'mushroom'],
  },
};

/** Flat where things grow, rolling hills all round. */
export function groundHeight(x: number, z: number): number {
  const side = Math.max(0, Math.abs(x) - 5.6);
  const back = Math.max(0, -4.9 - z);
  const front = Math.max(0, z - 6);
  const rise = Math.min(1, (side * side + back * back) / 22);
  return (
    rise * (1.5 + Math.sin(x * 0.55 + 1) * 0.6 + Math.cos(z * 0.5 + x * 0.2) * 0.5) - front * 0.06
  );
}

export function buildGround(land: LandId): Mesh {
  const [light, deep] = SCENERY[land].ground.map((color) => new Color(color)) as [Color, Color];
  const shape = new PlaneGeometry(80, 60, 80, 60);
  shape.rotateX(-Math.PI / 2);
  shape.translate(0, 0, -8);
  const at = shape.getAttribute('position');
  const colors: number[] = [];
  const tint = new Color();
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i);
    const z = at.getZ(i);
    at.setY(i, groundHeight(x, z));
    const patchy = 0.5 + 0.5 * Math.sin(x * 0.9 + Math.sin(z * 0.7) * 1.6) * Math.cos(z * 0.8);
    tint.copy(light).lerp(deep, patchy * 0.55 + Math.min(0.4, groundHeight(x, z) * 0.2));
    colors.push(tint.r, tint.g, tint.b);
  }
  shape.setAttribute('color', new Float32BufferAttribute(colors, 3));
  shape.computeVertexNormals();
  const ground = new Mesh(shape, new MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  ground.receiveShadow = true;
  return ground;
}

/** Trees and bushes round the land. They never stand where something can be planted. */
export function buildEdge(kit: Kit, land: LandId): Mesh {
  const { edge, low } = SCENERY[land];
  const mesh = kit.bake(`edge:${land}`, () => {
    const p = new SoftParts(kit);
    let seed = 11;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const put = (plant: Plant, x: number, z: number, size: number) =>
      addPlant(p, plant, x, groundHeight(x, z) - 0.04, z, size, random);
    // Two rows behind the land, a loose wood on both sides and flowers in front of it.
    for (let i = 0; i < 15; i++) {
      const x = -13 + i * 1.86 + (random() - 0.5) * 0.7;
      put(edge[i % edge.length]!, x, -6.4 - random() * 1.1, 1.05 + random() * 0.4);
      put(edge[(i + 2) % edge.length]!, x + 0.9, -9 - random() * 1.6, 1.3 + random() * 0.5);
    }
    for (const side of [-1, 1])
      for (let i = 0; i < 11; i++) {
        const z = -4.6 + i * 1.25;
        put(edge[(i + (side > 0 ? 1 : 3)) % edge.length]!, side * (7 + random() * 1), z, 1.1);
        put(edge[(i * 2) % edge.length]!, side * (9.4 + random() * 1.6), z + 0.5, 1.35);
        put(low[i % low.length]!, side * (5.7 + random() * 0.5), z + 0.4, 0.95);
      }
    for (let i = 0; i < 9; i++) put(low[i % low.length]!, -4.6 + i * 1.15, -4.85, 0.9);
    for (let i = 0; i < 12; i++)
      put(low[(i * 5) % low.length]!, -6 + i * 1.1, 4.1 + (i % 3) * 0.8, 0.95);
    return p.group;
  });
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function buildSoil(kit: Kit, land: LandId): Mesh {
  const { soil, rim } = SCENERY[land];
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
      p.ball('#8d5f3b', [x, 0.1, z], [0.07, 0.035, 0.05]);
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
