import {
  Color,
  Group,
  InstancedMesh,
  type Matrix4,
  MeshStandardMaterial,
  Object3D,
  type BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clamp01, smooth } from '../../shared/three/motion';
import { Snores } from '../../shared/three/snores';
import type { Kit } from '../../shared/three/toy-kit';
import type { Gate } from './maze-board';
import { type Layout, PITCH } from './maze-layout';
import { LOOK, SPINES } from './maze-look';
import { BLANKETS, MOST, onFloor, type Sleeper, sleepersFor, sleepOf } from './maze-sleep';

const FLOOR = -0.24;
const LEAN = -0.72;
/** The two halves of an open book, and what belongs to each: cover, pages, an eye. */
const SIDES = [-1, 1] as const;

/**
 * The books that live round the floor. Awake they stand wide open and look about. One after the
 * other, from the edge to the middle, they droop, close, and pull up a little blanket.
 */
export class Sleepers extends Group {
  private readonly covers: InstancedMesh;
  private readonly pages: InstancedMesh;
  private readonly eyes: InstancedMesh;
  private readonly pupils: InstancedMesh;
  private readonly blankets: InstancedMesh;
  private readonly folds: InstancedMesh;
  private readonly zzz = new Snores(MOST, { color: '#fff3c9', pitch: PITCH });
  private readonly cloth = new MeshStandardMaterial({ roughness: 0.9 });
  private readonly book = new Object3D();
  private readonly half = new Object3D();
  private readonly part = new Object3D();
  private spots: readonly (Sleeper & { readonly px: number; readonly pz: number; readonly s: number })[] = []; // prettier-ignore

  constructor(kit: Kit) {
    super();
    const round = (key: string, w: number, h: number, d: number, r: number): BufferGeometry =>
      kit.shape(key, () => new RoundedBoxGeometry(w, h, d, 2, r));
    const many = (geometry: BufferGeometry, material: MeshStandardMaterial, count: number, shade = false) => {
      const mesh = new InstancedMesh(geometry, material, count);
      mesh.frustumCulled = false;
      mesh.castShadow = shade;
      this.add(mesh);
      return mesh;
    }; // prettier-ignore
    this.covers = many(round('sleeper cover', 0.54, 1, 0.07, 0.03), this.cloth, MOST * 2, true);
    this.pages = many(round('sleeper pages', 0.48, 0.9, 0.09, 0.035), kit.mat(LOOK.cream, { emissive: LOOK.cream, emissiveIntensity: 0.12 }), MOST * 2); // prettier-ignore
    this.eyes = many(kit.smallBall, kit.mat('#ffffff'), MOST * 2);
    this.pupils = many(kit.smallBall, kit.mat(LOOK.ink), MOST * 2);
    this.blankets = many(round('sleeper blanket', 1, 1, 0.3, 0.12), this.cloth, MOST, true);
    this.folds = many(round('sleeper fold', 1.06, 0.13, 0.36, 0.06), kit.mat('#fffaf0'), MOST);
    this.add(this.zzz);
    const color = new Color();
    for (let n = 0; n < MOST; n++) {
      color.set(SPINES[(n * 5 + 1) % SPINES.length]!).multiplyScalar(1.5);
      for (const k of [0, 1]) this.covers.setColorAt(n * 2 + k, color);
      this.blankets.setColorAt(n, color.set(BLANKETS[n % BLANKETS.length]!));
    }
  }

  settle(at: Layout, gates: readonly Gate[], timed: boolean) {
    this.spots = sleepersFor(at, gates, timed).map((one) => {
      const { x, z } = onFloor(at, one.x, one.y, FLOOR);
      return { ...one, px: x, pz: z, s: (one.size / at.scale) * 0.94 };
    });
    for (const mesh of [this.covers, this.pages, this.eyes, this.pupils])
      mesh.count = this.spots.length * 2;
    this.blankets.count = this.folds.count = this.spots.length;
    for (let n = 0; n < MOST; n++) this.zzz.at(n, 0, 0, 0, 0);
  }
  /** Nothing else may stand where a book has its place. */
  taken(x: number, z: number): boolean {
    return this.spots.some(({ px, pz, s }) => Math.abs(px - x) < s * 0.95 && Math.abs(pz - s * 0.35 - z) < s * 1.05); // prettier-ignore
  }

  update(gone: number, glad: boolean, t: number, calm: boolean) {
    const { spots, book, half, zzz } = this;
    spots.forEach(({ px, pz, s, order }, n) => {
      const sleep = sleepOf(gone, order, spots.length);
      const tired = smooth(sleep / 0.7);
      const under = smooth((sleep - 0.45) / 0.55);
      const awake = calm ? 0 : 1 - tired;
      const nods = calm || sleep <= 0 || sleep >= 1 ? 0 : Math.sin(t * 2.2 + n) * 0.09;
      const side = n % 2 ? 1 : -1;
      const hop = glad && !calm ? Math.abs(Math.sin(t * 6 + n)) * 0.18 : 0;
      const breath = calm
        ? 0
        : Math.sin(t * (1.9 - tired * 0.6) + n * 1.7) * (0.012 + tired * 0.012);
      book.position.set(px, FLOOR + hop * s, pz);
      book.rotation.set(LEAN - tired * 0.35, 0, side * (tired * 0.2 + nods) + awake * Math.sin(t * 0.9 + n * 2) * 0.05); // prettier-ignore
      book.scale.set(s, s * (1 - tired * 0.12 + breath), s);
      book.updateMatrix();
      const flap = 0.22 + tired * 0.78 + awake * Math.sin(t * 1.6 + n * 1.3) * 0.08;
      SIDES.forEach((way, k) => {
        half.position.set(0, 0, 0);
        half.rotation.y = -way * flap;
        half.updateMatrix();
        half.matrix.premultiply(book.matrix);
        this.put(this.covers, n * 2 + k, half.matrix, way * 0.27, 0.5, 0, 1, 1, 1);
        this.put(this.pages, n * 2 + k, half.matrix, way * 0.255, 0.5, 0.05, 1, 1, 1);
        // Awake: big round eyes. Asleep: only a line is left of them.
        const shut = clamp01(sleep * 1.8 - 0.3);
        const blink = !calm && (t * 0.31 + n * 0.37) % 1 < 0.03 ? 0.15 : 1;
        const open = Math.max(0.02, (1 - shut) * blink);
        this.put(this.eyes, n * 2 + k, half.matrix, way * 0.21, 0.66, 0.09, 0.115, 0.14 * open, 0.05); // prettier-ignore
        this.put(this.pupils, n * 2 + k, half.matrix, way * 0.2, 0.655 - shut * 0.02, 0.13, 0.058 + shut * 0.05, Math.max(0.018, 0.078 * open), 0.03); // prettier-ignore
      });
      // The blanket comes up from the foot and tucks the book in.
      const high = 0.02 + under * 0.52;
      const wide = 1.12 - tired * 0.28;
      this.put(this.blankets, n, book.matrix, 0, high / 2, 0.24, under ? wide : 0, under ? high : 0, 1); // prettier-ignore
      this.put(this.folds, n, book.matrix, 0, high, 0.25, under ? wide : 0, under ? 1 : 0, 1);
      zzz.at(n, px + s * 0.1, FLOOR + s * 0.72, pz - s * 0.2, sleep > 0.95 ? s * 0.42 : 0);
    });
    for (const mesh of [this.covers, this.pages, this.eyes, this.pupils, this.blankets, this.folds])
      mesh.instanceMatrix.needsUpdate = true;
    zzz.update(t, calm);
  }
  private put(
    mesh: InstancedMesh,
    n: number,
    into: Matrix4,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
  ) {
    const { part } = this;
    part.position.set(x, y, z);
    part.scale.set(sx || 1e-4, sy || 1e-4, sz);
    part.updateMatrix();
    mesh.setMatrixAt(n, part.matrix.premultiply(into));
  }

  release() {
    for (const mesh of [this.covers, this.pages, this.eyes, this.pupils, this.blankets, this.folds, this.zzz]) mesh.dispose(); // prettier-ignore
    this.cloth.dispose();
  }
}
