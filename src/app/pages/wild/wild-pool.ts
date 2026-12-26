import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
} from 'three';
import { seeded } from '../../core/random';
import { Heap } from '../../shared/three/heap';
import type { Kit } from '../../shared/three/toy-kit';
import type { LandId } from './wild-kinds';
import { DEPTH, groundOf, type WildLayout } from './wild-layout';
import {
  beaches,
  beachHigh,
  bottomAt,
  CRACKS,
  edgeAt,
  PEBBLES,
  type Pool,
  POOL_EDGE,
  poolOf,
  shoreDeep,
  sunk,
  waterLeft,
} from './wild-heat';
import { BOTTOM, FOAM, LAND_LOOKS, POOL_RIM, POOL_WATER, WATER } from './wild-looks';

export interface PoolPlace {
  readonly key: string;
  readonly land: LandId;
  /** Which steps are water. */
  readonly water: readonly boolean[];
  readonly at: WildLayout;
  /** Half of the width of the land. */
  readonly half: number;
}

/**
 * The water in front of the land: a pool that dries up to a puddle, or a shore that comes out of the
 * water. `show` says how much of the time is gone.
 */
export class WildPool extends Group {
  private water?: Mesh;
  private damp?: Mesh;
  private ice?: Mesh;
  private readonly shore = new Group();
  private readonly beaches = new Group();
  /** Where the water is, for the drops that fall into it. */
  pool: Pool | null = null;

  constructor(private readonly kit: Kit) {
    super();
  }

  place({ key, land, water, at, half }: PoolPlace) {
    const { kit } = this;
    this.clear();
    this.shore.clear();
    this.beaches.clear();
    this.water = this.damp = this.ice = undefined;
    this.pool = water[0] ? null : poolOf(at);
    const sandy = kit.mat(BOTTOM[land][0], { roughness: 0.95 });
    for (const tier of beaches(water)) {
      const beach = new Mesh(
        kit.shape(`beach ${half}`, () => beachShape(half)),
        sandy,
      );
      beach.position.set(0, groundOf(tier - 1).y, groundOf(tier).z + DEPTH / 2 - 0.05);
      beach.receiveShadow = true;
      this.beaches.add(beach);
    }
    this.add(this.beaches);
    if (this.pool) {
      const { pool } = this;
      const bed = kit.bake(`pool ${key}`, () => bedOf(kit, land, pool));
      this.water = kit.bake(`water ${key}`, () => waterOf(kit, pool));
      this.damp = kit.bake(`damp ${key}`, () => flat(kit, BOTTOM[land][1], pool, 1, 0.018));
      this.ice = kit.bake(`ice ${key}`, () => iceOf(kit, pool));
      this.ice.visible = false;
      for (const mesh of [bed, this.damp, this.water, this.ice]) {
        mesh.receiveShadow = true;
        mesh.position.z = pool.z;
        this.add(mesh);
      }
      return;
    }
    const deep = shoreDeep(at);
    const ground = kit.shape(`shore ${key}`, () => shoreShape(half, deep));
    // The foam is drawn first, a little higher: what is left of it is a white seam on the water.
    const foam = new Mesh(ground, kit.mat(FOAM, { depthWrite: false }));
    foam.position.y = 0.014;
    foam.renderOrder = 1;
    const sand = new Mesh(ground, sandy);
    sand.renderOrder = 2;
    sand.receiveShadow = true;
    const finds = kit.bake(`finds ${key}`, () => findsOf(kit, land, half, deep));
    finds.renderOrder = 2;
    this.shore.add(foam, sand, finds);
    this.add(this.shore);
  }

  /** Ice on the pool: 1 is all over. */
  freeze(share: number) {
    if (!this.ice) return;
    this.ice.visible = share > 0.02;
    this.ice.position.y = -0.03 * (1 - share);
  }
  show(gone: number) {
    const left = waterLeft(gone);
    this.water?.scale.set(left, 1, left);
    const damp = Math.min(1, left * 1.16 + 0.03);
    this.damp?.scale.set(damp, 1, damp);
    this.shore.visible = this.beaches.visible = gone > 0;
    for (const { scale } of this.beaches.children) scale.y = Math.max(0.001, beachHigh(gone));
    this.shore.position.y = -sunk(gone);
  }
}

/** The outline of the pool as a flat piece, `size` times as big. */
function flat(kit: Kit, color: string, { rx, rz }: Pool, size: number, y: number): Mesh {
  const shape = new Shape();
  POOL_EDGE.forEach(([x, z], n) => {
    const [px, pz] = [x * rx * size, -z * rz * size];
    if (n) shape.lineTo(px, pz);
    else shape.moveTo(px, pz);
  });
  const mesh = new Mesh(new ShapeGeometry(shape), kit.mat(color));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  return mesh;
}
function waterOf(kit: Kit, pool: Pool): Group {
  const heap = new Heap(kit);
  heap.root.add(flat(kit, POOL_RIM, pool, 1, 0.024), flat(kit, POOL_WATER, pool, 0.95, 0.03));
  for (const [x, z, long] of [
    [-0.5, -0.36, 0.34],
    [0.3, -0.58, 0.26],
    [0.56, 0.1, 0.3],
    [-0.16, 0.18, 0.4],
    [-0.6, 0.34, 0.2],
    [0.2, 0.56, 0.3],
  ] as const)
    heap.speck(WATER[3], [x * pool.rx, 0.034, z * pool.rz], [long, 0.008, 0.035]);
  return heap.root;
}
/** Pale, with a few long scratches. */
function iceOf(kit: Kit, pool: Pool): Group {
  const heap = new Heap(kit);
  heap.root.add(flat(kit, '#ffffff', pool, 1.02, 0.036), flat(kit, '#d3ebf8', pool, 0.95, 0.042));
  for (const [x, z, long] of [
    [-0.42, -0.2, 0.7],
    [0.3, 0.16, 0.9],
    [0.05, -0.5, 0.5],
  ] as const)
    heap.speck('#ffffff', [x * pool.rx, 0.046, z * pool.rz], [long, 0.008, 0.03]);
  return heap.root;
}
function bedOf(kit: Kit, land: LandId, pool: Pool): Group {
  const heap = new Heap(kit);
  const [dry, , crack] = BOTTOM[land];
  const { rx, rz } = pool;
  heap.root.add(flat(kit, dry, pool, 1.03, 0.008));
  for (const line of CRACKS)
    line.slice(1).forEach(([x, z], n) => {
      const [fx, fz] = line[n]!;
      const wide = 0.028 - n * 0.004;
      const rod = [[fx * rx, 0.004, fz * rz], [x * rx, 0.004, z * rz]] as const; // prettier-ignore
      heap.rod(crack, rod[0], rod[1], wide, wide - 0.004);
    });
  for (const [x, z, size] of PEBBLES)
    heap.ball('#a9a294', [x * rx, 0.02, z * rz], [size, size * 0.6, size * 0.8]);
  // Turf hangs over the edge, and at both ends something grows that likes wet feet.
  const random = seeded(land.length * 13 + 5);
  const { ground } = LAND_LOOKS[land];
  POOL_EDGE.forEach(([x, z], n) => {
    const size = 0.1 + random() * 0.08;
    heap.ball(ground[n % 2]!, [x * rx * 1.04, 0.01, z * rz * 1.05], [size * 1.9, size * 0.7, size]);
  });
  for (const side of [-1, 1])
    for (let n = 0; n < 4; n++) {
      const [x, z] = [side * rx * (0.94 + n * 0.035), (n - 1.5) * 0.2 - 0.1];
      const high = 0.4 + random() * 0.35;
      heap.rod('#5d9f45', [x, 0, z], [x + side * 0.05 * n, high, z], 0.03, 0.015);
      if (n % 2) heap.ball('#8a5a34', [x + side * 0.05 * n, high, z], [0.05, 0.13, 0.05]);
    }
  return heap.root;
}

/** The bottom under the water, rising to the front. */
function shoreShape(half: number, deep: number): BufferGeometry {
  const long = 18;
  const across = Math.ceil(half * 6);
  const plane = new PlaneGeometry(half * 2, long, across, 90).rotateX(-Math.PI / 2);
  const spots = plane.getAttribute('position') as Float32BufferAttribute;
  for (let n = 0; n < spots.count; n++) {
    const z = spots.getZ(n) + long / 2 + 0.6;
    spots.setZ(n, z);
    spots.setY(n, bottomAt(spots.getX(n), z, deep));
  }
  plane.computeVertexNormals();
  return plane;
}
/** What lies on the bottom: shells and starfish by the sea, stones by a pond, lumps of snow. */
function findsOf(kit: Kit, land: LandId, half: number, deep: number): Group {
  const heap = new Heap(kit);
  const random = seeded(land.length * 41 + 3);
  const colors = land === 'ice' ? ['#ffffff', '#dcedf9'] : land === 'pond' ? ['#a9a294', '#8f887a', '#5d9f45'] : ['#ff9c7a', '#ffffff', '#f7c6d4']; // prettier-ignore
  for (let x = -half; x < half; x += 0.55 + random() * 0.6) {
    const z = 1.5 + random() * Math.max(0.4, deep - 0.9);
    const y = bottomAt(x, z, deep);
    const color = colors[Math.floor(random() * colors.length)]!;
    const size = 0.07 + random() * 0.05;
    if (color === '#ff9c7a')
      for (let arm = 0; arm < 5; arm++) {
        const a = (arm / 5) * Math.PI * 2 + x;
        heap.rod(color, [x, y + 0.02, z], [x + Math.cos(a) * 0.17, y + 0.01, z + Math.sin(a) * 0.17], 0.045, 0.012); // prettier-ignore
      }
    else heap.ball(color, [x, y, z], [size * 1.3, size * 0.7, size]);
  }
  return heap.root;
}
/** A strip of beach along the foot of a step, one unit high: it leans against the step. */
function beachShape(half: number): BufferGeometry {
  const plane = new PlaneGeometry(half * 2, 1, Math.ceil(half * 8), 1);
  const spots = plane.getAttribute('position') as Float32BufferAttribute;
  for (let n = 0; n < spots.count; n++) {
    const up = spots.getY(n) > 0;
    spots.setY(n, up ? edgeAt(spots.getX(n)) : 0);
    spots.setZ(n, up ? 0 : 0.16 * edgeAt(spots.getX(n) * 0.7 + 2));
  }
  plane.computeVertexNormals();
  return plane;
}
