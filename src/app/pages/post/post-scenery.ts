import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  type Mesh,
} from 'three';
import { eye } from '../../shared/archipelago/figures';
import { FollowChain } from '../../shared/three/motion';
import type { Kit } from '../../shared/three/toy-kit';
import { shaded } from './post-houses';
import { arch, SoftParts, roundedSquare } from '../../shared/archipelago/soft-parts';
import { SIZE } from './post-village';

/** The side of a field, in world units. */
export const TILE = 2;
export const fieldX = (x: number) => (x - (SIZE - 1) / 2) * TILE;
export const fieldZ = (y: number) => (y - (SIZE - 1) / 2) * TILE;
/** Half the village, edge to edge. */
export const HALF = (SIZE * TILE) / 2;

const LAWN = ['#9bd276', '#87c463'] as const;
const LANE = '#f0dca8';
const EARTH = '#b98552';

/** The island the village stands on: gardens side by side with sandy lanes between them. */
export function buildGround(kit: Kit): Mesh {
  const mesh = kit.bake('ground', () => {
    const p = new SoftParts(kit);
    const flat = [-Math.PI / 2, 0, 0] as const;
    p.slab(LANE, roundedSquare(HALF * 2 + 0.7, 0.9), 0.3, [0, -0.2, 0], flat, 0.05);
    p.slab('#6fb54d', roundedSquare(HALF * 2 + 1.1, 1.1), 0.34, [0, -0.36, 0], flat, 0.1);
    p.slab(EARTH, roundedSquare(HALF * 2 + 0.7, 1.1), 0.9, [0, -0.9, 0], flat, 0.2);
    p.slab('#96653d', roundedSquare(HALF * 2 - 0.5, 1.4), 0.9, [0, -1.6, 0], flat, 0.35);
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++)
        p.slab(
          LAWN[(x + y) % 2]!,
          roundedSquare(TILE - 0.26, 0.3),
          0.09,
          [fieldX(x), -0.045, fieldZ(y)],
          flat,
          0.03,
        );
    return p.group;
  });
  mesh.receiveShadow = true;
  return mesh;
}

/** Four little gardens. Everything keeps to the corners, so the dragon's way stays clear. */
const GARDENS: readonly ((p: SoftParts) => void)[] = [
  (p) => {
    flowers(p, -0.62, 0.6, ['#ff7f9f', '#ffffff', '#ff7f9f']);
    tuft(p, 0.6, -0.55);
    tuft(p, 0.45, 0.62);
  },
  (p) => {
    p.ball('#58a847', [0.62, 0.17, -0.6], [0.22, 0.2, 0.21]);
    p.ball('#6cba56', [0.5, 0.14, -0.5], [0.15, 0.14, 0.15]);
    for (const [x, y] of [
      [0.56, 0.3],
      [0.72, 0.22],
      [0.48, 0.24],
    ] as const)
      p.ball('#f0483e', [x, y, -0.44], 0.035);
    flowers(p, -0.6, -0.62, ['#ffd84a', '#ffd84a']);
  },
  (p) => {
    // A toadstool, two stones and some grass.
    p.rod('#fff3e0', [-0.6, 0, -0.55], [-0.6, 0.18, -0.55], 0.05, 0.04);
    p.dome('#e8503a', [-0.6, 0.15, -0.55], [0.15, 0.12, 0.15]);
    for (const [x, z] of [
      [-0.65, -0.46],
      [-0.55, -0.5],
      [-0.6, -0.6],
    ] as const)
      p.ball('#ffffff', [x, 0.24, z], 0.022);
    p.ball('#c9c3b8', [0.6, 0.05, 0.62], [0.14, 0.09, 0.11]);
    p.ball('#b5aea2', [0.44, 0.04, 0.66], [0.09, 0.06, 0.08]);
    tuft(p, 0.62, -0.5);
  },
  (p) => {
    flowers(p, 0.58, 0.6, ['#b58cf0', '#ffffff', '#8fd0f5']);
    flowers(p, -0.6, -0.56, ['#ffffff', '#ffd84a']);
    tuft(p, -0.55, 0.6);
  },
];
function flowers(p: SoftParts, x: number, z: number, colors: readonly string[]) {
  colors.forEach((color, index) => {
    const [fx, fz] = [x + (index - 1) * 0.15, z + (index % 2 ? -0.1 : 0.05)];
    const high = 0.17 + (index % 2) * 0.06;
    p.rod('#4f9a3e', [fx, 0, fz], [fx, high, fz], 0.014);
    for (let petal = 0; petal < 5; petal++) {
      const turn = (petal / 5) * Math.PI * 2;
      p.ball(
        color,
        [fx + Math.cos(turn) * 0.045, high, fz + Math.sin(turn) * 0.045],
        [0.034, 0.02, 0.034],
      );
    }
    p.ball(color === '#ffd84a' ? '#e8842a' : '#ffc93f', [fx, high + 0.015, fz], 0.026);
  });
}
function tuft(p: SoftParts, x: number, z: number) {
  for (const lean of [-1, 0, 1])
    p.cone('#63ab4a', [x + lean * 0.05, 0.08, z], 0.032, lean ? 0.17 : 0.22, [0, 0, -lean * 0.35]);
}
export function buildGarden(kit: Kit, kind: number): Mesh {
  const nr = kind % GARDENS.length;
  return shaded(
    kit.bake(`garden-${nr}`, () => {
      const p = new SoftParts(kit);
      GARDENS[nr]!(p);
      return p.group;
    }),
  );
}

/** The post office: red, with its horn, a letterbox and a landing pad with an envelope on it. */
export function buildOffice(kit: Kit): Mesh {
  return shaded(
    kit.bake('office', () => {
      const p = new SoftParts(kit);
      const red = '#d3283a';
      const dark = '#951a28';
      p.block('#fff4dc', [0, 0.36, -0.42], [1.5, 0.72, 0.8]);
      p.block(red, [0, 0.06, -0.42], [1.54, 0.12, 0.84]);
      // A hipped roof in rows.
      p.slab(
        red,
        [
          [-0.9, 0],
          [0.9, 0],
          [0.62, 0.5],
          [-0.62, 0.5],
        ],
        1.02,
        [0, 0.7, -0.42],
        undefined,
        0.05,
      );
      for (const y of [0.16, 0.32])
        p.block(dark, [0, 0.7 + y, 0.098], [1.76 - y * 1.1, 0.03, 0.05], undefined, 0.012);
      for (const x of [-0.45, -0.15, 0.15, 0.45])
        p.rod(dark, [x * 1.38, 0.74, 0.115], [x, 1.2, 0.115], 0.014);
      p.slab(red, arch(0.44, 0.52), 0.05, [-0.36, 0, 0.0]);
      p.slab('#7c1522', arch(0.34, 0.45), 0.05, [-0.36, 0, 0.02], undefined, 0.01);
      // The counter, with letters on its shelf.
      p.block('#7a4b2a', [0.32, 0.45, -0.01], [0.62, 0.34, 0.06]);
      p.block('#ffe9a0', [0.32, 0.45, 0.01], [0.54, 0.26, 0.05]);
      p.block('#c98a4b', [0.32, 0.28, 0.07], [0.7, 0.06, 0.18]);
      p.block('#fffdf6', [0.2, 0.35, 0.08], [0.18, 0.12, 0.03], [-0.3, 0.2, 0], 0.01);
      p.block('#bfe0ff', [0.42, 0.35, 0.08], [0.18, 0.12, 0.03], [-0.3, -0.2, 0], 0.01);
      // The post horn over the door.
      p.can('#ffcb3d', [0, 1.0, 0.14], 0.17, 0.05, [Math.PI / 2, 0, 0]);
      p.ring('#7a4b00', [0, 1.0, 0.18], 0.075, 0.022);
      p.cone('#7a4b00', [0.11, 0.95, 0.18], 0.045, 0.1, [0, 0, 1.2]);
      p.rod('#fff4dc', [-0.62, 1.18, -0.42], [-0.62, 1.75, -0.42], 0.028);
      // The letterbox beside the pad.
      p.rod('#7a4b2a', [-0.76, 0, 0.34], [-0.76, 0.24, 0.34], 0.045);
      p.block('#ffcb3d', [-0.76, 0.4, 0.34], [0.26, 0.34, 0.2]);
      p.block('#7a4b00', [-0.76, 0.47, 0.445], [0.15, 0.03, 0.02], undefined, 0.006);
      // The pad.
      p.can('#fdf3dc', [0, 0.02, 0.5], 0.44, 0.05);
      p.can(red, [0, 0.035, 0.5], 0.38, 0.05);
      p.can('#fdf3dc', [0, 0.045, 0.5], 0.32, 0.05);
      return p.group;
    }),
  );
}
/** The yellow flag on the post office. It waves by itself. */
export function buildFlag(kit: Kit): Mesh {
  return kit.bake('flag', () => {
    const p = new SoftParts(kit);
    p.slab(
      '#ffcb3d',
      [
        [0, 0.14],
        [0.46, 0.1],
        [0.36, 0],
        [0.46, -0.1],
        [0, -0.14],
      ],
      0.03,
      [0, 0, 0],
      undefined,
      0.008,
    );
    p.block('#c8202f', [0.17, 0, 0], [0.16, 0.1, 0.045], undefined, 0.01);
    return p.group;
  });
}

export function buildPond(kit: Kit): Mesh {
  const mesh = kit.bake('pond', () => {
    const p = new SoftParts(kit);
    p.ball('#f0dca8', [0, 0.0, 0], [0.9, 0.05, 0.84]);
    p.ball('#59b9e6', [0, 0.02, 0], [0.8, 0.045, 0.74]);
    p.ball('#7fd0f2', [-0.08, 0.035, 0.05], [0.6, 0.04, 0.52]);
    for (const [x, z, r] of [
      [0.5, 0.32, 0.15],
      [0.32, 0.5, 0.1],
      [-0.52, -0.3, 0.13],
    ] as const)
      p.can('#5cb858', [x, 0.075, z], r, 0.02);
    p.ball('#ff9dc2', [0.5, 0.12, 0.32], [0.06, 0.05, 0.06]);
    p.ball('#ffe27a', [0.5, 0.16, 0.32], 0.025);
    // Reeds at the back, where they hide nothing.
    for (const [x, z, h] of [
      [-0.62, -0.62, 0.5],
      [-0.5, -0.7, 0.62],
      [-0.74, -0.5, 0.42],
    ] as const) {
      p.rod('#5c9a46', [x, 0, z], [x + 0.02, h, z], 0.02);
      p.ball('#8a5a33', [x + 0.02, h, z], [0.04, 0.1, 0.04]);
    }
    for (const [x, z, r] of [
      [0.72, -0.44, 0.12],
      [0.82, -0.24, 0.08],
      [-0.8, 0.36, 0.1],
    ] as const)
      p.ball('#c9c3b8', [x, 0.05, z], [r, r * 0.7, r]);
    return p.group;
  });
  mesh.receiveShadow = true;
  return mesh;
}
export function buildDuck(kit: Kit): Mesh {
  return shaded(
    kit.bake('duck', () => {
      const p = new SoftParts(kit);
      p.ball('#ffd84a', [0, 0.07, 0], [0.12, 0.1, 0.17]);
      p.ball('#ffd84a', [0, 0.13, -0.16], [0.05, 0.05, 0.07]);
      p.ball('#ffd84a', [0, 0.23, 0.1], 0.095);
      p.ball('#ff8b2c', [0, 0.215, 0.2], [0.05, 0.022, 0.06]);
      for (const side of [-1, 1]) {
        p.ball('#26315c', [side * 0.05, 0.26, 0.17], 0.018);
        p.ball('#f0bf2a', [side * 0.11, 0.09, -0.02], [0.03, 0.06, 0.11]);
      }
      return p.group;
    }),
  );
}

/** A cat on the roof of its hut, big enough for everybody to fly around it. */
export class Cat {
  readonly root = new Group();
  readonly cat = new Group();
  private readonly head = new Group();
  private readonly paw = new Group();
  private readonly tail: Group[] = [];
  private readonly sway = new FollowChain(5, { frequency: 2, damping: 0.4 });

  constructor(kit: Kit) {
    const coat = '#4d4453';
    const { cat, head, paw } = this;
    this.root.add(
      shaded(
        kit.bake('cat-hut', () => {
          const p = new SoftParts(kit);
          p.block('#b98a5a', [0, 0.24, -0.2], [0.96, 0.48, 0.8]);
          for (const x of [-0.3, -0.1, 0.1, 0.3])
            p.block('#99703f', [x, 0.24, 0.2], [0.02, 0.44, 0.03], undefined, 0.006);
          p.block('#8c5f38', [0, 0.52, -0.2], [1.12, 0.09, 0.96]);
          p.slab('#6a4527', arch(0.3, 0.34), 0.04, [0, 0, 0.21], undefined, 0.01);
          p.ball('#fff3d6', [0, 0.41, 0.24], [0.05, 0.035, 0.02]);
          for (const x of [-0.055, 0, 0.055]) p.ball('#fff3d6', [x, 0.455, 0.24], 0.017);
          p.can('#6cb8f0', [0.6, 0.05, 0.36], 0.14, 0.09);
          p.can('#fffdf6', [0.6, 0.085, 0.36], 0.11, 0.04);
          return p.group;
        }),
      ),
      cat,
    );
    cat.position.set(0, 0.56, -0.18);
    cat.add(
      shaded(
        kit.bake('cat-body', () => {
          const p = new SoftParts(kit);
          p.ball(coat, [0, 0.24, -0.05], [0.25, 0.28, 0.25]);
          p.ball('#fff6ea', [0, 0.24, 0.1], [0.14, 0.19, 0.13]);
          for (const side of [-1, 1]) p.ball(coat, [side * 0.17, 0.08, 0.1], [0.11, 0.09, 0.16]);
          p.ball('#fff6ea', [0.09, 0.05, 0.24], [0.06, 0.05, 0.07]);
          p.ring('#d3283a', [0, 0.45, 0.02], 0.15, 0.03, [Math.PI / 2 - 0.15, 0, 0]);
          p.ball('#ffcb3d', [0, 0.42, 0.19], 0.045);
          return p.group;
        }),
      ),
      head,
      paw,
    );
    head.position.set(0, 0.6, 0.04);
    head.add(
      shaded(
        kit.bake('cat-head', () => {
          const p = new SoftParts(kit);
          p.ball(coat, [0, 0, 0], [0.27, 0.23, 0.22]);
          p.ball('#fff6ea', [0, -0.075, 0.17], [0.12, 0.085, 0.09]);
          p.ball('#ff9fb0', [0, -0.03, 0.265], [0.032, 0.024, 0.02]);
          for (const side of [-1, 1]) {
            p.cone(coat, [side * 0.17, 0.23, 0], 0.1, 0.22, [0, 0, -side * 0.3]);
            p.cone('#ffb3c6', [side * 0.17, 0.21, 0.05], 0.055, 0.14, [0, 0, -side * 0.3]);
            eye(p, side * 0.115, 0.03, 0.165, 0.065);
            for (const lift of [-0.05, 0.02])
              p.rod('#ffffff', [side * 0.09, -0.07, 0.22], [side * 0.34, -0.07 + lift, 0.2], 0.007);
          }
          return p.group;
        }),
      ),
    );
    paw.position.set(-0.17, 0.3, 0.1);
    paw.add(
      shaded(
        kit.bake('cat-paw', () => {
          const p = new SoftParts(kit);
          p.ball(coat, [0, -0.1, 0.02], [0.075, 0.15, 0.08]);
          p.ball('#fff6ea', [0, -0.22, 0.05], [0.075, 0.065, 0.085]);
          return p.group;
        }),
      ),
    );
    let parent = cat;
    for (let link = 0; link < 5; link++) {
      const joint = new Group();
      joint.position.set(link ? 0 : 0.16, link ? 0.13 : 0.1, link ? 0 : -0.2);
      joint.add(shaded(kit.blob(kit.mat(link === 4 ? '#fff6ea' : coat), 0.06, 0.1, 0.06, 0, 0.06)));
      parent.add(joint);
      parent = joint;
      this.tail.push(joint);
    }
  }

  /** `hiss` runs from 1 to 0 after somebody came too close; `turn` is where the dragon is. */
  animate(dt: number, t: number, hiss: number, turn: number, calm: boolean) {
    const angry = calm ? 0 : hiss;
    this.head.rotation.set(-0.15 * angry, turn * 0.8, calm ? 0 : Math.sin(t * 0.7) * 0.08);
    const arch = 1 + 0.16 * Math.min(1, angry * 2);
    this.cat.scale.set(1 + 0.05 * angry, arch, 1 + 0.05 * angry);
    this.cat.position.x = angry > 0.3 ? Math.sin(t * 60) * 0.012 : 0;
    this.paw.rotation.x = -2.1 * Math.max(0, Math.sin(hiss * Math.PI * 3)) * (calm ? 0 : 1);
    const wave = calm ? 0.25 : Math.sin(t * (1.6 + angry * 9)) * (0.35 + angry * 0.3);
    const bends = this.sway.step(dt, wave);
    this.tail.forEach((joint, link) => {
      joint.rotation.z = -0.35 + link * 0.14 + (bends[link] ?? 0) + (link ? 0 : wave * 0.5);
    });
  }
}

/** A toy windmill for a windy field, and the marks on the ground that drift with the wind. */
export function buildMillPole(kit: Kit): Mesh {
  return shaded(
    kit.bake('mill-pole', () => {
      const p = new SoftParts(kit);
      p.rod('#fffaf0', [0, 0, 0], [0, 0.78, 0], 0.03);
      p.can('#e8d5b0', [0, 0.03, 0], 0.1, 0.06);
      return p.group;
    }),
  );
}
export function buildMillWheel(kit: Kit): Mesh {
  return shaded(
    kit.bake('mill-wheel', () => {
      const p = new SoftParts(kit);
      const colors = ['#ff6f91', '#ffd84a', '#5cc8f2', '#8fd46b'];
      colors.forEach((color, sail) => {
        const turn = (sail / 4) * Math.PI * 2;
        p.slab(
          color,
          [
            [0, 0],
            [0.31, 0.02],
            [0.24, 0.2],
            [0.1, 0.19],
          ],
          0.03,
          [0, 0, 0],
          [0, 0, turn],
          0.01,
        );
      });
      p.ball('#ffffff', [0, 0, 0.03], 0.05);
      return p.group;
    }),
  );
}
/** A white arrowhead lying on the ground, pointing to −z. */
export function buildChevron(kit: Kit, color = '#ffffff', key = 'chevron'): Mesh {
  const mesh = kit.bake(key, () => {
    const p = new SoftParts(kit);
    p.slab(
      color,
      [
        [0, 0.17],
        [0.3, -0.1],
        [0.2, -0.19],
        [0, -0.01],
        [-0.2, -0.19],
        [-0.3, -0.1],
      ],
      0.03,
      [0, 0, 0],
      [-Math.PI / 2, 0, 0],
      0.01,
    );
    return p.group;
  });
  mesh.receiveShadow = true;
  return mesh;
}

/** The field a letter goes to: the whole lawn lights up. */
export function buildGoal(kit: Kit): Mesh {
  return kit.bake('goal', () => {
    const p = new SoftParts(kit);
    const flat = [-Math.PI / 2, 0, 0] as const;
    p.slab('#f08a00', roundedSquare(TILE - 0.16, 0.34), 0.05, [0, 0, 0], flat, 0.02);
    p.slab('#ffd91f', roundedSquare(TILE - 0.36, 0.26), 0.05, [0, 0.022, 0], flat, 0.02);
    return p.group;
  });
}
/** A big red arrow pointing down at a roof, its tip at the origin. */
export function buildPointer(kit: Kit): Mesh {
  const mesh = kit.bake('pointer', () => {
    const p = new SoftParts(kit);
    const outline = (grow: number): [number, number][] => [
      [0, -grow * 1.4],
      [0.4 + grow, 0.38],
      [0.4 + grow, 0.38 + grow],
      [0.17 + grow, 0.38 + grow],
      [0.17 + grow, 0.7 + grow],
      [-0.17 - grow, 0.7 + grow],
      [-0.17 - grow, 0.38 + grow],
      [-0.4 - grow, 0.38 + grow],
      [-0.4 - grow, 0.38],
    ];
    p.slab('#ffffff', outline(0.06), 0.1, [0, 0.08, -0.02], undefined, 0.02);
    p.slab('#e0243f', outline(0), 0.14, [0, 0.08, 0.02], undefined, 0.03);
    return p.group;
  });
  mesh.castShadow = true;
  return mesh;
}

/** Clouds lie all around: the village ends here. */
export function buildCloud(kit: Kit, kind: number, dark = false): Mesh {
  const nr = kind % 3;
  return kit.bake(`cloud-${nr}-${dark}`, () => {
    const p = new SoftParts(kit);
    const top = dark ? '#8d9bb8' : '#ffffff';
    const low = dark ? '#717f9f' : '#e6f0fb';
    const puffs = (
      [
        [
          [0, 0.1, 0, 0.62],
          [-0.66, 0, 0.05, 0.44],
          [0.68, 0.02, 0, 0.48],
          [0.3, 0.3, -0.1, 0.42],
        ],
        [
          [0, 0.06, 0, 0.5],
          [0.55, 0, 0.06, 0.4],
          [-0.5, 0.02, 0, 0.36],
        ],
        [
          [0, 0.14, 0, 0.66],
          [0.74, 0.04, 0, 0.46],
          [-0.72, 0, 0.1, 0.5],
          [-0.3, 0.36, -0.1, 0.44],
          [1.22, -0.06, 0.05, 0.3],
        ],
      ] as const
    )[nr]!;
    for (const [x, y, z, r] of puffs) {
      p.ball(top, [x, y, z], [r, r * 0.74, r * 0.8]);
      p.ball(low, [x, y - r * 0.2, z], [r * 0.95, r * 0.6, r * 0.76]);
    }
    return p.group;
  });
}

const RAIN = { drops: 420, high: 6, wide: 12.5 } as const;
/** Rain in thin lines: two sheets, one above the other, that fall and start over. */
export class Rain {
  readonly root = new Group();
  private readonly material = new LineBasicMaterial({
    color: '#cfe6ff',
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  private readonly shape = new BufferGeometry();
  private strength = 0;

  constructor() {
    const points: number[] = [];
    for (let drop = 0; drop < RAIN.drops; drop++) {
      // Spread evenly without dice, so two pictures of the same moment are the same.
      const x = (((drop * 0.618034) % 1) - 0.5) * RAIN.wide;
      const z = (((drop * 0.754878) % 1) - 0.5) * RAIN.wide;
      const y = ((drop * 0.569841) % 1) * RAIN.high;
      points.push(x, y, z, x - 0.05, y + 0.42, z);
    }
    this.shape.setAttribute('position', new Float32BufferAttribute(points, 3));
    for (const y of [0, RAIN.high]) {
      const sheet = new LineSegments(this.shape, this.material);
      sheet.position.y = y;
      sheet.frustumCulled = false;
      this.root.add(sheet);
    }
    this.root.visible = false;
  }

  /** `much`: 0 is dry, 1 pours. */
  animate(dt: number, t: number, much: number, calm: boolean) {
    this.strength += (much - this.strength) * (1 - Math.exp(-3 * dt));
    this.material.opacity = 0.72 * this.strength;
    this.root.visible = this.strength > 0.02;
    this.root.position.y = calm ? 0 : -((t * 9) % RAIN.high);
  }
  dispose() {
    this.shape.dispose();
    this.material.dispose();
  }
}

/** A wooden sign on the ground for the letter or the number of a row of fields. */
export function buildSign(kit: Kit): Mesh {
  return shaded(
    kit.bake('sign', () => {
      const p = new SoftParts(kit);
      p.block('#fff6e0', [0, 0.27, 0], [0.56, 0.5, 0.09], [-0.5, 0, 0], 0.08);
      p.block('#b98a5a', [0, 0.25, -0.03], [0.66, 0.6, 0.07], [-0.5, 0, 0], 0.08);
      return p.group;
    }),
  );
}
