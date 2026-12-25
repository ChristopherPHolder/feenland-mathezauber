import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  type MeshBasicMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
} from 'three';
import { ball, type Bit, box, line } from '../../shared/bits/bits';
import { solids } from '../../shared/bits/bits-solid';
import { roundRect } from '../../shared/three/heap';
import type { Kit } from '../../shared/three/toy-kit';
import { type Kat, katOf } from './dig-kat';
import { RIM } from './dig-layout';
import { DUNES, FLAG, INK, SAND, SKY, SUN, WALL } from './dig-looks';

const many = (mesh: Mesh, most: number): InstancedMesh => {
  const all = new InstancedMesh(mesh.geometry, mesh.material, most);
  all.frustumCulled = false;
  return all;
};
/** There are up to 64 of each on a wall, and small: a coarse ball will do. */
function coarse(kit: Kit, root: Group): Group {
  const lump = kit.shape('lump', () => new SphereGeometry(1, 12, 7));
  root.traverse((one) => {
    if (one instanceof Mesh && one.geometry === kit.ball) one.geometry = lump;
  });
  return root;
}
/** The crust on a square, lumpy and speckled. */
export const makeSand = (kit: Kit, most: number) =>
  many(
    kit.bake('sand', () =>
      coarse(
        kit,
        solids(kit, [
          box(SAND.base, 0, 0, 0.97, 0.97, { r: 0.22, deep: 0.26 }),
          ball(SAND.light, -0.16, -0.14, 0.56, 0.5, { z: 0.2, deep: 0.1 }),
          ball(SAND.base, 0.2, 0.18, 0.5, 0.46, { z: 0.2, deep: 0.12 }),
          ...[
            [-0.3, 0.26],
            [0.32, -0.28],
            [0.04, 0.02],
            [-0.02, -0.36],
            [0.34, 0.3],
          ].map(([x, y]) => ball(SAND.dark, x!, y!, 0.09, 0.08, { z: 0.26, deep: 0.05 })),
        ]),
      ),
    ),
    most,
  );
/** A glazed stone; its colour comes with the instance. */
export const makeStones = (kit: Kit, most: number) =>
  many(
    kit.bake('stone', () => solids(kit, [box('#ffffff', 0, 0, 0.9, 0.9, { r: 0.13, deep: 0.16 })])),
    most,
  );
export const makeFlags = (kit: Kit, most: number) =>
  many(
    kit.bake('flag', () => {
      const root = coarse(
        kit,
        solids(kit, [
          ball(SAND.dark, -0.14, 0.36, 0.4, 0.16, { z: 0.24, deep: 0.1 }),
          line('#6b4420', [-0.14, 0.34], [-0.14, -0.34], 0.08, { z: 0.26 }),
        ]),
      );
      const cloth = new Shape();
      cloth.moveTo(-0.12, 0.36);
      cloth.lineTo(0.36, 0.17);
      cloth.lineTo(-0.12, -0.03);
      cloth.closePath();
      const mesh = new Mesh(new ShapeGeometry(cloth), kit.mat(FLAG));
      mesh.position.z = 0.33;
      root.add(mesh);
      return root;
    }),
    most,
  );

/** The old wall round the squares, from their upper left corner. One unit is one square. */
export const makeWall = (
  kit: Kit,
  { columns, rows, beside, above }: Record<'columns' | 'rows' | 'beside' | 'above', number>,
): Mesh =>
  kit.bake(`wall ${columns} ${rows} ${beside} ${above}`, () => {
    const wide = columns + beside + RIM * 2;
    const high = rows + above + RIM * 2;
    const x = columns / 2 - beside / 2;
    const y = rows / 2 - above / 2;
    const left = -beside - RIM;
    const top = -above - RIM;
    const bits: Bit[] = [
      box(WALL.dark, x, y + 0.05, wide + 0.12, high + 0.1, { r: 0.24, z: -0.9, deep: 0.5 }),
      box(WALL.stone, x, y, wide, high, { r: 0.2, z: -0.5, deep: 0.46 }),
      // A worn cornice, with a piece missing.
      box(WALL.light, x - wide * 0.14, top + 0.03, wide * 0.66, 0.22, {
        r: 0.1,
        z: -0.4,
        deep: 0.5,
      }),
      box(WALL.light, x + wide * 0.36, top + 0.05, wide * 0.24, 0.2, {
        r: 0.1,
        z: -0.4,
        deep: 0.46,
      }),
      // Cracks.
      line(WALL.dark, [left + 0.1, top + 0.5], [left + 0.42, top + 0.72], 0.05, { z: -0.06 }),
      line(WALL.dark, [left + 0.42, top + 0.72], [left + 0.36, top + 0.94], 0.05, { z: -0.06 }),
      box(WALL.dark, columns / 2, rows / 2, columns + 0.14, rows + 0.14, {
        r: 0.14,
        z: -0.05,
        deep: 0.06,
      }),
    ];
    for (let n = 0; n < columns * rows; n++) {
      const [cx, cy] = [(n % columns) + 0.5, Math.floor(n / columns) + 0.5];
      bits.push(box(WALL.bare, cx, cy, 0.92, 0.92, { r: 0.12, z: 0.0, deep: 0.03 }));
      bits.push(box(WALL.hollow, cx, cy + 0.02, 0.76, 0.74, { r: 0.1, z: 0.01, deep: 0.03 }));
    }
    return solids(kit, bits);
  });

/** A beetle that lived under the sand where nothing was. */
export const makeBeetle = (kit: Kit): Mesh =>
  kit.bake('beetle', () =>
    solids(kit, [
      ...[-0.16, 0, 0.16].flatMap((y) => [
        line(INK, [-0.32, y - 0.05], [0.32, y - 0.05], 0.05, { z: 0.02 }),
      ]),
      ball('#2f8a72', 0, 0.03, 0.42, 0.52, { z: 0.06, deep: 0.16 }),
      line(INK, [0, -0.16], [0, 0.26], 0.035, { z: 0.2 }),
      ball('#246b58', 0, -0.25, 0.3, 0.22, { z: 0.06, deep: 0.14 }),
      ball('#ffffff', -0.08, -0.29, 0.1, 0.1, { z: 0.18, deep: 0.04 }),
      ball('#ffffff', 0.08, -0.29, 0.1, 0.1, { z: 0.18, deep: 0.04 }),
      ball(INK, -0.08, -0.3, 0.05, 0.05, { z: 0.22, deep: 0.03 }),
      ball(INK, 0.08, -0.3, 0.05, 0.05, { z: 0.22, deep: 0.03 }),
    ]),
  );

/** A meerkat: its feet at the origin, two units tall. */
export class KatModel {
  readonly root = new Group();
  readonly head = new Group();
  readonly arms: readonly [Group, Group];
  private readonly open = new Group();
  private readonly shut: Mesh;
  private readonly laugh: Mesh;
  private readonly kat: Kat;

  constructor(kit: Kit, index: number) {
    this.kat = katOf(index);
    const { body, head, arms, eyes } = this.kat;
    this.root.add(kit.bake(`kat ${index}`, () => solids(kit, body)));
    this.head.position.set(head.x, -head.y, 0);
    this.head.add(kit.bake(`kat head ${index}`, () => solids(kit, head.bits)));
    const limb = (n: 0 | 1) => {
      const { x, y, bits } = arms[n];
      const group = new Group();
      group.position.set(x, -y, 0);
      group.add(kit.bake(`kat arm ${index} ${n}`, () => solids(kit, bits)));
      return group;
    };
    this.arms = [limb(0), limb(1)];
    this.open.add(
      kit.bake('kat eyes', () =>
        solids(
          kit,
          eyes.flatMap(({ x, y }) => [
            ball('#ffffff', x, y, 0.13, 0.13, { z: 0.31, deep: 0.05 }),
            ball(INK, x, y, 0.08, 0.08, { z: 0.35, deep: 0.03 }),
          ]),
        ),
      ),
    );
    this.shut = kit.bake('kat lids', () =>
      solids(
        kit,
        eyes.flatMap(({ x, y }) => [
          line('#ffffff', [x - 0.06, y + 0.02], [x, y - 0.03], 0.035, { z: 0.35 }),
          line('#ffffff', [x, y - 0.03], [x + 0.06, y + 0.02], 0.035, { z: 0.35 }),
        ]),
      ),
    );
    this.laugh = kit.bake('kat laugh', () =>
      solids(kit, [ball('#c23a55', 0, -0.07, 0.13, 0.12, { z: 0.36, deep: 0.05 })]),
    );
    this.head.add(this.open, this.shut, this.laugh);
    this.root.add(this.head, ...this.arms);
    this.face('watch');
  }
  face(mood: 'watch' | 'cheer' | 'duck') {
    this.open.visible = mood === 'watch';
    this.shut.visible = mood !== 'watch';
    this.laugh.visible = mood === 'cheer';
  }
}

/** The ground: ten units wide, its edge at zero. */
export const makeGround = (kit: Kit): Mesh =>
  kit.bake('ground', () =>
    solids(kit, [
      box(DUNES.ground, 0, 3, 10, 6, { r: 0.01, z: -3, deep: 2.4 }),
      box('#f0bd6e', 0, 0.05, 10, 0.1, { r: 0.01, z: -3, deep: 2.44 }),
    ]),
  );
/** Far away: the dunes, two pyramids and the sun, in a box ten wide and from zero up. */
export function makeFar(kit: Kit): Group {
  const root = new Group();
  const flat = (points: readonly (readonly [number, number])[], color: string, z: number) => {
    const shape = new Shape();
    points.forEach(([x, y], n) => (n ? shape.lineTo(x, y) : shape.moveTo(x, y)));
    shape.closePath();
    const mesh = new Mesh(new ShapeGeometry(shape), kit.mat(color));
    mesh.position.z = z;
    return mesh;
  };
  const hill = (up: number, wave: number, shift: number) => {
    const points: [number, number][] = [[-5, 0]];
    for (let x = -5; x <= 5.01; x += 0.25)
      points.push([
        x,
        up + Math.sin(x * 0.9 + shift) * wave + Math.sin(x * 2.1 + shift) * wave * 0.3,
      ]);
    points.push([5, 0]);
    return points;
  };
  root.add(
    kit.bake('far', () => {
      const all = new Group();
      const pyramid = (x: number, size: number) => {
        const top = [x, size * 0.78] as const;
        all.add(
          flat([[x - size * 0.7, 0], top, [x + size * 0.22, 0]], '#f0c27a', -2),
          flat([[x + size * 0.22, 0], top, [x + size * 0.7, 0]], '#d39c50', -2),
        );
      };
      pyramid(-3.5, 2.3);
      pyramid(3.9, 1.5);
      all.add(
        flat(hill(0.75, 0.22, 0), DUNES.far, -1.6),
        flat(hill(0.42, 0.16, 2), DUNES.near, -1.2),
      );
      return all;
    }),
  );
  return root;
}
export const makeSun = (kit: Kit): Mesh =>
  kit.bake('sun', () => solids(kit, [ball(SUN, 0, 0, 2, 2, { deep: 0.2 })]));

/** The evening light behind it all, from the horizon up; one unit wide and high. */
export function makeSky(kit: Kit, material: MeshBasicMaterial): Mesh {
  const geometry = kit.shape('sky', () => {
    const made = new BufferGeometry();
    made.setAttribute(
      'position',
      new Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3),
    );
    made.setAttribute(
      'normal',
      new Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3),
    );
    const low = kit.mat(SKY.low).color;
    const high = kit.mat(SKY.high).color;
    made.setAttribute(
      'color',
      new Float32BufferAttribute(
        [low, low, high, high].flatMap(({ r, g, b }) => [r, g, b]),
        3,
      ),
    );
    made.setIndex([0, 1, 2, 0, 2, 3]);
    return made;
  });
  // It is light itself, so no lamp of the scene dims it.
  return new Mesh(geometry, material);
}
/** A flat square with round corners, for the light on a square. */
export const makeGlowShape = (kit: Kit) =>
  kit.shape('glow', () => new ShapeGeometry(roundRect(0.92, 0.92, 0.2), 4));
/** A wall of flying sand: its front edge at zero, its foot on the ground. */
export const makeCloud = (kit: Kit): Mesh =>
  kit.bake('cloud', () => {
    const root = new Group();
    // Its body, and small light billows all along the front, the way real sand boils up.
    const puffs = [
      [1.9, 1.1, 1.5, '#d9a866'],
      [2.3, 2.9, 1.5, '#cf9b59'],
      [3.9, 1.6, 2.2, '#c8924f'],
      [4.2, 3.9, 1.9, '#bf8846'],
      [0.6, 0.35, 0.62, '#efcf98'],
      [0.35, 1.15, 0.5, '#f3d7a4'],
      [0.75, 1.85, 0.6, '#e8c287'],
      [0.5, 2.65, 0.46, '#f0d09a'],
      [0.95, 3.3, 0.62, '#e4bb7d'],
      [1.35, 4.15, 0.55, '#eccb93'],
      [2.05, 4.7, 0.7, '#dfb273'],
      [3.1, 5.3, 0.75, '#e6c088'],
      [4.4, 5.7, 0.8, '#d9aa68'],
      [1.3, 1.1, 0.72, '#e6be82'],
      [1.55, 2.5, 0.7, '#dcae6d'],
      [2.3, 3.7, 0.72, '#e0b476'],
    ] as const;
    for (const [n, [x, y, r, color]] of puffs.entries())
      root.add(kit.blob(kit.mat(color), r, r * 0.92, r * 0.5, x, y, n < 4 ? 0 : 0.7));
    return root;
  });
