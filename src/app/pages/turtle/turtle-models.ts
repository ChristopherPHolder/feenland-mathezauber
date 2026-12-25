import {
  type BufferGeometry,
  CanvasTexture,
  Color,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  RepeatWrapping,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three';
import type { Kit } from '../../shared/three/toy-kit';
import { GROUND } from './turtle-art';
import { type Land, LANDS } from './turtle-land';
import { type Grid, RIM } from './turtle-layout';

const INK = '#1d1a33';
type Triple = readonly [number, number, number];

/** Small round things need few corners: there may be a hundred animals on two shells. */
const dot = (kit: Kit) => kit.shape('turtle dot', () => new SphereGeometry(1, 9, 6));
const speck = (kit: Kit) => kit.shape('turtle speck', () => new SphereGeometry(1, 5, 4));

/** Collects parts for one baked shape. */
class Heap {
  readonly root = new Group();
  constructor(private readonly kit: Kit) {}
  private put(mesh: Mesh, [x, y, z]: Triple, [rx, ry, rz]: Triple = [0, 0, 0]) {
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    this.root.add(mesh);
    return this;
  }
  ball(color: string, at: Triple, size: number | Triple, turn?: Triple) {
    const mesh = new Mesh(dot(this.kit), this.kit.mat(color));
    if (typeof size === 'number') mesh.scale.setScalar(size);
    else mesh.scale.set(...size);
    return this.put(mesh, at, turn);
  }
  speck(color: string, at: Triple, size: number | Triple) {
    const mesh = new Mesh(speck(this.kit), this.kit.mat(color));
    if (typeof size === 'number') mesh.scale.setScalar(size);
    else mesh.scale.set(...size);
    return this.put(mesh, at);
  }
  /** Large and smooth: for the turtle herself. */
  round(color: string, at: Triple, size: Triple, turn?: Triple) {
    const mesh = new Mesh(this.kit.ball, this.kit.mat(color));
    mesh.scale.set(...size);
    return this.put(mesh, at, turn);
  }
  cone(color: string, at: Triple, radius: number, height: number, turn?: Triple) {
    const mesh = new Mesh(this.kit.cone, this.kit.mat(color));
    mesh.scale.set(radius, height, radius);
    return this.put(mesh, at, turn);
  }
  rod(color: string, from: Triple, to: Triple, start: number, end = start) {
    this.root.add(
      this.kit.rod(this.kit.mat(color), new Vector3(...from), new Vector3(...to), start, end),
    );
    return this;
  }
  /** A flat slab with round corners, its top at `top`. */
  slab(
    color: string,
    w: number,
    d: number,
    { top = 0, thick = 0.1, radius = 0.14, bevel = 0.03, x = 0, z = 0 } = {},
  ) {
    const shape = roundRect(w - bevel * 2, d - bevel * 2, radius);
    const mesh = new Mesh(
      new ExtrudeGeometry(shape, {
        depth: thick,
        bevelEnabled: true,
        bevelSize: bevel,
        bevelThickness: bevel,
        bevelSegments: 2,
        curveSegments: 4,
      }),
      this.kit.mat(color),
    );
    return this.put(mesh, [x, top - thick - bevel, z], [-Math.PI / 2, 0, 0]);
  }
}
function roundRect(w: number, d: number, r: number): Shape {
  const shape = new Shape();
  const [x, y] = [w / 2, d / 2];
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r);
  shape.quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y);
  shape.quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r);
  shape.quadraticCurveTo(-x, -y, -x + r, -y);
  return shape;
}

// ---- Fields ------------------------------------------------------------------------------------------

/** The top of a field over the shell. */
export const FIELD_TOP = 0.13;

const SCENERY: Readonly<Record<Land, (heap: Heap) => void>> = {
  meadow: (h) => {
    for (const [x, z, color] of [
      [-0.34, -0.3, '#ff7fa8'],
      [0.02, -0.36, '#ffffff'],
      [0.33, -0.27, '#b07cf0'],
      [-0.37, 0.1, '#ffffff'],
      [0.37, 0.14, '#ff7fa8'],
      [-0.12, 0.38, '#ffd257'],
    ] as const) {
      h.rod('#4f9a2c', [x, FIELD_TOP, z], [x, FIELD_TOP + 0.11, z], 0.014);
      h.ball(color, [x, FIELD_TOP + 0.13, z], [0.062, 0.035, 0.062]);
      h.speck('#ffc22e', [x, FIELD_TOP + 0.16, z], 0.026);
    }
    for (const [x, z] of [
      [-0.17, -0.2],
      [0.2, -0.08],
      [0.24, 0.36],
    ] as const)
      for (const lean of [-0.4, 0, 0.4])
        h.cone('#5fb236', [x + lean * 0.08, FIELD_TOP + 0.05, z], 0.022, 0.13, [0, 0, -lean]);
  },
  forest: (h) => {
    for (const [x, z, s] of [
      [-0.33, -0.28, 1],
      [0.01, -0.34, 1.2],
      [0.33, -0.26, 1.05],
      [-0.38, 0.08, 0.75],
      [0.38, 0.1, 0.8],
    ] as const) {
      h.rod('#7a5230', [x, FIELD_TOP, z], [x, FIELD_TOP + 0.14 * s, z], 0.035 * s);
      h.cone('#157a48', [x, FIELD_TOP + 0.25 * s, z], 0.17 * s, 0.28 * s);
      h.cone('#23965b', [x, FIELD_TOP + 0.4 * s, z], 0.13 * s, 0.24 * s);
      h.cone('#3fb878', [x, FIELD_TOP + 0.53 * s, z], 0.085 * s, 0.17 * s);
    }
    h.rod('#fff3e0', [-0.13, FIELD_TOP, 0.39], [-0.13, FIELD_TOP + 0.06, 0.39], 0.02);
    h.ball('#e8413c', [-0.13, FIELD_TOP + 0.07, 0.39], [0.055, 0.035, 0.055]);
  },
  lake: (h) => {
    for (const [x, z, w] of [
      [-0.2, -0.2, 0.17],
      [0.22, -0.03, 0.14],
      [-0.14, 0.18, 0.15],
      [0.2, 0.34, 0.12],
    ] as const)
      h.speck('#dff6ff', [x, FIELD_TOP - 0.002, z], [w, 0.008, 0.02]);
    h.ball('#4fb964', [0.27, FIELD_TOP, -0.29], [0.13, 0.014, 0.1]);
    h.ball('#4fb964', [-0.33, FIELD_TOP, 0.33], [0.09, 0.014, 0.07]);
    for (const a of [0, 1.26, 2.52, 3.78, 5.04])
      h.ball(
        '#ff9cc4',
        [0.27 + Math.cos(a) * 0.04, FIELD_TOP + 0.04, -0.29 + Math.sin(a) * 0.04],
        [0.035, 0.045, 0.035],
      );
    h.speck('#ffd257', [0.27, FIELD_TOP + 0.07, -0.29], 0.026);
    for (const [x, z, s] of [
      [-0.38, -0.32, 1],
      [-0.3, -0.38, 1.25],
      [-0.22, -0.36, 0.8],
    ] as const) {
      h.rod('#3f9a4a', [x, FIELD_TOP, z], [x + 0.02, FIELD_TOP + 0.26 * s, z], 0.013);
      h.ball('#8a5a2c', [x + 0.02, FIELD_TOP + 0.27 * s, z], [0.026, 0.065, 0.026]);
    }
  },
  sand: (h) => {
    h.ball('#fbe6a8', [-0.18, FIELD_TOP - 0.03, 0.3], [0.24, 0.06, 0.1]);
    h.ball('#fbe6a8', [0.28, FIELD_TOP - 0.03, 0.06], [0.17, 0.06, 0.09]);
    const top: Triple = [-0.12, FIELD_TOP + 0.52, -0.3];
    h.rod('#9c6234', [-0.26, FIELD_TOP, -0.26], [-0.21, FIELD_TOP + 0.28, -0.29], 0.045, 0.036);
    h.rod('#a96d3c', [-0.21, FIELD_TOP + 0.27, -0.29], top, 0.036, 0.028);
    for (let n = 0; n < 6; n++) {
      const a = (n / 6) * Math.PI * 2 + 0.4;
      h.ball(
        n % 2 ? '#3aa654' : '#57c06c',
        [top[0] + Math.cos(a) * 0.15, top[1] - 0.01, top[2] + Math.sin(a) * 0.15],
        [0.17, 0.02, 0.055],
        [0, -a, 0.3],
      );
    }
    h.ball('#7a4a22', [top[0] + 0.04, top[1] - 0.05, top[2] + 0.05], 0.04);
    h.ball('#ff9d8a', [0.33, FIELD_TOP + 0.02, -0.28], [0.07, 0.035, 0.06]);
    h.ball('#ffffff', [0.17, FIELD_TOP + 0.012, 0.38], [0.045, 0.025, 0.035]);
  },
  mountain: (h) => {
    for (const [x, z, r, tall] of [
      [-0.17, -0.22, 0.27, 0.62],
      [0.2, -0.27, 0.23, 0.46],
      [0.38, -0.02, 0.12, 0.2],
      [-0.4, 0.06, 0.1, 0.17],
    ] as const) {
      h.cone('#80759f', [x, FIELD_TOP + tall / 2 - 0.02, z], r, tall, [0, x * 9, 0]);
      if (tall > 0.4)
        h.cone('#ffffff', [x, FIELD_TOP + tall * 0.83, z], r * 0.4, tall * 0.36, [0, x * 9, 0]);
    }
    h.ball('#6e638e', [0.1, FIELD_TOP + 0.015, 0.37], [0.08, 0.05, 0.06]);
    h.ball('#6e638e', [-0.3, FIELD_TOP + 0.015, 0.32], [0.055, 0.04, 0.05]);
  },
};

export function fieldShape(kit: Kit, land: Land): BufferGeometry {
  return kit.bake(`field ${land}`, () => {
    const h = new Heap(kit);
    const { base, dark } = GROUND[land];
    // Water lies a little lower, in a rim of its own.
    if (land === 'lake')
      h.slab(dark, 0.97, 0.97, { top: FIELD_TOP - 0.05, thick: 0.05 }).slab(base, 0.95, 0.95, {
        top: FIELD_TOP - 0.01,
        thick: 0.03,
        bevel: 0.02,
      });
    else
      h.slab(dark, 0.97, 0.97, { top: FIELD_TOP - 0.05, thick: 0.05 }).slab(base, 0.96, 0.96, {
        top: FIELD_TOP,
        thick: 0.05,
      });
    SCENERY[land](h);
    return h.root;
  }).geometry;
}
/** Grows over the gap between two fields of the same landscape, right of the first one. */
export function bridgeShape(kit: Kit, land: Land): BufferGeometry {
  return kit.bake(`bridge ${land}`, () => {
    const top = land === 'lake' ? FIELD_TOP - 0.008 : FIELD_TOP + 0.002;
    return new Heap(kit).slab(GROUND[land].base, 0.2, 0.86, {
      top,
      thick: 0.06,
      radius: 0.04,
      bevel: 0.004,
    }).root;
  }).geometry;
}
export function houseShape(kit: Kit): BufferGeometry {
  return kit.bake('house', () => {
    const h = new Heap(kit);
    const wall = new Mesh(
      kit.shape('house wall', () => boxOf(0.2, 0.17, 0.17)),
      kit.mat('#fff3da'),
    );
    wall.position.y = 0.085;
    h.root.add(wall);
    const roof = new Shape();
    roof.moveTo(-0.145, 0);
    roof.lineTo(0.145, 0);
    roof.lineTo(0, 0.15);
    roof.closePath();
    const top = new Mesh(
      new ExtrudeGeometry(roof, { depth: 0.22, bevelEnabled: false }),
      kit.mat('#ef5b40'),
    );
    top.position.set(0, 0.165, -0.11);
    h.root.add(top);
    const door = new Mesh(
      kit.shape('house door', () => boxOf(0.06, 0.1, 0.02)),
      kit.mat('#a4632e'),
    );
    door.position.set(0, 0.05, 0.085);
    h.root.add(door);
    h.speck('#ffd257', [0, 0.21, 0.112], [0.03, 0.03, 0.01]);
    h.rod('#c8452f', [0.075, 0.2, -0.04], [0.075, 0.35, -0.04], 0.025);
    return h.root;
  }).geometry;
}
const boxOf = (w: number, height: number, d: number) => {
  const shape = roundRect(w, height, 0.012);
  const box = new ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 1 });
  box.translate(0, 0, -d / 2);
  return box;
};
/** Where nothing lies yet. */
export function emptyShape(kit: Kit): BufferGeometry {
  return kit.bake(
    'empty',
    () => new Heap(kit).slab('#e2a65c', 0.88, 0.88, { top: 0.03, thick: 0.03 }).root,
  ).geometry;
}
export function stoneShape(kit: Kit): BufferGeometry {
  return kit.bake('stone', () => {
    const h = new Heap(kit);
    h.ball('#8a8f9c', [-0.08, 0.1, -0.03], [0.34, 0.27, 0.3], [0, 0.4, 0.1]);
    h.ball('#a3a8b5', [0.2, 0.07, 0.14], [0.22, 0.18, 0.2]);
    h.ball('#6fb35c', [-0.14, 0.3, -0.06], [0.17, 0.06, 0.15]);
    return h.root;
  }).geometry;
}

// ---- Who lives there --------------------------------------------------------------------------------

const eyes = (h: Heap, y: number, z: number, apart: number, r = 0.021) => {
  for (const side of [-1, 1]) h.speck(INK, [side * apart, y, z], r);
};
/** About 0.3 tall, looking at the child, standing on the ground. */
const ANIMALS: Readonly<Record<Land, (h: Heap) => void>> = {
  // A bunny.
  meadow: (h) => {
    h.ball('#fff8f0', [0, 0.085, 0], [0.085, 0.09, 0.08]);
    h.ball('#ffffff', [0, 0.2, 0.02], [0.08, 0.075, 0.072]);
    for (const side of [-1, 1]) {
      h.ball('#ffffff', [side * 0.036, 0.32, 0], [0.024, 0.085, 0.018], [0, 0, side * -0.16]);
      h.speck('#ff9cc4', [side * 0.037, 0.32, 0.015], [0.012, 0.055, 0.008]);
      h.ball('#ffffff', [side * 0.045, 0.02, 0.06], [0.03, 0.024, 0.045]);
    }
    h.speck('#ff7fa8', [0, 0.192, 0.092], [0.014, 0.01, 0.01]);
    eyes(h, 0.215, 0.084, 0.034);
  },
  // A squirrel.
  forest: (h) => {
    h.ball('#d9702b', [0, 0.085, 0], [0.072, 0.09, 0.068]);
    h.ball('#ffe6c8', [0, 0.08, 0.035], [0.045, 0.064, 0.045]);
    h.ball('#e0793a', [0, 0.2, 0.02], [0.076, 0.07, 0.068]);
    h.ball('#ffe6c8', [0, 0.18, 0.07], [0.036, 0.028, 0.028]);
    h.ball('#d9702b', [0.1, 0.13, -0.06], [0.05, 0.13, 0.05], [0.2, 0, -0.35]);
    h.ball('#f0a05c', [0.14, 0.26, -0.05], [0.052, 0.06, 0.045]);
    for (const side of [-1, 1]) h.cone('#c05e1f', [side * 0.05, 0.28, 0.01], 0.022, 0.07);
    h.speck(INK, [0, 0.19, 0.1], [0.012, 0.01, 0.01]);
    eyes(h, 0.215, 0.08, 0.034);
  },
  // A duck, that swims.
  lake: (h) => {
    h.ball('#ffd23e', [0, 0.05, -0.02], [0.1, 0.07, 0.125]);
    h.cone('#ffc21a', [0, 0.09, -0.15], 0.045, 0.08, [-1.1, 0, 0]);
    h.ball('#ffdb5e', [0, 0.18, 0.045], [0.074, 0.074, 0.07]);
    for (const side of [-1, 1])
      h.ball('#ffc21a', [side * 0.09, 0.07, -0.02], [0.02, 0.045, 0.08], [0, 0, side * 0.2]);
    h.ball('#ff8a1f', [0, 0.163, 0.122], [0.036, 0.014, 0.04]);
    eyes(h, 0.2, 0.104, 0.032);
  },
  // An otter.
  sand: (h) => {
    h.ball('#8a5a38', [0, 0.095, 0], [0.07, 0.105, 0.066]);
    h.ball('#f0d2a6', [0, 0.09, 0.034], [0.046, 0.075, 0.045]);
    h.ball('#9a6844', [0, 0.225, 0.015], [0.076, 0.068, 0.068]);
    h.ball('#f0d2a6', [0, 0.205, 0.066], [0.045, 0.032, 0.028]);
    h.ball('#7a4d2e', [0, 0.03, -0.1], [0.03, 0.026, 0.09]);
    for (const side of [-1, 1]) {
      h.speck('#7a4d2e', [side * 0.066, 0.272, 0.005], 0.024);
      h.ball('#7a4d2e', [side * 0.06, 0.11, 0.045], [0.02, 0.05, 0.022], [0, 0, side * 0.5]);
    }
    h.speck(INK, [0, 0.22, 0.094], [0.018, 0.013, 0.01]);
    eyes(h, 0.245, 0.076, 0.036);
  },
  // A lamb.
  mountain: (h) => {
    for (const [x, y, z, r] of [
      [0, 0.12, -0.02, 0.095],
      [-0.055, 0.14, -0.06, 0.06],
      [0.055, 0.14, -0.06, 0.06],
      [0, 0.1, -0.1, 0.06],
      [0, 0.255, 0.015, 0.05],
    ] as const)
      h.ball('#fffaf0', [x, y, z], r);
    for (const side of [-1, 1]) {
      h.rod('#4a4358', [side * 0.045, 0, 0.03], [side * 0.045, 0.08, 0.02], 0.016);
      h.ball('#5c5470', [side * 0.078, 0.205, 0.045], [0.034, 0.016, 0.02], [0, 0, side * -0.4]);
    }
    h.ball('#5c5470', [0, 0.195, 0.06], [0.052, 0.062, 0.05]);
    for (const side of [-1, 1]) {
      h.speck('#ffffff', [side * 0.024, 0.215, 0.1], 0.018);
      h.speck(INK, [side * 0.024, 0.215, 0.112], 0.011);
    }
  },
};
export const animalShape = (kit: Kit, land: Land): BufferGeometry =>
  kit.bake(`animal ${land}`, () => {
    const h = new Heap(kit);
    ANIMALS[land](h);
    return h.root;
  }).geometry;

// ---- Many of the same ------------------------------------------------------------------------------

/** Every copy of one shape in the scene, placed anew each frame, in one draw. */
export class Stamps {
  readonly mesh: InstancedMesh;
  private count = 0;
  private readonly at = new Matrix4();
  constructor(shape: BufferGeometry, material: Material, most: number) {
    this.mesh = new InstancedMesh(shape, material, most);
    this.mesh.count = 0;
    // Placed all over the picture: the box round the first copy says nothing.
    this.mesh.frustumCulled = false;
  }
  begin() {
    this.count = 0;
  }
  put(parent: Matrix4, local: Matrix4, color?: Color) {
    if (this.count >= this.mesh.instanceMatrix.count) return;
    this.mesh.setMatrixAt(this.count, this.at.multiplyMatrices(parent, local));
    if (color) this.mesh.setColorAt(this.count, color);
    this.count++;
  }
  end() {
    this.mesh.count = this.count;
    this.mesh.visible = this.count > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

/** All that lies and lives on the shells. */
export class LandStamps {
  readonly root = new Group();
  readonly fields: Readonly<Record<Land, Stamps>>;
  readonly bridges: Readonly<Record<Land, Stamps>>;
  readonly animals: Readonly<Record<Land, Stamps>>;
  readonly houses: Stamps;
  readonly empties: Stamps;
  readonly stones: Stamps;
  /** A frame of light round a field. */
  readonly rings: Stamps;
  private readonly all: Stamps[] = [];

  constructor(kit: Kit, spots: number) {
    const stamps = (shape: BufferGeometry, most: number, material: Material = kit.painted) => {
      const one = new Stamps(shape, material, most);
      this.all.push(one);
      this.root.add(one.mesh);
      return one;
    };
    const each = (shape: (kit: Kit, land: Land) => BufferGeometry, most: number) =>
      Object.fromEntries(
        LANDS.map((land) => [land, stamps(shape(kit, land), most)]),
      ) as unknown as Readonly<Record<Land, Stamps>>;
    this.empties = stamps(emptyShape(kit), spots);
    this.stones = stamps(stoneShape(kit), spots);
    this.fields = each(fieldShape, spots + 12);
    this.bridges = each(bridgeShape, spots * 2);
    this.houses = stamps(houseShape(kit), spots * 2);
    this.animals = each(animalShape, spots * 4);
    const ring = new ShapeGeometry(
      (() => {
        const shape = roundRect(1.02, 1.02, 0.17);
        shape.holes.push(roundRect(0.86, 0.86, 0.12));
        return shape;
      })(),
      4,
    );
    ring.rotateX(-Math.PI / 2);
    this.rings = stamps(
      ring,
      spots + 12,
      new MeshBasicMaterial({ transparent: true, opacity: 0.95, depthTest: false }),
    );
    this.rings.mesh.renderOrder = 4;
  }
  begin() {
    for (const one of this.all) one.begin();
  }
  end() {
    for (const one of this.all) one.end();
  }
}

// ---- The turtle -------------------------------------------------------------------------------------

export interface Skin {
  readonly skin: string;
  readonly light: string;
  readonly dark: string;
  readonly shell: string;
  readonly plate: string;
  readonly rim: string;
}
export const MATILDA: Skin = {
  skin: '#63c07a',
  light: '#8fdb96',
  dark: '#3c9a58',
  shell: '#b9763a',
  plate: '#d8994f',
  rim: '#8a5228',
};
export const HECTOR: Skin = {
  skin: '#f0a04b',
  light: '#ffc47c',
  dark: '#c97a28',
  shell: '#7d5aa8',
  plate: '#a27fd0',
  rim: '#573b80',
};
/** How deep the shell goes down, and where the water touches it. */
export const WATER = -0.4;

/** The turtle under the land: her head looks out in front, four flippers paddle at the corners. */
export class Turtle {
  readonly root = new Group();
  /** From her nose to her neck, turned as one. */
  readonly head = new Group();
  private readonly lids: Mesh;
  private readonly smile: Mesh;
  private readonly flippers: Group[] = [];
  private readonly front: number;

  constructor(kit: Kit, grid: Grid, skin: Skin, aside: boolean) {
    const w = grid.cols / 2 + RIM;
    const d = grid.rows / 2 + RIM;
    const key = `${skin.skin} ${grid.cols}x${grid.rows} ${aside}`;
    const body = kit.bake(`shell ${key}`, () => {
      const h = new Heap(kit);
      h.slab(skin.rim, w * 2 - 0.05, d * 2 - 0.05, {
        top: -0.12,
        thick: 0.34,
        radius: 0.75,
        bevel: 0.12,
      });
      h.slab(skin.shell, w * 2, d * 2, { top: 0, thick: 0.1, radius: 0.72, bevel: 0.08 });
      // Plates all along the rim.
      const plate = (x: number, z: number, along: boolean) =>
        h.round(skin.plate, [x, -0.03, z], along ? [0.4, 0.075, 0.13] : [0.13, 0.075, 0.4]);
      for (let col = 0; col < grid.cols; col++)
        for (const side of [-1, 1])
          plate(col - (grid.cols - 1) / 2, side * (d - RIM / 2 + 0.03), true);
      for (let row = 0; row < grid.rows; row++)
        for (const side of [-1, 1])
          plate(side * (w - RIM / 2 + 0.03), row - (grid.rows - 1) / 2, false);
      return h.root;
    });
    this.root.add(body);

    // Her front looks along +z; where the box is wide she lies across, looking to the right.
    const facing = new Group();
    facing.rotation.y = aside ? Math.PI / 2 : 0;
    this.root.add(facing);
    this.front = aside ? w : d;
    const wide = aside ? d : w;
    const neck = kit.bake(
      `neck ${skin.skin}`,
      () => new Heap(kit).round(skin.dark, [0, -0.2, 0.05], [0.33, 0.26, 0.5]).root,
    );
    neck.position.z = this.front;
    facing.add(neck, this.head);
    this.head.position.set(0, 0.06, this.front + 0.5);
    this.head.add(
      kit.bake(`head ${skin.skin}`, () => {
        const h = new Heap(kit);
        h.round(skin.skin, [0, 0.12, 0.12], [0.5, 0.42, 0.5]);
        h.round(skin.light, [0, -0.02, 0.3], [0.41, 0.25, 0.38]);
        for (const [x, y, z, r] of [
          [0, 0.51, 0.02, 0.1],
          [-0.2, 0.47, -0.04, 0.07],
          [0.2, 0.47, -0.04, 0.07],
        ] as const)
          h.round(skin.dark, [x, y, z], [r, r * 0.35, r]);
        for (const side of [-1, 1]) {
          h.round('#ffffff', [side * 0.23, 0.29, 0.42], [0.145, 0.17, 0.1]);
          h.round(INK, [side * 0.215, 0.29, 0.495], [0.085, 0.105, 0.05]);
          h.round('#ffffff', [side * 0.19, 0.335, 0.54], [0.03, 0.035, 0.02]);
          h.round('#ff9d8a', [side * 0.36, 0.08, 0.42], [0.08, 0.05, 0.05]);
          h.round(skin.dark, [side * 0.05, 0.13, 0.66], [0.018, 0.018, 0.012]);
        }
        return h.root;
      }),
    );
    this.smile = kit.bake('turtle smile', () => {
      const h = new Heap(kit);
      const at = (n: number): Triple => {
        const a = (n / 6 - 0.5) * 1.9;
        return [
          Math.sin(a) * 0.2,
          -Math.cos(a) * 0.13 + 0.12,
          0.665 - Math.abs(Math.sin(a)) * 0.07,
        ];
      };
      for (let n = 0; n < 6; n++) h.rod(INK, at(n), at(n + 1), 0.016);
      return h.root;
    });
    this.lids = kit.bake(`lids ${skin.skin}`, () => {
      const h = new Heap(kit);
      for (const side of [-1, 1])
        h.round(skin.dark, [side * 0.23, 0.3, 0.43], [0.155, 0.175, 0.125]);
      return h.root;
    });
    this.lids.visible = false;
    this.head.add(this.smile, this.lids);

    for (const [side, along] of [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ] as const) {
      const flipper = new Group();
      flipper.position.set(side * (wide - 0.25), -0.26, along * (this.front - 0.45));
      const fore = along > 0;
      const blade = kit.bake(`flipper ${skin.skin} ${side} ${fore}`, () => {
        const h = new Heap(kit);
        const turn = side * (fore ? 0.45 : -0.6);
        h.round(
          skin.skin,
          [side * 0.42, -0.04, along * 0.18],
          [fore ? 0.56 : 0.44, 0.1, 0.23],
          [0, -turn, 0],
        );
        for (const [x, z] of [
          [0.45, 0.15],
          [0.62, 0.24],
          [0.33, 0.1],
        ] as const)
          h.round(skin.light, [side * x, 0.045, along * z], [0.07, 0.02, 0.055]);
        return h.root;
      });
      flipper.add(blade);
      this.flippers.push(flipper);
      facing.add(flipper);
    }
    const tail = kit.bake(
      `tail ${skin.skin}`,
      () => new Heap(kit).cone(skin.skin, [0, 0, 0], 0.13, 0.42, [-Math.PI / 2, 0, 0]).root,
    );
    tail.position.set(0, -0.26, -this.front - 0.12);
    facing.add(tail);
  }

  /** `paddle` swings the flippers, `closed` shuts her eyes. */
  move(t: number, paddle: number, closed: boolean, speed = 1.3) {
    this.flippers.forEach((flipper, n) => {
      const beat = Math.sin(t * speed * 2 + (n === 0 || n === 3 ? 0 : Math.PI));
      flipper.rotation.y = beat * 0.3 * paddle;
      flipper.rotation.z = Math.cos(t * speed * 2 + n) * 0.12 * paddle;
    });
    this.lids.visible = closed;
  }
}

// ---- The gull and the sea ----------------------------------------------------------------------------

export interface Gull {
  readonly root: Group;
  readonly wings: readonly [Group, Group];
}
/** Flies towards +x with a tile under its feet. */
export function makeGull(kit: Kit): Gull {
  const root = new Group();
  root.add(
    kit.bake('gull', () => {
      const h = new Heap(kit);
      h.round('#ffffff', [0, 0, 0], [0.62, 0.26, 0.28]).round(
        '#ffffff',
        [0.55, 0.2, 0],
        [0.24, 0.22, 0.2],
      );
      h.cone('#f2a03d', [0.86, 0.16, 0], 0.08, 0.26, [0, 0, -Math.PI / 2 - 0.15]);
      h.cone('#c3d0dd', [-0.68, 0.02, 0], 0.17, 0.34, [0, 0, Math.PI / 2]);
      for (const side of [-1, 1]) {
        h.round(INK, [0.66, 0.26, side * 0.15], [0.045, 0.05, 0.03]);
        h.rod('#f2a03d', [-0.05, -0.2, side * 0.1], [0, -0.45, side * 0.1], 0.03);
      }
      h.slab('#2f9a62', 0.5, 0.5, { top: -0.44, thick: 0.05, x: -0.25 });
      h.slab('#3fb0e8', 0.5, 0.5, { top: -0.44, thick: 0.05, x: 0.27 });
      return h.root;
    }),
  );
  const wings = [-1, 1].map((side) => {
    const wing = new Group();
    wing.position.set(0.05, 0.12, side * 0.18);
    wing.add(
      kit.bake(
        `gull wing ${side}`,
        () =>
          new Heap(kit)
            .round('#dfe7ef', [0, 0, side * 0.42], [0.24, 0.05, 0.5])
            .round('#8fa3b8', [-0.08, 0, side * 0.92], [0.16, 0.045, 0.34]).root,
      ),
    );
    root.add(wing);
    return wing;
  }) as unknown as [Group, Group];
  return { root, wings };
}

/** A small island with a palm, for the edges of the picture. */
export function makeIslet(kit: Kit, kind: number): Mesh {
  return kit.bake(`islet ${kind % 3}`, () => {
    const h = new Heap(kit);
    h.round('#7fe0df', [0, WATER, 0], [1.05, 0.02, 0.85]);
    h.round('#f7dfa0', [0, WATER, 0], [0.8, 0.22, 0.62]);
    if (kind % 3 === 2) {
      h.round('#8a8f9c', [-0.1, WATER + 0.2, 0], [0.42, 0.34, 0.34]);
      h.round('#a3a8b5', [0.3, WATER + 0.14, 0.1], [0.26, 0.2, 0.22]);
      return h.root;
    }
    h.round('#7cc65a', [0, WATER + 0.12, -0.04], [0.56, 0.18, 0.42]);
    const lean = kind % 3 ? 0.3 : -0.25;
    const top: Triple = [lean, WATER + 1.25, -0.1];
    h.rod('#9c6234', [0, WATER + 0.2, -0.05], [lean * 0.5, WATER + 0.75, -0.1], 0.09, 0.07);
    h.rod('#a96d3c', [lean * 0.5, WATER + 0.74, -0.1], top, 0.07, 0.055);
    for (let n = 0; n < 7; n++) {
      const a = (n / 7) * Math.PI * 2;
      h.round(
        n % 2 ? '#3aa654' : '#57c06c',
        [top[0] + Math.cos(a) * 0.36, top[1] - 0.04, top[2] + Math.sin(a) * 0.36],
        [0.42, 0.045, 0.13],
        [0, -a, 0.32],
      );
    }
    h.round('#7a4a22', [top[0] + 0.08, top[1] - 0.1, top[2] + 0.12], [0.09, 0.09, 0.09]);
    return h.root;
  });
}

/** Shallow, sunny water: soft light and the net of brighter lines that the waves throw on sand. */
export function seaTexture(): CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  if (c) {
    c.fillStyle = '#3fbfd4';
    c.fillRect(0, 0, size, size);
    let seed = 7;
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    // Drawn on all sides of the tile, so its edges meet.
    const around = (draw: () => void) => {
      for (const x of [-size, 0, size])
        for (const y of [-size, 0, size]) {
          c.save();
          c.translate(x, y);
          draw();
          c.restore();
        }
    };
    for (let n = 0; n < 16; n++) {
      const [x, y, r] = [random() * size, random() * size, 50 + random() * 80];
      const color = n % 2 ? '116, 224, 226' : '42, 160, 200';
      around(() => {
        const glow = c.createRadialGradient(x, y, 0, x, y, r);
        glow.addColorStop(0, `rgba(${color}, .55)`);
        glow.addColorStop(1, `rgba(${color}, 0)`);
        c.fillStyle = glow;
        c.fillRect(x - r, y - r, r * 2, r * 2);
      });
    }
    c.lineCap = 'round';
    for (let n = 0; n < 34; n++) {
      const [x, y, w] = [random() * size, random() * size, 26 + random() * 44];
      const [bend, thick] = [8 + random() * 12, 2.5 + random() * 3];
      around(() => {
        c.strokeStyle = 'rgba(224, 252, 250, .5)';
        c.lineWidth = thick;
        c.beginPath();
        c.moveTo(x - w, y);
        c.quadraticCurveTo(x - w / 2, y - bend, x, y);
        c.quadraticCurveTo(x + w / 2, y + bend, x + w, y - 2);
        c.stroke();
      });
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}
