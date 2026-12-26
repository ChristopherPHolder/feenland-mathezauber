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
  Vector3,
} from 'three';
import { ball, type Bit, box, shape } from '../../shared/bits/bits';
import { solids } from '../../shared/bits/bits-solid';
import { roundRect } from '../../shared/three/heap';
import type { Kit } from '../../shared/three/toy-kit';
import type { Breed } from './snow-breeds';
import type { ThingId } from './snow-field';
import { ARROW, DARK_WOOD, HILLS, ICE, INK, PINE, ROPE, SKY, SNOW, TEAM, WOOD } from './snow-looks';
import { arrowBits, thingBits } from './snow-things';
import { mountainBits, VILLAGE } from './snow-village';

/** Lays what is drawn on a sheet down on the snow. */
const lying = (root: Group): Group => {
  const flat = new Group();
  root.rotation.x = -Math.PI / 2;
  flat.add(root);
  return flat;
};
const many = (mesh: Mesh, most: number): InstancedMesh => {
  const all = new InstancedMesh(mesh.geometry, mesh.material, most);
  all.frustumCulled = false;
  return all;
};
/** There are up to 64 of each, and small: a coarse ball will do. */
function coarse(kit: Kit, root: Group): Group {
  const lump = kit.shape('lump', () => new SphereGeometry(1, 12, 7));
  root.traverse((one) => {
    if (one instanceof Mesh && one.geometry === kit.ball) one.geometry = lump;
  });
  return root;
}
/** How high the snow lies on a square. */
export const CRUST = 0.34;

/** The snow on a square, or the little heap on a crossing. Its middle at zero. */
export const makeCrust = (kit: Kit, points: boolean, most: number) =>
  many(
    kit.bake(`crust ${points}`, () =>
      coarse(
        kit,
        points
          ? (() => {
              const heap = new Group();
              heap.add(
                kit.blob(kit.mat(SNOW.crust), 0.33, 0.24, 0.31, 0, 0.02, 0),
                kit.blob(kit.mat(SNOW.crust), 0.17, 0.12, 0.16, -0.18, 0.05, 0.13),
              );
              return heap;
            })()
          : lying(
              solids(kit, [
                box(SNOW.crust, 0, 0, 0.95, 0.95, { r: 0.18, deep: CRUST }),
                ball(SNOW.crust, -0.14, -0.12, 0.6, 0.5, { z: CRUST - 0.05, deep: 0.07 }),
                ball(SNOW.crust, 0.22, 0.2, 0.42, 0.36, { z: CRUST - 0.05, deep: 0.06 }),
              ]),
            ),
      ),
    ),
    most,
  );
/** What is under it: a hollow in the ground. */
export const makeHole = (kit: Kit, points: boolean, most: number) =>
  many(
    kit.bake(`hole ${points}`, () =>
      lying(
        solids(
          kit,
          points
            ? [
                ball(SNOW.hole, 0, 0, 0.74, 0.74, { z: 0, deep: 0.02 }),
                ball(SNOW.deep, 0, 0.02, 0.58, 0.56, { z: 0.01, deep: 0.02 }),
              ]
            : [
                box(SNOW.hole, 0, 0, 0.94, 0.94, { r: 0.18, z: 0.0, deep: 0.015 }),
                box(SNOW.deep, 0, 0.02, 0.78, 0.74, { r: 0.16, z: 0.01, deep: 0.015 }),
              ],
        ),
      ),
    ),
    most,
  );
/** A flat square with round corners, for the light on a square. */
export const makeGlowShape = (kit: Kit, points: boolean) =>
  kit.shape(`glow ${points}`, () => {
    const [wide, r] = points ? [0.94, 0.47] : [0.9, 0.2];
    const made = new ShapeGeometry(roundRect(wide, wide, r), 8);
    made.rotateX(-Math.PI / 2);
    return made;
  });

/** The ground under the squares, or the lines of the crossings. From the lower left corner. */
export const makeField = (kit: Kit, columns: number, rows: number, points: boolean): Mesh =>
  kit.bake(`field ${columns} ${rows} ${points}`, () => {
    const bits: Bit[] = points
      ? [
          ...Array.from({ length: columns }, (_, x) =>
            box(SNOW.line, x + 0.5, -rows / 2 + 0.03, x ? 0.045 : 0.1, rows - 0.3, {
              r: 0.02,
              z: x ? 0 : 0.01,
              deep: 0.02,
            }),
          ),
          ...Array.from({ length: rows }, (_, y) =>
            box(SNOW.line, columns / 2 - 0.03, -y - 0.5, columns - 0.3, y ? 0.045 : 0.1, {
              r: 0.02,
              z: y ? 0 : 0.01,
              deep: 0.02,
            }),
          ),
          // Both lines go on from 0: there are arrows at their ends.
          shape(
            SNOW.line,
            [
              [0.36, -rows + 0.16],
              [0.5, -rows - 0.08],
              [0.64, -rows + 0.16],
            ],
            { deep: 0.03 },
          ),
          shape(
            SNOW.line,
            [
              [columns - 0.16, -0.64],
              [columns + 0.08, -0.5],
              [columns - 0.16, -0.36],
            ],
            { deep: 0.03 },
          ),
        ]
      : [
          box(SNOW.edge, columns / 2, -rows / 2, columns + 0.16, rows + 0.16, {
            r: 0.2,
            z: -0.02,
            deep: 0.02,
          }),
        ];
    return lying(solids(kit, bits));
  });

export const makeThing = (kit: Kit, id: ThingId): Mesh =>
  kit.bake(`thing ${id}`, () => lying(solids(kit, thingBits(id))));
/** An arrow to the right, its middle at zero. */
export const makeArrow = (kit: Kit): Mesh =>
  kit.bake('arrow', () => {
    const root = solids(kit, arrowBits(ARROW));
    root.children.forEach((one) => one.position.add(new Vector3(-0.53, 0.5, 0)));
    return lying(root);
  });

export const makeFlag = (kit: Kit): Mesh =>
  kit.bake('flag', () => {
    const root = new Group();
    root.add(
      kit.rod(kit.mat(DARK_WOOD), new Vector3(0, 0, 0), new Vector3(0, 1.5, 0), 0.05),
      kit.blob(kit.mat('#ffd84a'), 0.09, 0.09, 0.09, 0, 1.54, 0),
      kit.blob(kit.mat(SNOW.crust), 0.24, 0.12, 0.2, 0, CRUST, 0),
    );
    const cloth = new Shape();
    cloth.moveTo(0.04, 1.46);
    cloth.lineTo(0.82, 1.14);
    cloth.lineTo(0.04, 0.78);
    cloth.closePath();
    root.add(new Mesh(new ShapeGeometry(cloth), kit.mat(TEAM.me)));
    return root;
  });
/** The child's peg: "here, I think". */
export const makePeg = (kit: Kit): Mesh =>
  kit.bake('peg', () => {
    const root = new Group();
    root.add(
      kit.rod(kit.mat(DARK_WOOD), new Vector3(0, CRUST, 0), new Vector3(0, 0.86, 0), 0.045, 0.06),
      kit.blob(kit.mat('#ffd84a'), 0.15, 0.15, 0.15, 0, 0.94, 0),
    );
    return root;
  });
export const makePost = (kit: Kit): Mesh =>
  kit.bake('post', () => {
    const root = new Group();
    root.add(
      kit.rod(kit.mat(WOOD), new Vector3(0, 0, 0), new Vector3(0, 0.9, 0), 0.13, 0.12),
      kit.blob(kit.mat(SNOW.crust), 0.18, 0.1, 0.18, 0, 0.94, 0),
      kit.blob(kit.mat(SNOW.crust), 0.24, 0.08, 0.22, 0, 0.02, 0.03),
    );
    return root;
  });
/** One unit of rope along x, a little below the top of a post. */
export const makeRope = (kit: Kit): Mesh =>
  kit.bake('rope', () => {
    const root = new Group();
    for (const y of [0.42, 0.7])
      root.add(kit.rod(kit.mat(ROPE), new Vector3(0, y, 0), new Vector3(1, y, 0), 0.04));
    return root;
  });

/** One unit of the frozen stream along x, its middle at zero. */
export const makeIce = (kit: Kit): Mesh =>
  kit.bake('ice', () =>
    lying(
      solids(kit, [
        box(ICE.deep, 0, 0, 1, 0.52, { z: 0.015, deep: 0.02 }),
        box(ICE.light, 0, 0, 1, 0.38, { z: 0.03, deep: 0.015 }),
      ]),
    ),
  );

// ---- Dogs --------------------------------------------------------------------------------------------------

const NOSE = '#2b2430';

/** A dog on four legs that looks at us, its feet at zero; a husky is a square and a bit long. */
export class DogModel {
  readonly root = new Group();
  readonly head = new Group();
  readonly tail = new Group();
  readonly legs: readonly Group[];
  readonly size: number;

  constructor(kit: Kit, key: string, breed: Breed, scarf: string) {
    const { coat, dark, light, ears, pattern, fur, tail, legs, long, eyes, brows } = breed;
    this.size = breed.size;
    const mat = (color: string) => kit.mat(color);
    const add = (part: string, build: (into: Group) => void) =>
      kit.bake(`${key} ${part}`, () => {
        const into = new Group();
        build(into);
        return into;
      });
    const leg = 0.32 * legs;
    const y = leg + 0.2;
    const half = 0.4 * long;
    const wide = fur === 'smooth' ? 0.22 : 0.27;
    const earColor = pattern === 'plain' ? coat : dark;
    const chest = pattern === 'plain' ? coat : light;

    this.root.add(
      add('body', (into) => {
        into.add(kit.blob(mat(coat), wide, wide, half + 0.1, 0, y, 0));
        into.add(kit.blob(mat(chest), wide * 0.82, wide * 0.86, 0.2, 0, y - 0.03, half - 0.06));
        if (pattern === 'saddle')
          into.add(kit.blob(mat(dark), wide * 1.02, wide * 0.7, half * 0.9, 0, y + 0.08, -0.04));
        if (pattern === 'mask')
          into.add(kit.blob(mat(dark), wide * 0.7, wide * 0.5, half * 0.9, 0, y + 0.13, -0.06));
        if (pattern === 'spots')
          for (const [x, up, z, r] of [
            [0.12, 0.17, 0.1, 0.07],
            [-0.1, 0.19, -0.1, 0.08],
            [0.06, 0.19, -0.28, 0.06],
            [-0.16, 0.12, 0.2, 0.06],
            [0.18, 0.08, -0.14, 0.06],
          ] as const)
            into.add(kit.blob(mat(dark), r, r * 0.6, r, x, y + up, z));
        if (fur === 'curly')
          for (const z of [-0.3, -0.05, 0.2])
            for (const x of [-0.12, 0.12])
              into.add(kit.blob(mat(coat), 0.17, 0.16, 0.17, x, y + 0.1, z));
        // A scarf in the colour of the team.
        into.add(kit.blob(mat(scarf), 0.21, 0.16, 0.12, 0, y + 0.1, half + 0.03));
        into.add(kit.blob(mat(scarf), 0.07, 0.15, 0.05, 0.12, y - 0.06, half + 0.12));
      }),
    );
    this.head.position.set(0, y + 0.16, half + 0.08);
    this.head.add(
      add('head', (into) => {
        into.add(kit.blob(mat(coat), 0.21, 0.2, 0.2, 0, 0.1, 0.05));
        if (fur === 'fluffy')
          for (const side of [-1, 1])
            into.add(kit.blob(mat(coat), 0.1, 0.13, 0.1, side * 0.17, 0.03, 0.06));
        if (fur === 'curly') into.add(kit.blob(mat(coat), 0.17, 0.15, 0.16, 0, 0.28, 0.02));
        if (pattern === 'mask') into.add(kit.blob(mat(light), 0.17, 0.13, 0.15, 0, 0.06, 0.12));
        if (pattern === 'spots') into.add(kit.blob(mat(dark), 0.07, 0.05, 0.06, 0.1, 0.25, 0.1));
        into.add(kit.blob(mat(light), 0.11, 0.09, 0.15, 0, 0.03, 0.24));
        into.add(kit.blob(mat(NOSE), 0.05, 0.04, 0.04, 0, 0.09, 0.38));
        for (const side of [-1, 1]) {
          into.add(kit.blob(mat('#ffffff'), 0.055, 0.062, 0.04, side * 0.095, 0.15, 0.2));
          into.add(kit.blob(mat(eyes ?? INK), 0.035, 0.042, 0.03, side * 0.092, 0.152, 0.23));
          if (brows) into.add(kit.blob(mat(brows), 0.045, 0.03, 0.03, side * 0.095, 0.23, 0.19));
          const ear = mat(earColor);
          if (ears === 'up' || ears === 'half') {
            const top = kit.rod(
              ear,
              new Vector3(side * 0.12, 0.22, 0),
              new Vector3(side * 0.16, ears === 'up' ? 0.46 : 0.38, -0.01),
              0.09,
              0.015,
            );
            into.add(top);
            if (ears === 'half') into.add(kit.blob(ear, 0.05, 0.04, 0.09, side * 0.17, 0.37, 0.06));
          } else {
            const deep = ears === 'long' ? 0.19 : 0.13;
            into.add(kit.blob(ear, 0.05, deep, 0.09, side * 0.21, 0.2 - deep, 0.01));
            if (fur === 'curly') into.add(kit.blob(ear, 0.08, 0.1, 0.1, side * 0.22, -0.02, 0.01));
          }
        }
      }),
    );
    this.tail.position.set(0, y + 0.1, -half - 0.02);
    this.tail.add(
      add('tail', (into) => {
        const fluff = mat(coat);
        if (tail === 'curl') {
          into.add(kit.blob(fluff, 0.09, 0.17, 0.1, 0, 0.14, -0.05));
          into.add(kit.blob(mat(chest), 0.08, 0.09, 0.12, 0, 0.28, 0.05));
        } else if (tail === 'bush') {
          into.add(kit.rod(fluff, new Vector3(0, 0, 0), new Vector3(0, 0.2, -0.3), 0.07, 0.11));
          into.add(kit.blob(mat(light), 0.1, 0.1, 0.1, 0, 0.23, -0.34));
        } else
          into.add(kit.rod(fluff, new Vector3(0, 0, 0), new Vector3(0, 0.3, -0.2), 0.045, 0.025));
      }),
    );
    this.legs = (
      [
        [-1, 1],
        [1, 1],
        [-1, -1],
        [1, -1],
      ] as const
    ).map(([side, front]) => {
      const group = new Group();
      group.position.set(side * 0.13, leg + 0.06, front * (half - 0.08));
      group.add(
        add('leg', (into) => {
          into.add(
            kit.rod(mat(coat), new Vector3(0, 0, 0), new Vector3(0, -leg, 0), 0.07, 0.055),
            kit.blob(mat(chest), 0.075, 0.05, 0.095, 0, -leg - 0.02, 0.03),
          );
        }),
      );
      return group;
    });
    this.root.add(this.head, this.tail, ...this.legs);
  }
}

/** The team's sledge, looking to the right, its runners at zero; two units long. */
export const makeSledge = (kit: Kit): Mesh =>
  kit.bake('team sledge', () => {
    const root = new Group();
    const wood = kit.mat(WOOD);
    for (const z of [-0.34, 0.34]) {
      root.add(
        kit.rod(kit.mat(DARK_WOOD), new Vector3(-1, 0.06, z), new Vector3(0.9, 0.06, z), 0.05),
      );
      root.add(
        kit.rod(kit.mat(DARK_WOOD), new Vector3(0.9, 0.06, z), new Vector3(1.2, 0.4, z), 0.05),
      );
      for (const x of [-0.7, 0, 0.6])
        root.add(kit.rod(wood, new Vector3(x, 0.06, z), new Vector3(x, 0.36, z), 0.04));
    }
    const deck = solids(kit, [
      ...[-0.27, 0, 0.27].map((y) => box(WOOD, -0.05, y, 1.9, 0.22, { r: 0.06, deep: 0.09 })),
    ]);
    deck.rotation.x = -Math.PI / 2;
    deck.position.y = 0.34;
    root.add(deck);
    // Parcels from the village.
    const parcel = (color: string, x: number, z: number, size: number) =>
      root.add(
        kit.blob(kit.mat(color), size, size * 0.8, size, x, 0.42 + size * 0.7, z),
        kit.blob(
          kit.mat('#ffd84a'),
          size * 1.03,
          size * 0.82,
          size * 0.16,
          x,
          0.42 + size * 0.7,
          z,
        ),
      );
    parcel(TEAM.me, -0.55, -0.05, 0.3);
    parcel('#3f9676', 0.05, 0.08, 0.26);
    parcel('#2f8fd0', 0.52, -0.06, 0.22);
    return root;
  });

/** A fir tree with snow on it, about two units high. */
export const makePine = (kit: Kit): Mesh =>
  kit.bake('pine', () => {
    const root = new Group();
    root.add(kit.can(kit.mat(PINE.trunk), 0.12, 0.5, 0, 0.2, 0));
    for (const [n, [y, r]] of [
      [0.72, 0.62],
      [1.2, 0.5],
      [1.64, 0.36],
    ].entries()) {
      const cone = new Mesh(kit.cone, kit.mat(n % 2 ? PINE.light : PINE.dark));
      cone.scale.set(r!, 0.8, r!);
      cone.position.set(0, y!, 0);
      const snow = new Mesh(kit.cone, kit.mat(SNOW.crust));
      snow.scale.set(r! * 0.66, 0.46, r! * 0.66);
      snow.position.set(0, y! + 0.2, 0);
      root.add(cone, snow);
    }
    return root;
  });

// ---- What stands behind the field -----------------------------------------------------------------------

/** Everything behind the field, upright and as wide as twelve times its height. */
export function makeBehind(kit: Kit): Mesh {
  return kit.bake('behind', () => {
    const all = new Group();
    const hill = (up: number, wave: number, shift: number, color: string, z: number) => {
      const points = new Shape();
      points.moveTo(-14, -0.2);
      for (let x = -14; x <= 14.01; x += 0.25)
        points.lineTo(x, up + Math.sin(x * 1.1 + shift) * wave);
      points.lineTo(14, -0.2);
      points.closePath();
      const mesh = new Mesh(new ShapeGeometry(points), kit.mat(color));
      mesh.position.z = z;
      return mesh;
    };
    for (const [side, dx] of [
      [-1, -10],
      [1, 10],
      [0, 0],
    ] as const) {
      const range = solids(kit, mountainBits());
      range.position.set(dx, 0, -2 - Math.abs(side) * 0.1);
      const village = solids(kit, side ? VILLAGE.slice(0, 48) : VILLAGE);
      village.position.set(dx, 0.05, -1);
      all.add(range, village);
    }
    all.add(hill(0.36, 0.06, 0, HILLS.far, -1.6), hill(0.18, 0.05, 2, HILLS.near, -1.3));
    return all;
  });
}
/** The morning sky, from the ground up; one unit wide and high. */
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
