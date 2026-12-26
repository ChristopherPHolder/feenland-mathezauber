import {
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  ExtrudeGeometry,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  RepeatWrapping,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
} from 'three';
import { Heap, type Triple } from '../../shared/three/heap';
import { Stamps } from '../../shared/three/stamps';
import type { Kit } from '../../shared/three/toy-kit';
import { type Butterfly, inner, marksOf, wingLine } from './jam-butterflies';
import { BRANCH, type Grid } from './jam-layout';
import { BERRY_RED, BRANCH_WOOD, CELL, LADY, LEAF, leafLine, VEIN, veinsOf } from './jam-looks';

const INK = '#1d1a33';
/** The leaf hangs this high over the ground. */
export const GROUND = -1.4;
/** Radius of a caterpillar's body. */
export const BODY = 0.3;

// ---- The leaf and the branch --------------------------------------------------------------------------

/** The leaf with its veins and a light patch for every cell; it is made anew for every size. */
export function makeLeaf(kit: Kit, grid: Grid): Group {
  const group = new Group();
  const outline = new Shape();
  leafLine(grid).forEach(([x, z], n) => (n ? outline.lineTo(x, -z) : outline.moveTo(x, -z)));
  const blade = new ExtrudeGeometry(outline, {
    depth: 0.05,
    bevelEnabled: true,
    bevelSize: 0.07,
    bevelThickness: 0.06,
    bevelSegments: 2,
  });
  blade.rotateX(-Math.PI / 2);
  // Its edge hangs down a little.
  const place = blade.getAttribute('position');
  const [a, b] = [grid.cols / 2 + 0.6, grid.rows / 2 + 0.6];
  for (let n = 0; n < place.count; n++) {
    const [x, z] = [place.getX(n), place.getZ(n)];
    const out = Math.max(Math.abs(x) / a, Math.abs(z) / b);
    place.setY(n, place.getY(n) - 0.12 - Math.max(0, out - 0.82) * 0.5);
  }
  blade.computeVertexNormals();
  group.add(new Mesh(blade, kit.mat(LEAF)));
  const veins = kit.bake(`veins ${grid.cols}x${grid.rows}`, () => {
    const h = new Heap(kit);
    veinsOf(grid).forEach(([x, z, tx, tz], n) => {
      const thick = n ? 0.035 : 0.055;
      h.rod(VEIN, [x, -0.03, z], [tx, -0.05, tz], thick, thick * 0.4);
    });
    return h.root;
  });
  group.add(veins);
  const cells = kit.bake(`cells ${grid.cols}x${grid.rows}`, () => {
    const h = new Heap(kit);
    for (let row = 0; row < grid.rows; row++)
      for (let col = 0; col < grid.cols; col++)
        h.slab((row + col) % 2 ? CELL : '#b6e88a', 0.92, 0.92, {
          top: 0.012,
          thick: 0.01,
          radius: 0.2,
          bevel: 0.014,
          x: col - (grid.cols - 1) / 2,
          z: row - (grid.rows - 1) / 2,
        });
    return h.root;
  });
  group.add(cells);
  // The stem, up to the branch.
  group.add(
    kit.bake('stem', () => {
      const h = new Heap(kit);
      h.rod(VEIN, [-0.4, -0.05, 0], [BRANCH, 0.05, 0], 0.07, 0.1);
      return h.root;
    }),
  );
  group.children.at(-1)!.position.x = grid.cols / 2 + 0.2;
  return group;
}

/** The branch along the right side; for Benno it also runs along the back. */
export function makeBranch(kit: Kit, grid: Grid, duo: boolean): Mesh {
  const x = grid.cols / 2 + BRANCH + 0.06;
  const back = -grid.rows / 2 - BRANCH;
  return kit.bake(`branch ${grid.cols}x${grid.rows} ${duo}`, () => {
    const h = new Heap(kit);
    const far = 26;
    const thick = 0.17;
    const knot = (at: Triple) => h.round('#7a4d2c', at, [0.2, 0.17, 0.24]);
    if (duo) {
      h.rod(BRANCH_WOOD, [-far, -0.1, back - 1.2], [x, 0, back], 0.24, thick);
      h.round(BRANCH_WOOD, [x, 0, back], [thick * 1.15, thick * 1.1, thick * 1.15]);
      h.rod(BRANCH_WOOD, [x, 0, back], [x, 0, grid.rows / 2], thick, thick);
      knot([-grid.cols / 2 - 0.9, -0.04, back - 0.12]);
    } else {
      h.rod(BRANCH_WOOD, [x + 0.7, -0.1, -far], [x, 0, -grid.rows / 2], 0.3, thick);
      h.rod(BRANCH_WOOD, [x, 0, -grid.rows / 2], [x, 0, grid.rows / 2], thick, thick);
    }
    h.rod(BRANCH_WOOD, [x, 0, grid.rows / 2], [x + 0.5, -0.1, far], thick, 0.26);
    knot([x + 0.03, -0.02, grid.rows / 2 + 0.8]);
    knot([x + 0.06, -0.02, -grid.rows / 2 - (duo ? 0.2 : 0.7)]);
    // Little leaves on the outer side.
    for (const [z, side] of [
      [-grid.rows / 2 - 1.7, 1],
      [grid.rows / 2 + 1.5, 1],
      [grid.rows / 2 + 2.6, -1],
    ] as const) {
      h.rod(VEIN, [x, 0.05, z], [x + side * 0.35, 0.2, z - 0.15], 0.03);
      h.round(
        '#6cbf4b',
        [x + side * 0.72, 0.22, z - 0.3],
        [0.46, 0.04, 0.24],
        [0, side * 0.4, side * 0.12],
      );
    }
    return h.root;
  });
}

/** A flower that waits for somebody: it looks up at the child. */
export function makeFlower(kit: Kit, color: string): Mesh {
  return kit.bake(`flower ${color}`, () => {
    const h = new Heap(kit);
    h.rod('#4f9a3a', [0.2, 0, 0], [0, 0.22, 0], 0.035);
    for (let n = 0; n < 5; n++) {
      const a = (n / 5) * Math.PI * 2 + 0.3;
      h.round(
        color,
        [Math.cos(a) * 0.2, 0.26, Math.sin(a) * 0.2],
        [0.19, 0.05, 0.14],
        [0, -a, 0.18],
      );
      h.ball(
        '#ffffff',
        [Math.cos(a) * 0.13, 0.3, Math.sin(a) * 0.13],
        [0.07, 0.018, 0.03],
        [0, -a, 0.18],
      );
    }
    h.round('#ffd83d', [0, 0.31, 0], [0.11, 0.07, 0.11]);
    return h.root;
  });
}

// ---- Caterpillars and other small ones ------------------------------------------------------------------

/** A head's face, looking along +z: eyes, mouth, feelers. The head itself has the body's colour. */
function faceShape(kit: Kit): BufferGeometry {
  return kit.bake('face', () => {
    const h = new Heap(kit);
    for (const side of [-1, 1]) {
      h.round('#ffffff', [side * 0.125, 0.07, 0.27], [0.105, 0.12, 0.07]);
      h.ball(INK, [side * 0.112, 0.065, 0.335], [0.056, 0.068, 0.03]);
      h.speck('#ffffff', [side * 0.112 + 0.02, 0.095, 0.36], 0.02);
      h.rod(INK, [side * 0.12, 0.27, 0.05], [side * 0.22, 0.48, 0.02], 0.017);
      h.ball(INK, [side * 0.22, 0.49, 0.02], 0.045);
    }
    // A smile of small dots.
    for (let n = -3; n <= 3; n++)
      h.speck(INK, [n * 0.028, -0.115 + n * n * 0.0045, 0.325 - Math.abs(n) * 0.006], 0.017);
    return h.root;
  }).geometry;
}
/** Rosa's blossom and Benno's leaf, on top of the head. */
const HATS = {
  A: (h: Heap) => {
    for (let n = 0; n < 5; n++) {
      const a = (n / 5) * Math.PI * 2;
      h.ball(
        '#ffffff',
        [0.02 + Math.cos(a) * 0.085, 0.36, -0.05 + Math.sin(a) * 0.085],
        [0.07, 0.03, 0.07],
      );
    }
    h.ball('#ffd83d', [0.02, 0.385, -0.05], [0.055, 0.035, 0.055]);
  },
  B: (h: Heap) => {
    h.rod('#3f8a30', [0, 0.3, -0.02], [0.02, 0.46, -0.04], 0.02);
    h.ball('#8fdc5a', [0.12, 0.47, -0.05], [0.14, 0.03, 0.07], [0, 0.3, 0.25]);
    h.ball('#a9ec74', [-0.09, 0.46, -0.03], [0.1, 0.03, 0.055], [0, -0.3, -0.3]);
  },
} as const;
export const makeHat = (kit: Kit, id: 'A' | 'B'): Mesh =>
  kit.bake(`hat ${id}`, () => {
    const h = new Heap(kit);
    HATS[id](h);
    return h.root;
  });

/** A cocoon wound from silk; its colour comes with every copy. */
const cocoonShape = (kit: Kit): BufferGeometry =>
  kit.bake('cocoon', () => {
    const h = new Heap(kit);
    h.round('#f6f0ff', [0, 0, 0], [0.24, 0.38, 0.24]);
    for (let n = -3; n <= 3; n++) {
      const y = n * 0.095;
      const r = 0.245 * Math.sqrt(Math.max(0, 1 - (y / 0.39) ** 2));
      h.round('#ffffff', [0, y, 0], [r + 0.012, 0.026, r + 0.012], [0.16, 0, n % 2 ? 0.12 : -0.12]);
    }
    h.rod('#ffffff', [0, 0.34, 0], [-0.1, 0.5, -0.05], 0.02);
    return h.root;
  }).geometry;

/** The ladybird, looking up at the child: she is as wide as a cell. */
export const makeLadybird = (kit: Kit): Mesh =>
  kit.bake('ladybird', () => {
    const h = new Heap(kit);
    h.round(LADY, [0, 0.2, 0.04], [0.37, 0.29, 0.37]);
    h.round(INK, [0, 0.2, 0.04], [0.022, 0.302, 0.375]);
    for (const [x, z, r] of [
      [0.17, -0.1, 0.075],
      [0.2, 0.17, 0.07],
      [0.09, 0.03, 0.05],
    ] as const)
      for (const side of [-1, 1]) {
        const y = 0.2 + 0.29 * Math.sqrt(1 - (x / 0.37) ** 2 - (z / 0.37) ** 2);
        h.ball(INK, [side * x, y - 0.008, z + 0.04], [r, 0.03, r], [z * 1.6, 0, side * -x * 2.2]);
      }
    // Her face is at the front, where the child sees it.
    h.round(INK, [0, 0.19, 0.33], [0.2, 0.17, 0.14]);
    for (const side of [-1, 1]) {
      h.round('#ffffff', [side * 0.085, 0.27, 0.41], [0.07, 0.08, 0.05]);
      h.ball(INK, [side * 0.08, 0.275, 0.455], [0.036, 0.045, 0.02]);
      h.rod(INK, [side * 0.07, 0.32, 0.36], [side * 0.15, 0.48, 0.38], 0.014);
      h.ball(INK, [side * 0.15, 0.49, 0.38], 0.034);
      for (const z of [-0.14, 0.05, 0.22])
        h.rod(INK, [side * 0.28, 0.1, z], [side * 0.45, 0.02, z + 0.04], 0.03);
    }
    return h.root;
  });

/** Rosa's strawberry, leaning back so that its point shows. */
export const makeBerry = (kit: Kit): Mesh =>
  kit.bake('strawberry', () => {
    const h = new Heap(kit);
    h.round(BERRY_RED, [0, 0.2, -0.06], [0.27, 0.2, 0.2]);
    h.round(BERRY_RED, [0, 0.18, 0.1], [0.19, 0.16, 0.22]);
    h.round(BERRY_RED, [0, 0.16, 0.24], [0.09, 0.09, 0.11]);
    for (const [x, z] of [
      [-0.13, -0.06],
      [0, -0.08],
      [0.13, -0.06],
      [-0.07, 0.07],
      [0.07, 0.07],
      [0, 0.2],
    ] as const)
      h.speck('#ffe9a0', [x, 0.4 - Math.abs(x) * 0.42 - Math.max(0, z) * 0.55, z], 0.024);
    for (let n = 0; n < 5; n++) {
      const a = (n / 5) * Math.PI * 2 + 0.3;
      h.round(
        '#3f8a30',
        [Math.cos(a) * 0.12, 0.36, -0.2 + Math.sin(a) * 0.08],
        [0.12, 0.03, 0.05],
        [0, -a, 0],
      );
    }
    h.rod('#3f8a30', [0, 0.36, -0.2], [0.05, 0.5, -0.3], 0.025);
    return h.root;
  });

export function makeSnail(kit: Kit): Mesh {
  return kit.bake('snail', () => {
    const h = new Heap(kit);
    h.round('#f4c98a', [0, 0.07, 0], [0.5, 0.09, 0.17]);
    h.round('#f4c98a', [0.42, 0.2, 0], [0.15, 0.2, 0.13], [0, 0, -0.35]);
    for (const side of [-1, 1]) {
      h.rod('#e0ab62', [0.5, 0.34, side * 0.06], [0.58, 0.55, side * 0.1], 0.025);
      h.ball('#ffffff', [0.58, 0.57, side * 0.1], 0.06);
      h.ball(INK, [0.6, 0.59, side * 0.1 + 0.03], 0.036);
    }
    h.round('#c9708f', [-0.1, 0.36, 0], [0.33, 0.33, 0.22]);
    // The whorl on the side that shows.
    for (let n = 0; n < 16; n++) {
      const a = n * 0.55;
      const r = 0.27 - n * 0.0155;
      h.ball('#8a3f60', [-0.1 + Math.cos(a) * r, 0.36 + Math.sin(a) * r, 0.17 + n * 0.004], 0.042);
      h.ball('#8a3f60', [-0.1 + Math.cos(a) * r, 0.36 + Math.sin(a) * r * 0.9, -0.17], 0.042);
    }
    return h.root;
  });
}

/** Everything there is many of on a leaf, each in one draw. */
export class LeafStamps {
  readonly root = new Group();
  readonly balls: Stamps;
  readonly feet: Stamps;
  readonly faces: Stamps;
  readonly shades: Stamps;
  readonly glows: Stamps;
  readonly drops: Stamps;
  readonly shines: Stamps;
  readonly bites: Stamps;
  readonly cocoons: Stamps;
  private readonly all: Stamps[] = [];

  constructor(kit: Kit) {
    const add = (one: Stamps, order = 0) => {
      one.mesh.renderOrder = order;
      this.all.push(one);
      this.root.add(one.mesh);
      return one;
    };
    const flat = () => new CircleGeometry(1, 20).rotateX(-Math.PI / 2);
    const paint = (color: string, opacity: number) =>
      new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    this.shades = add(new Stamps(flat(), paint('#1f4a1c', 0.2), 90), 1);
    this.glows = add(new Stamps(flat(), paint('#fff27a', 0.8), 60), 2);
    this.bites = add(new Stamps(flat(), new MeshBasicMaterial({ color: '#2f7a48' }), 6));
    this.balls = add(new Stamps(new SphereGeometry(1, 16, 12), kit.mat('#ffffff'), 120));
    this.feet = add(new Stamps(new SphereGeometry(1, 7, 5), kit.mat('#fefefe'), 180));
    this.faces = add(new Stamps(faceShape(kit), kit.painted, 16));
    this.drops = add(
      new Stamps(
        new SphereGeometry(1, 20, 14),
        kit.mat('#8fdcff', { transparent: true, opacity: 0.72, roughness: 0.08 }),
        4,
      ),
      3,
    );
    this.shines = add(new Stamps(new SphereGeometry(1, 8, 6), paint('#ffffff', 0.95), 8), 4);
    this.cocoons = add(new Stamps(cocoonShape(kit), kit.painted, 8));
  }
  begin() {
    for (const one of this.all) one.begin();
  }
  end() {
    for (const one of this.all) one.end();
  }
  dispose() {
    for (const { mesh } of this.all) {
      mesh.geometry.dispose();
      (mesh.material as Material).dispose();
      mesh.dispose();
    }
  }
}

// ---- Butterflies --------------------------------------------------------------------------------------------

/** A butterfly seen from above: its body along z, its head at the back, its wings to both sides. */
export interface Flyer {
  readonly root: Group;
  readonly wings: readonly [Group, Group];
}
export function makeFlyer(kit: Kit, kind: number, look: Butterfly): Flyer {
  const root = new Group();
  root.add(
    kit.bake('butterfly body', () => {
      const h = new Heap(kit);
      h.round('#3a2a3a', [0, 0, 0.05], [0.07, 0.07, 0.34]);
      h.round('#4a3648', [0, 0.02, -0.3], [0.1, 0.1, 0.1]);
      for (const side of [-1, 1]) {
        h.rod('#3a2a3a', [side * 0.03, 0.05, -0.36], [side * 0.2, 0.12, -0.66], 0.014);
        h.ball('#3a2a3a', [side * 0.2, 0.12, -0.67], 0.035);
      }
      return h.root;
    }),
  );
  const flat = (points: readonly (readonly [number, number])[], color: string, y: number) => {
    const shape = new Shape();
    points.forEach(([x, up], n) => (n ? shape.lineTo(x, up) : shape.moveTo(x, up)));
    const mesh = new Mesh(new ShapeGeometry(shape), kit.mat(color));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    return mesh;
  };
  const wing = () => {
    const pivot = new Group();
    pivot.add(
      kit.bake(`wing ${kind}`, () => {
        const group = new Group();
        (['lower', 'upper'] as const).forEach((part, n) => {
          const outer = wingLine(look.shape, part);
          group.add(flat(outer, look.edge, n * 0.012));
          group.add(flat(inner(outer, part), look.wing, n * 0.012 + 0.005));
        });
        for (const { x, y, r, ring } of marksOf(look)) {
          for (const [size, color, up] of [
            [r, look.mark, 0.024],
            ...(ring ? ([[r * 0.52, look.edge, 0.03]] as const) : []),
          ] as const) {
            const spot = new Mesh(new CircleGeometry(size, 14), kit.mat(color));
            spot.rotation.x = -Math.PI / 2;
            spot.position.set(x, up, -y);
            group.add(spot);
          }
        }
        return group;
      }),
    );
    root.add(pivot);
    return pivot;
  };
  const [right, left] = [wing(), wing()];
  left.scale.x = -1;
  return { root, wings: [right, left] };
}

// ---- The garden below --------------------------------------------------------------------------------------

const GARDEN: readonly ((h: Heap) => void)[] = [
  // Two toadstools.
  (h) => {
    h.round('#fff3e0', [0, 0.35, 0], [0.24, 0.5, 0.24]);
    h.round('#ef5b4c', [0, 0.95, 0], [0.8, 0.42, 0.8]);
    for (const [x, z] of [
      [0, 0.1],
      [0.42, 0.2],
      [-0.4, 0.25],
      [0.1, 0.55],
      [-0.2, -0.35],
    ] as const)
      h.round('#fff8ee', [x, 1.33 - (x * x + z * z) * 0.5, z], [0.13, 0.06, 0.13]);
    h.round('#fff3e0', [1, 0.15, 0.5], [0.15, 0.3, 0.15]);
    h.round('#ff8a5c', [1, 0.5, 0.5], [0.45, 0.24, 0.45]);
  },
  // Clover.
  (h) => {
    for (const [x, z, s] of [
      [0, 0, 1],
      [1, 0.5, 0.75],
      [-0.8, 0.7, 0.7],
    ] as const) {
      h.rod('#3f8a3a', [x, 0, z], [x, 0.8 * s, z], 0.05);
      for (let n = 0; n < 3; n++) {
        const a = (n / 3) * Math.PI * 2 + 0.5;
        h.round(
          '#4fae52',
          [x + Math.cos(a) * 0.42 * s, 0.85 * s, z + Math.sin(a) * 0.42 * s],
          [0.42 * s, 0.06, 0.34 * s],
          [0, -a, 0.12],
        );
      }
    }
  },
  // Daisies.
  (h) => {
    for (const [x, z, s] of [
      [0, 0, 1],
      [1.1, -0.3, 0.7],
      [0.5, 0.9, 0.6],
    ] as const) {
      h.rod('#3f8a3a', [x, 0, z], [x, 1 * s, z], 0.05);
      for (let n = 0; n < 9; n++) {
        const a = (n / 9) * Math.PI * 2;
        h.round(
          '#ffffff',
          [x + Math.cos(a) * 0.45 * s, 1.03 * s, z + Math.sin(a) * 0.45 * s],
          [0.3 * s, 0.05, 0.13 * s],
          [0, -a, 0],
        );
      }
      h.round('#ffd23e', [x, 1.08 * s, z], [0.24 * s, 0.13 * s, 0.24 * s]);
    }
  },
  // Grass.
  (h) => {
    for (let n = 0; n < 9; n++) {
      const a = n * 2.4;
      const x = Math.cos(a) * 0.12 * n;
      const z = Math.sin(a) * 0.09 * n;
      h.rod(
        n % 2 ? '#5fbf5a' : '#3f9a4c',
        [x, 0, z],
        [x * 1.5, 1.4 - n * 0.06, z * 1.3],
        0.1,
        0.012,
      );
    }
  },
];
export const makePlant = (kit: Kit, n: number): Mesh =>
  kit.bake(`plant ${n % GARDEN.length}`, () => {
    const h = new Heap(kit);
    GARDEN[n % GARDEN.length]!(h);
    return h.root;
  });

/** Moss and light on the ground, far enough away to stay soft. */
export function mossTexture(): CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  if (c) {
    c.fillStyle = '#35824c';
    c.fillRect(0, 0, size, size);
    let seed = 11;
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    for (let n = 0; n < 70; n++) {
      const [x, y, r] = [random() * size, random() * size, 26 + random() * 70];
      const color = ['98, 184, 92', '30, 96, 66', '70, 158, 86'][n % 3];
      // Drawn on all sides of the tile, so its edges meet.
      for (const dx of [-size, 0, size])
        for (const dy of [-size, 0, size]) {
          const glow = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
          glow.addColorStop(0, `rgba(${color}, .42)`);
          glow.addColorStop(1, `rgba(${color}, 0)`);
          c.fillStyle = glow;
          c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
        }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}
