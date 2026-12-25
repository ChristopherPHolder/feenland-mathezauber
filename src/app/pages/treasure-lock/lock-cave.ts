import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  OctahedronGeometry,
  PointLight,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { flicker } from './lock-motion';

/** A tiny repeatable random source, so the cave looks the same every visit. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let x = state;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Where the cave floor lies below the dial's base. */
export const FLOOR_Y = -0.4;
/** Height of a torch stand above the floor. */
export const TORCH_HEIGHT = 1.35;
/** Where the torches stand, left and right. */
export const TORCH_X = 4.3;
export const TORCH_Z = -3.35;

interface Torch {
  readonly group: Group;
  readonly light: PointLight;
  readonly flames: readonly Mesh[];
  readonly glow: Sprite;
  readonly seed: number;
  readonly power: number;
}

/**
 * The treasure cave around the dial: a stone floor, lumpy rock walls and stalagmites behind,
 * heaps of coins and gems by the walls, and two flickering torches whose warm light dances on
 * the gold. Rocks, coins and gems are one instanced draw call each. `glintSpots` lists gold
 * surfaces a world may make twinkle.
 */
export class TreasureCave extends Group {
  /** x, y, z of gold surfaces that may glint, three numbers per spot. */
  readonly glintSpots: Float32Array;
  private readonly torches: Torch[] = [];

  constructor() {
    super();
    const random = seeded(7);
    const dummy = new Object3D();
    const tint = new Color();

    const floor = new Mesh(
      new CircleGeometry(16, 48),
      new MeshStandardMaterial({ color: '#3a2d55', roughness: 0.95 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = FLOOR_Y;
    floor.receiveShadow = true;
    this.add(floor);

    // Rock walls: lumpy boulders in rings behind and beside the dial, open toward the camera.
    const rockGeometry = lumpyRock(random);
    const rockSpots: [number, number, number, number][] = [];
    for (let row = 0; row < 3; row++) {
      const radius = 7.4 + row * 1.3;
      const count = 15 + row * 3;
      for (let index = 0; index < count; index++) {
        // Angle 0 points at the camera (+z); the walls wrap round the back on both sides.
        const angle = Math.PI * (0.3 + (0.7 * (index + random() * 0.5)) / count);
        const x = Math.sin(angle) * radius * (index % 2 ? 1 : -1);
        const z = Math.cos(angle) * radius;
        const back = Math.max(0, -z / radius);
        const size = (0.9 + random() * 0.9) * (0.7 + back * 0.7 + row * 0.25);
        rockSpots.push([x, z, size, row]);
      }
    }
    const rocks = new InstancedMesh(
      rockGeometry,
      new MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, flatShading: true }),
      rockSpots.length,
    );
    rockSpots.forEach(([x, z, size, row], index) => {
      dummy.position.set(x, FLOOR_Y + size * 0.35 + row * 0.7, z);
      dummy.rotation.set(random() * 3, random() * 6, random() * 3);
      dummy.scale.set(size * (0.9 + random() * 0.4), size * (0.8 + random() * 0.8), size);
      dummy.updateMatrix();
      rocks.setMatrixAt(index, dummy.matrix);
      rocks.setColorAt(index, tint.setHSL(0.72 + random() * 0.05, 0.2, 0.13 + random() * 0.07));
    });
    rocks.receiveShadow = true;
    this.add(rocks, this.farRocks(rockGeometry));

    // Stalagmites rising between the rocks.
    const spikes = new InstancedMesh(
      new ConeGeometry(0.32, 1.8, 7),
      new MeshStandardMaterial({ color: '#5a4a7e', roughness: 0.85, flatShading: true }),
      12,
    );
    for (let index = 0; index < 12; index++) {
      const side = index % 2 ? 1 : -1;
      const angle = Math.PI * (0.38 + 0.5 * (index / 12) + random() * 0.05);
      const radius = 6.3 + random() * 1.2;
      const height = 0.6 + random() * 1.1;
      dummy.position.set(
        side * Math.sin(angle) * radius,
        FLOOR_Y + height * 0.9,
        Math.cos(angle) * radius,
      );
      dummy.rotation.set((random() - 0.5) * 0.2, 0, (random() - 0.5) * 0.2);
      dummy.scale.set(1, height, 1);
      dummy.updateMatrix();
      spikes.setMatrixAt(index, dummy.matrix);
    }
    spikes.castShadow = true;
    this.add(spikes);

    // Heaps of coins with gems on top, by the walls.
    const heaps = [
      [-5.5, -1.2, 1.15],
      [5.6, -1.8, 1.25],
      [-3.4, -5.0, 1.0],
      [3.8, -4.9, 0.95],
      [-5.1, 3.4, 0.8],
      [5.2, 3.0, 0.75],
    ] as const;
    const perHeap = 34;
    const coins = new InstancedMesh(
      new CylinderGeometry(0.13, 0.13, 0.035, 14),
      new MeshStandardMaterial({
        color: '#f6c445',
        metalness: 0.7,
        roughness: 0.3,
        emissive: '#5a3a00',
      }),
      heaps.length * perHeap,
    );
    const gemColors = ['#ff7ac8', '#6fe0ff', '#8cf08c', '#c792ff'];
    const gems = new InstancedMesh(
      new OctahedronGeometry(0.14),
      new MeshStandardMaterial({ color: '#ffffff', roughness: 0.15, metalness: 0.2 }),
      heaps.length * 3,
    );
    const spots: number[] = [];
    heaps.forEach(([hx, hz, size], heap) => {
      for (let index = 0; index < perHeap; index++) {
        const h = random() ** 1.6;
        const r = (1 - h) * size * (0.4 + random() * 0.6);
        const a = random() * Math.PI * 2;
        dummy.position.set(
          hx + Math.cos(a) * r,
          FLOOR_Y + 0.02 + h * size * 0.7,
          hz + Math.sin(a) * r,
        );
        dummy.rotation.set((random() - 0.5) * 0.9, random() * 6, (random() - 0.5) * 0.9);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        coins.setMatrixAt(heap * perHeap + index, dummy.matrix);
      }
      for (let index = 0; index < 3; index++) {
        const a = random() * Math.PI * 2;
        dummy.position.set(
          hx + Math.cos(a) * size * 0.35,
          FLOOR_Y + size * 0.45 + index * 0.06,
          hz + Math.sin(a) * size * 0.35,
        );
        dummy.rotation.set(random(), random() * 6, random());
        dummy.scale.set(1, 1.3, 1);
        dummy.updateMatrix();
        gems.setMatrixAt(heap * 3 + index, dummy.matrix);
        gems.setColorAt(heap * 3 + index, tint.set(gemColors[(heap + index) % 4]!));
      }
      spots.push(hx, FLOOR_Y + size * 0.72, hz, hx + size * 0.3, FLOOR_Y + size * 0.4, hz + 0.3);
    });
    coins.receiveShadow = true;
    this.add(coins, gems);

    // Two torches on iron stands behind the dial.
    const stand = mergeGeometries(
      [
        new CylinderGeometry(0.06, 0.09, TORCH_HEIGHT, 8).translate(0, TORCH_HEIGHT / 2, 0),
        new CylinderGeometry(0.3, 0.12, 0.28, 10).translate(0, TORCH_HEIGHT + 0.1, 0),
        new CylinderGeometry(0.34, 0.34, 0.05, 10).translate(0, 0.025, 0),
      ].map((part) => part.toNonIndexed()),
    );
    const iron = new MeshStandardMaterial({ color: '#2b2238', roughness: 0.6, metalness: 0.4 });
    const outer = new MeshBasicMaterial({
      color: '#ff8a2a',
      transparent: true,
      opacity: 0.9,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    const inner = new MeshBasicMaterial({ color: '#fff1a8', transparent: true, depthWrite: false });
    const flameGeometry = new SphereGeometry(0.2, 12, 8).translate(0, 0.2, 0);
    const glowMap = softGlow();
    [-1, 1].forEach((side, index) => {
      const torch = new Group();
      const pole = new Mesh(stand, iron);
      pole.castShadow = true;
      const top = TORCH_HEIGHT + 0.2;
      const big = new Mesh(flameGeometry, outer);
      const core = new Mesh(flameGeometry, inner);
      big.position.y = top;
      core.position.y = top;
      const glow = new Sprite(
        new SpriteMaterial({
          map: glowMap,
          color: '#ffae4a',
          transparent: true,
          opacity: 0.55,
          blending: AdditiveBlending,
          depthWrite: false,
        }),
      );
      glow.position.y = top + 0.3;
      glow.scale.setScalar(2.4);
      const light = new PointLight('#ff9d4a', 0, 12, 1.5);
      light.position.set(0, top + 0.6, 0.4);
      torch.add(pole, big, core, glow, light);
      // Just behind the dial's top corners, where every screen shape still shows the flame.
      torch.position.set(side * TORCH_X, FLOOR_Y, TORCH_Z);
      this.add(torch);
      this.torches.push({
        group: torch,
        light,
        flames: [big, core],
        glow,
        seed: index * 3.7,
        power: 15,
      });
    });

    this.glintSpots = new Float32Array(spots);
    this.update(0, true);
  }

  /**
   * Flickers the torches; under calm motion they burn steady. `fire` is how much of the torch is
   * left: 1 burns bright, 0.1 is an ember.
   */
  update(t: number, calm: boolean, fire = 1) {
    for (const torch of this.torches) {
      // A torch that burns down gutters more and more.
      const f =
        fire *
        (calm ? 1 : flicker(t, torch.seed) + Math.sin(t * 31 + torch.seed) * 0.25 * (1 - fire));
      const wide = Math.sqrt(fire) / Math.sqrt(f / fire);
      const [big, core] = torch.flames;
      big!.scale.set(1.25 * wide, 1.9 * f, 1.25 * wide);
      core!.scale.set(0.6 * wide, 1.1 * f * f, 0.6 * wide);
      big!.rotation.z = calm ? 0 : Math.sin(t * 5 + torch.seed) * 0.08;
      torch.glow.material.opacity = Math.max(0.08, 0.45 * fire + (f - fire) * 1.2);
      torch.light.intensity = torch.power * f;
    }
  }

  /** The cave goes on: higher rocks further out, for a screen that looks past the walls. */
  private farRocks(geometry: BufferGeometry): InstancedMesh {
    const random = seeded(19);
    const dummy = new Object3D();
    const tint = new Color();
    const rows = 4;
    const inRow = 26;
    const rocks = new InstancedMesh(
      geometry,
      new MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true }),
      rows * inRow,
    );
    for (let index = 0; index < rows * inRow; index++) {
      const row = index % rows;
      const angle = Math.PI * (0.28 + (1.44 * (index + random() * 0.6)) / (rows * inRow));
      const radius = 11.2 + row * 1.5;
      const size = 1.7 + random() * 1.1;
      dummy.position.set(
        Math.sin(angle) * radius,
        FLOOR_Y + 0.4 + row * 1.9,
        Math.cos(angle) * radius,
      );
      dummy.rotation.set(random() * 3, random() * 6, random() * 3);
      dummy.scale.set(size, size * (0.9 + random() * 0.5), size);
      dummy.updateMatrix();
      rocks.setMatrixAt(index, dummy.matrix);
      rocks.setColorAt(index, tint.setHSL(0.72 + random() * 0.05, 0.22, 0.09 + random() * 0.05));
    }
    rocks.frustumCulled = false;
    return rocks;
  }
}

/** A boulder: an icosahedron pushed in and out a little, flat shaded so it reads as stone. */
function lumpyRock(random: () => number): BufferGeometry {
  const geometry = new IcosahedronGeometry(1, 1);
  const position = geometry.attributes['position']!;
  // Neighbouring faces share corners by position; move matching corners together.
  const moved = new Map<string, number>();
  for (let index = 0; index < position.count; index++) {
    const x = position.getX(index);
    const y = position.getY(index);
    const z = position.getZ(index);
    const key = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
    let push = moved.get(key);
    if (push === undefined) {
      push = 0.82 + random() * 0.32;
      moved.set(key, push);
    }
    position.setXYZ(index, x * push, y * push * 0.8, z * push);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** A soft round glow for torch halos. */
export function softGlow(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d');
  if (c) {
    const glow = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, 64, 64);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
