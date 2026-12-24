import { Group, type Mesh, Shape } from 'three';
import type { Xyz } from '../../shared/archipelago/parts';
import type { Kit } from '../../shared/three/toy-kit';
import { HOUSE_LOOKS, type HouseLook } from './post-art';
import { arch, SoftParts } from '../../shared/archipelago/soft-parts';
import { buildVillager } from './post-villagers';
import type { Villager } from './post-village';

/**
 * The eight houses in 3D. Each stands at the back of its field, about 1.5 wide with the door to
 * the front, and keeps the outline, the colours and the sign of its drawing in `post-art.ts`.
 */

const GLASS = '#ffe9a0';
const FRAME = '#fffaf0';
const DARK = '#4a332c';
const GOLD = '#ffc93f';
const WOOD = '#a5713f';

/** Where the door is, how big, and how high the roof goes. */
interface Door {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly h: number;
  readonly round: boolean;
}
interface Plan {
  readonly top: number;
  readonly door: Door;
  readonly build: (p: SoftParts, look: HouseLook) => void;
}

/** A round window with a cross in it. */
function pane(p: SoftParts, x: number, y: number, z: number, r: number) {
  p.can(FRAME, [x, y, z], r * 1.28, 0.07, [Math.PI / 2, 0, 0]);
  p.can(GLASS, [x, y, z + 0.02], r, 0.07, [Math.PI / 2, 0, 0]);
  p.block(FRAME, [x, y, z + 0.055], [r * 2, 0.026, 0.02], undefined, 0.005);
  p.block(FRAME, [x, y, z + 0.055], [0.026, r * 2, 0.02], undefined, 0.005);
}
/** The hole behind the door leaf, with its frame and a step. */
function doorway(p: SoftParts, { x, z, w, h, round }: Door, frame: string) {
  const shape = (grow: number) =>
    round ? arch(w + grow, h + grow / 2) : square(w + grow, h + grow / 2);
  p.slab(frame, shape(0.13), 0.09, [x, 0, z - 0.02], undefined, 0.015);
  p.slab('#3a2620', shape(0), 0.05, [x, 0.01, z + 0.028], undefined, 0.004);
  p.block('#d9cbb2', [x, 0.03, z + 0.13], [w + 0.22, 0.07, 0.24], undefined, 0.03);
}
function square(width: number, height: number): Shape {
  const shape = new Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();
  return shape;
}
/** A pot of flowers, or a bush beside the wall. */
function bush(p: SoftParts, x: number, z: number, r: number, blossom: string) {
  p.ball('#5aa648', [x, r * 0.7, z], [r, r * 0.85, r]);
  p.ball('#6dba56', [x + r * 0.3, r * 1.0, z + r * 0.2], r * 0.62);
  for (const [dx, dy, dz] of [
    [-0.5, 1.05, 0.6],
    [0.25, 1.4, 0.55],
    [0.75, 0.75, 0.6],
  ] as const)
    p.ball(blossom, [x + dx * r, dy * r, z + dz * r], r * 0.2);
}
/** Two roof boards leaning on each other along z, laid with rows of shingles. */
function gable(
  p: SoftParts,
  look: HouseLook,
  at: { y: number; z: number; half: number; rise: number; depth: number; thick?: number },
) {
  const { y, z, half, rise, depth, thick = 0.1 } = at;
  const long = Math.hypot(half, rise) + 0.1;
  const tilt = Math.atan2(rise, half);
  for (const side of [-1, 1]) {
    const middle: Xyz = [(side * half) / 2, y + rise / 2, z];
    p.block(look.roof, middle, [long, thick, depth], [0, 0, -side * tilt], 0.04);
    for (let row = 0; row < 4; row++) {
      const share = (row + 0.55) / 4;
      p.block(
        look.shade,
        [
          side * half * share + side * Math.sin(tilt) * (thick / 2),
          y + rise * (1 - share) + Math.cos(tilt) * (thick / 2),
          z,
        ],
        [0.04, 0.03, depth - 0.03],
        [0, 0, -side * tilt],
        0.012,
      );
    }
  }
  p.rod(look.shade, [0, y + rise + 0.05, z - depth / 2], [0, y + rise + 0.05, z + depth / 2], 0.05);
}

// ---- The signs ----------------------------------------------------------------------------------

const SIGNS: Readonly<Record<Villager, (p: SoftParts, x: number, y: number, z: number) => void>> = {
  bear: (p, x, y, z) => {
    p.ball('#ffae2b', [x, y - 0.03, z], [0.15, 0.13, 0.1]);
    p.can('#fff3d2', [x, y + 0.1, z], 0.12, 0.05);
    p.ball('#ffca55', [x + 0.05, y + 0.04, z + 0.07], [0.04, 0.07, 0.04]);
  },
  rabbit: (p, x, y, z) => {
    p.cone('#ff8b2c', [x, y - 0.05, z], 0.09, 0.28, [Math.PI, 0, 0]);
    for (const lean of [-0.5, 0, 0.5])
      p.ball('#3f9a35', [x + lean * 0.14, y + 0.15, z], [0.025, 0.09, 0.025], [0, 0, -lean]);
  },
  fox: (p, x, y, z) => {
    p.ring(GOLD, [x - 0.11, y, z], 0.075, 0.028);
    p.rod(GOLD, [x - 0.04, y, z], [x + 0.2, y, z], 0.028);
    p.rod(GOLD, [x + 0.19, y, z], [x + 0.19, y - 0.1, z], 0.028);
    p.rod(GOLD, [x + 0.11, y, z], [x + 0.11, y - 0.08, z], 0.028);
  },
  mouse: (p, x, y, z) => {
    p.slab(
      '#ffd84a',
      [
        [-0.17, -0.1],
        [0.17, -0.1],
        [0.17, 0.12],
        [-0.17, -0.02],
      ],
      0.1,
      [x, y, z],
    );
    p.ball('#cf9414', [x - 0.02, y - 0.04, z + 0.04], 0.03);
    p.ball('#cf9414', [x + 0.09, y + 0.02, z + 0.04], 0.035);
  },
  owl: (p, x, y, z) => {
    p.crescent('#ffe36e', [x, y, z], 0.15);
  },
  frog: (p, x, y, z) => {
    p.can('#62bd52', [x, y, z], 0.15, 0.04, [Math.PI / 2, 0, 0]);
    p.ball('#ff9dc2', [x - 0.03, y + 0.03, z + 0.04], 0.06);
    p.ball('#ffe27a', [x - 0.03, y + 0.03, z + 0.09], 0.025);
  },
  hedgehog: (p, x, y, z) => {
    p.ball('#e33f3f', [x, y, z], [0.13, 0.12, 0.09]);
    p.rod(DARK, [x, y + 0.1, z], [x + 0.03, y + 0.19, z], 0.016);
    p.ball('#62bd52', [x + 0.09, y + 0.15, z], [0.06, 0.03, 0.03], [0, 0, 0.4]);
  },
  squirrel: (p, x, y, z) => {
    p.ball('#c98240', [x, y - 0.05, z], [0.1, 0.14, 0.08]);
    p.dome('#7a4a24', [x, y - 0.02, z], [0.13, 0.12, 0.11]);
    p.rod('#7a4a24', [x, y + 0.08, z], [x, y + 0.16, z], 0.02);
  },
};

// ---- The houses ---------------------------------------------------------------------------------

const PLANS: Readonly<Record<Villager, Plan>> = {
  bear: {
    top: 1.45,
    door: { x: 0, z: 0.16, w: 0.36, h: 0.5, round: true },
    build: (p, c) => {
      p.block(c.wall, [0, 0.33, -0.32], [1.32, 0.66, 0.94]);
      p.slab(
        c.wall,
        [
          [-0.64, 0],
          [0.64, 0],
          [0, 0.56],
        ],
        0.9,
        [0, 0.62, -0.32],
      );
      for (const y of [0.09, 0.62]) p.rod(WOOD, [-0.7, y, 0.15], [0.7, y, 0.15], 0.045);
      for (const x of [-0.65, 0.65]) p.rod(WOOD, [x, 0, 0.15], [x, 0.66, 0.15], 0.05);
      p.block('#b9836a', [0.42, 1.12, -0.5], [0.22, 0.62, 0.22]);
      p.block('#8f5f4c', [0.42, 1.43, -0.5], [0.28, 0.08, 0.28]);
      gable(p, c, { y: 0.62, z: -0.3, half: 0.84, rise: 0.68, depth: 1.2, thick: 0.12 });
      pane(p, -0.42, 0.36, 0.15, 0.1);
      pane(p, 0.42, 0.36, 0.15, 0.1);
      SIGNS.bear(p, 0, 0.88, 0.2);
      bush(p, -0.78, 0.2, 0.17, '#ffd84a');
    },
  },
  rabbit: {
    top: 1.5,
    door: { x: 0, z: 0.32, w: 0.34, h: 0.42, round: true },
    build: (p, c) => {
      p.can(c.wall, [0, 0.2, -0.3], 0.64, 0.4);
      p.dome(c.roof, [0, 0.3, -0.3], [0.82, 0.72, 0.74]);
      for (let drop = 0; drop < 16; drop++) {
        const turn = (drop / 16) * Math.PI * 2;
        const front = Math.cos(turn) > 0.9;
        p.ball(
          drop % 2 ? c.roof : c.shade,
          [Math.sin(turn) * 0.78, front ? 0.46 : 0.32, -0.3 + Math.cos(turn) * 0.7],
          [0.17, 0.12, 0.15],
        );
      }
      for (const side of [-1, 1]) {
        p.ball('#fdf9f2', [side * 0.24, 1.2, -0.34], [0.13, 0.42, 0.09], [0, 0, -side * 0.2]);
        p.ball('#ffb3c6', [side * 0.24, 1.2, -0.28], [0.07, 0.31, 0.06], [0, 0, -side * 0.2]);
        for (const at of [0.5, 0.78])
          p.ball('#ffffff', [side * at, 0.86 - at * 0.42, 0.18 - at * 0.32], 0.05);
        pane(p, side * 0.42, 0.21, 0.17, 0.08);
      }
      SIGNS.rabbit(p, 0, 0.68, 0.4);
      bush(p, 0.78, 0.22, 0.15, '#ff9dc2');
    },
  },
  fox: {
    top: 1.65,
    door: { x: 0, z: 0.2, w: 0.32, h: 0.48, round: false },
    build: (p, c) => {
      p.slab(
        c.wall,
        [
          [-0.62, 0],
          [0.62, 0],
          [0, 1.42],
        ],
        0.86,
        [0, 0, -0.26],
      );
      const tilt = Math.atan2(1.56, 0.74);
      for (const side of [-1, 1]) {
        p.block(c.roof, [side * 0.38, 0.8, -0.28], [1.76, 0.1, 1.14], [0, 0, -side * tilt], 0.04);
        for (let row = 0; row < 5; row++) {
          const share = (row + 0.6) / 5;
          p.block(
            c.shade,
            [side * (0.76 * share + 0.06), 1.58 * (1 - share) + 0.03, -0.28],
            [0.035, 0.03, 1.1],
            [0, 0, -side * tilt],
            0.01,
          );
        }
      }
      p.rod(c.shade, [0, 1.62, -0.85], [0, 1.62, 0.29], 0.055);
      p.ball(GOLD, [0, 1.64, 0.3], 0.07);
      pane(p, 0, 0.92, 0.17, 0.12);
      SIGNS.fox(p, -0.02, 0.66, 0.24);
      p.can('#b5673a', [0.52, 0.1, 0.36], 0.1, 0.2);
      p.ball('#5aa648', [0.52, 0.28, 0.36], 0.13).ball('#ffffff', [0.55, 0.38, 0.44], 0.04);
    },
  },
  mouse: {
    top: 1.35,
    door: { x: -0.24, z: 0.16, w: 0.32, h: 0.46, round: true },
    build: (p, c) => {
      p.block(c.wall, [0, 0.33, -0.3], [1.14, 0.66, 0.9]);
      p.slab(
        c.roof,
        [
          [-0.82, 0],
          [0.82, 0],
          [0.82, 0.66],
          [-0.82, 0.14],
        ],
        1.16,
        [0, 0.6, -0.3],
        undefined,
        0.045,
      );
      // The holes of the cheese, in front and on the slope.
      for (const [x, y, r] of [
        [-0.4, 0.72, 0.06],
        [0.1, 0.8, 0.09],
        [0.52, 0.76, 0.07],
        [0.6, 1.05, 0.055],
      ] as const)
        p.can(c.shade, [x, y, 0.275], r, 0.04, [Math.PI / 2, 0, 0]);
      const slope = Math.atan2(0.52, 1.64);
      for (const [x, z, r] of [
        [-0.5, -0.1, 0.1],
        [-0.05, -0.5, 0.12],
        [0.35, -0.12, 0.13],
        [0.62, -0.62, 0.09],
        [-0.5, -0.62, 0.07],
      ] as const)
        p.can(c.shade, [x, 0.74 + (x + 0.82) * 0.317 + 0.05, z], r, 0.03, [0, 0, slope]);
      pane(p, 0.3, 0.32, 0.15, 0.11);
      SIGNS.mouse(p, 0.62, 0.42, 0.24);
      p.rod(WOOD, [0.62, 0, 0.2], [0.62, 0.34, 0.2], 0.03);
      bush(p, -0.76, 0.14, 0.15, '#ffffff');
    },
  },
  owl: {
    top: 1.85,
    door: { x: 0, z: 0.22, w: 0.3, h: 0.4, round: true },
    build: (p, c) => {
      p.rod(c.wall, [0, 0, -0.28], [0, 0.98, -0.28], 0.52, 0.45);
      p.rod('#cdbbe6', [0, 0, -0.28], [0, 0.1, -0.28], 0.57, 0.55);
      p.can(c.shade, [0, 0.93, -0.28], 0.62, 0.09);
      p.cone(c.roof, [0, 1.4, -0.28], 0.68, 0.92);
      for (let row = 0; row < 3; row++)
        p.can(c.shade, [0, 1.12 + row * 0.23, -0.28], 0.57 - row * 0.17, 0.035);
      p.ball(GOLD, [0, 1.87, -0.28], 0.07);
      // Two round windows look out like eyes, under feathered brows.
      for (const side of [-1, 1]) {
        p.can(FRAME, [side * 0.17, 0.66, 0.16], 0.15, 0.08, [Math.PI / 2, 0, side * 0.12]);
        p.can(GLASS, [side * 0.17, 0.66, 0.185], 0.115, 0.08, [Math.PI / 2, 0, side * 0.12]);
        p.ball(DARK, [side * 0.15, 0.66, 0.23], [0.045, 0.055, 0.02]);
        p.block(c.roof, [side * 0.19, 0.84, 0.2], [0.24, 0.05, 0.08], [0, 0, side * 0.35], 0.02);
      }
      p.rod(DARK, [0.45, 0.74, -0.1], [0.78, 0.74, 0.05], 0.022);
      SIGNS.owl(p, 0.74, 0.56, 0.06);
      bush(p, -0.66, 0.12, 0.17, '#b58cf0');
    },
  },
  frog: {
    top: 1.4,
    door: { x: -0.28, z: 0.16, w: 0.32, h: 0.46, round: true },
    build: (p, c) => {
      p.block(c.wall, [0, 0.31, -0.3], [1.22, 0.62, 0.88]);
      // The hull of a boat, keel up, with its planks.
      p.dome(c.roof, [0, 0.58, -0.3], [0.94, 0.52, 0.66]);
      p.dome(c.shade, [0, 0.52, -0.3], [0.97, 0.16, 0.69]);
      p.ring('#fff6dc', [0, 0.57, -0.3], 0.67, 0.035, [Math.PI / 2, 0, 0]);
      p.group.children.at(-1)!.scale.set(1.42, 1, 1);
      for (const side of [-1, 1])
        p.ball(c.shade, [0, 0.84, -0.3 + side * 0.36], [0.74, 0.03, 0.05]);
      p.ball('#fff6dc', [0, 1.09, -0.3], [0.62, 0.045, 0.045]);
      p.rod(WOOD, [0.2, 1.05, -0.3], [0.2, 1.62, -0.3], 0.035);
      p.slab(
        '#fffaf0',
        [
          [0, 0],
          [0, 0.3],
          [0.36, 0.15],
        ],
        0.03,
        [0.22, 1.28, -0.3],
        undefined,
        0.008,
      );
      p.can(FRAME, [0.26, 0.32, 0.14], 0.17, 0.08, [Math.PI / 2, 0, 0]);
      p.can('#a9e2f5', [0.26, 0.32, 0.165], 0.115, 0.08, [Math.PI / 2, 0, 0]);
      SIGNS.frog(p, 0.7, 0.44, 0.24);
      p.rod(WOOD, [0.7, 0, 0.2], [0.7, 0.36, 0.2], 0.03);
      p.ring('#ea5a4a', [-0.76, 0.16, 0.12], 0.13, 0.05, [0.3, 0.4, 0]);
    },
  },
  hedgehog: {
    top: 1.45,
    door: { x: 0, z: 0.14, w: 0.32, h: 0.46, round: true },
    build: (p, c) => {
      p.rod(c.wall, [0, 0, -0.3], [0, 0.7, -0.3], 0.5, 0.4);
      p.can('#ffe3c2', [0, 0.58, -0.3], 0.74, 0.05);
      p.dome(c.roof, [0, 0.58, -0.3], [0.92, 0.78, 0.84]);
      p.ring(c.shade, [0, 0.6, -0.3], 0.86, 0.045, [Math.PI / 2, 0, 0]);
      // White dots on the cap: turned out from its middle.
      for (const [turn, up, r] of [
        [0, 0.62, 0.17],
        [0.95, 0.42, 0.13],
        [-0.95, 0.4, 0.14],
        [0.45, 1.15, 0.13],
        [-0.6, 1.08, 0.12],
        [1.9, 0.75, 0.14],
        [-1.9, 0.75, 0.14],
        [0.2, 0.24, 0.08],
        [-0.45, 0.22, 0.07],
        [3.1, 0.8, 0.14],
      ] as const) {
        const flat = Math.cos(up);
        p.ball(
          '#ffffff',
          [
            Math.sin(turn) * flat * 0.9,
            0.58 + Math.sin(up) * 0.765,
            -0.3 + Math.cos(turn) * flat * 0.82,
          ],
          [r, r, 0.04],
          [-up, turn, 0],
        );
      }
      pane(p, 0.33, 0.36, 0.1, 0.075);
      p.rod(WOOD, [0.68, 0, 0.24], [0.68, 0.34, 0.24], 0.03);
      SIGNS.hedgehog(p, 0.68, 0.44, 0.26);
      bush(p, -0.62, 0.2, 0.15, '#ffd84a');
    },
  },
  squirrel: {
    top: 1.65,
    door: { x: 0, z: 0.2, w: 0.32, h: 0.46, round: false },
    build: (p, c) => {
      p.block(c.wall, [0, 0.44, -0.34], [1.16, 0.88, 0.84]);
      gable(p, c, { y: 0.86, z: -0.4, half: 0.62, rise: 0.46, depth: 0.86 });
      // The front with its steps, higher than the roof behind it.
      const steps: [number, number][] = [
        [-0.64, 0],
        [0.64, 0],
        [0.64, 0.82],
        [0.48, 0.82],
        [0.48, 1.04],
        [0.32, 1.04],
        [0.32, 1.26],
        [0.16, 1.26],
        [0.16, 1.48],
        [-0.16, 1.48],
        [-0.16, 1.26],
        [-0.32, 1.26],
        [-0.32, 1.04],
        [-0.48, 1.04],
        [-0.48, 0.82],
        [-0.64, 0.82],
      ];
      p.slab(c.wall, steps, 0.16, [0, 0, 0.12]);
      for (const [x, y, w] of [
        [0, 1.5, 0.42],
        [0.25, 1.28, 0.24],
        [-0.25, 1.28, 0.24],
        [0.41, 1.06, 0.24],
        [-0.41, 1.06, 0.24],
        [0.57, 0.84, 0.24],
        [-0.57, 0.84, 0.24],
      ] as const)
        p.block(c.roof, [x, y, 0.12], [w, 0.09, 0.27], undefined, 0.03);
      pane(p, -0.3, 0.66, 0.2, 0.09);
      pane(p, 0.3, 0.66, 0.2, 0.09);
      SIGNS.squirrel(p, 0, 1.04, 0.25);
      p.block(WOOD, [-0.44, 0.24, 0.27], [0.28, 0.1, 0.14], undefined, 0.03);
      for (const dx of [-0.09, 0, 0.09])
        p.ball(
          ['#ff6f91', '#ffd84a', '#ff6f91'][Math.round(dx * 11 + 1)]!,
          [-0.44 + dx, 0.33, 0.28],
          0.05,
        );
    },
  },
};

/** A house as it stands in the village: the door swings, and somebody comes out. */
export interface HouseModel {
  readonly root: Group;
  readonly top: number;
  readonly door: Group;
  readonly villager: Group;
  /** Where the villager stands behind the door, and where in front of it. */
  readonly inside: Xyz;
  readonly outside: Xyz;
}

export function buildHouse(kit: Kit, who: Villager): HouseModel {
  const plan = PLANS[who];
  const look = HOUSE_LOOKS[who];
  const root = new Group();
  root.add(
    shaded(
      kit.bake(`house-${who}`, () => {
        const p = new SoftParts(kit);
        plan.build(p, look);
        doorway(p, plan.door, FRAME);
        return p.group;
      }),
    ),
  );
  const { x, z, w, h, round } = plan.door;
  // The leaf hangs on its left edge.
  const door = new Group();
  door.position.set(x - w / 2, 0.02, z + 0.06);
  door.add(
    shaded(
      kit.bake(`door-${who}`, () => {
        const p = new SoftParts(kit);
        p.slab(look.door, round ? arch(w, h) : square(w, h), 0.05, [w / 2, 0, 0], undefined, 0.01);
        p.ball(GOLD, [w * 0.82, h * 0.45, 0.04], 0.03);
        p.slab(
          FRAME,
          round ? arch(w * 0.42, h * 0.3) : square(w * 0.42, h * 0.3),
          0.02,
          [w / 2, h * 0.55, 0.026],
          undefined,
          0.004,
        );
        return p.group;
      }),
    ),
  );
  const villager = buildVillager(kit, who);
  villager.visible = false;
  root.add(door, villager);
  return {
    root,
    top: plan.top,
    door,
    villager,
    inside: [x, 0, z - 0.05],
    outside: [x + 0.42, 0, z + 0.44],
  };
}

export function shaded(mesh: Mesh): Mesh {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
