import {
  BufferGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  type MeshStandardMaterial,
  Shape,
  TorusGeometry,
  Vector3,
} from 'three';
import type { Kit } from '../../shared/three/toy-kit';
import { creature, type CreatureId } from './dive-creatures';

const INK = '#1d1a33';
const WHITE = '#ffffff';

/** The animals are drawn in the same box as the pictures: 72 wide, facing left, y downwards. */
const PER_UNIT = 1 / 40;

type XY = readonly [number, number];
type Triple = readonly [number, number, number];

/** Builds in the units of the pictures; everything lands in one group. */
class Sketch {
  readonly root = new Group();
  constructor(private readonly kit: Kit) {
    this.root.scale.setScalar(PER_UNIT);
  }
  ball(color: string, [rx, ry, rz]: Triple, [x, y, z]: Triple, turn = 0) {
    const mesh = this.kit.blob(this.kit.mat(color), rx, ry, rz, x, -y, z);
    mesh.rotation.z = turn;
    this.root.add(mesh);
  }
  /** A fin: a flat outline with some body to it. */
  fin(color: string, points: readonly XY[], z = 0, thick = 4) {
    const shape = new Shape();
    points.forEach(([x, y], n) => (n ? shape.lineTo(x, -y) : shape.moveTo(x, -y)));
    const mesh = new Mesh(
      new ExtrudeGeometry(shape, {
        depth: thick,
        bevelEnabled: true,
        bevelSize: 1.4,
        bevelThickness: 1.4,
        bevelSegments: 2,
        curveSegments: 4,
      }),
      this.kit.mat(color),
    );
    mesh.position.z = z - thick / 2;
    this.root.add(mesh);
  }
  /** A leg or an arm along these points. */
  limb(color: string, points: readonly Triple[], from: number, to = from) {
    const mat = this.kit.mat(color);
    const at = points.map(([x, y, z]) => new Vector3(x, -y, z));
    const wide = (n: number) => from + ((to - from) * n) / (at.length - 1);
    for (let n = 1; n < at.length; n++) {
      this.root.add(this.kit.rod(mat, at[n - 1]!, at[n]!, wide(n - 1), wide(n)));
      const joint = at[n]!;
      this.root.add(this.kit.blob(mat, wide(n), wide(n), wide(n), joint.x, joint.y, joint.z));
    }
  }
  /** An eye that looks at us. */
  eye([x, y, z]: Triple, r: number, white = true) {
    if (white) this.ball(WHITE, [r * 1.8, r * 1.8, r], [x, y, z]);
    this.ball(
      INK,
      [r, r * 1.1, r * 0.6],
      [x - (white ? r * 0.3 : 0), y, z + (white ? r * 0.7 : 0)],
    );
    this.ball(WHITE, [r * 0.34, r * 0.34, r * 0.3], [x - r * 0.5, y - r * 0.4, z + r * 1.1]);
  }
}

export interface Animal {
  readonly root: Group;
  /** Beats to and fro behind it, for those who have one. */
  readonly tail: Group | null;
  /** The ones without a tail breathe in and out. */
  readonly pulses: boolean;
  /** Its own, so that it can come out of the dark. */
  readonly skin: MeshStandardMaterial;
}

/** An animal about 1.8 wide around its middle, facing left. */
export function makeAnimal(kit: Kit, id: CreatureId): Animal {
  const { family, body, belly, fin, spot, with: extra } = creature(id);
  const sketch = (part: string, draw: (s: Sketch) => void) =>
    kit.bake(`animal ${id} ${part}`, () => {
      const one = new Sketch(kit);
      draw(one);
      const root = new Group();
      root.add(one.root);
      return root;
    });
  const main = sketch('body', (s) => {
    switch (family) {
      case 'fish':
        s.ball(body, [22, 14.5, 10], [0, 0, 0]);
        s.ball(belly, [18, 8, 8.5], [-1, 6.5, 0]);
        s.fin(fin, [
          [-6, -12],
          [3, -23],
          [13, -10],
        ]);
        s.fin(fin, [
          [-4, 12],
          [4, 22],
          [10, 10],
        ]);
        s.ball(fin, [6, 3.4, 2], [3, 4, 10], 0.5);
        if (extra === 'stripes')
          for (const [x, r] of [
            [-7, 14.3],
            [10, 13.4],
          ] as const)
            s.ball(spot, [2.6, r, r * 0.71], [x, 0, 0]);
        if (extra === 'lights')
          for (const x of [-12, -5, 2, 9, 15])
            s.ball(spot, [2, 2, 1.6], [x, 7 - x * x * 0.012, 8.6 - Math.abs(x) * 0.16]);
        if (extra === 'lamp') {
          s.limb(
            fin,
            [
              [-8, -13, 0],
              [-14, -25, 0],
              [-26, -24, 0],
            ],
            1.6,
            1,
          );
          s.ball(spot, [4.4, 4.4, 4.4], [-28, -21, 0]);
          s.fin(
            WHITE,
            [
              [-20, 5],
              [-17, 0],
              [-14, 5],
              [-11, 0],
              [-8, 5],
            ],
            8,
            1,
          );
        }
        if (extra === 'teeth') {
          for (const x of [-15, -10, -5]) s.ball(WHITE, [1.2, 2.6, 1.2], [x, 6, 9]);
          for (const x of [2, 9, 15]) s.ball(spot, [2, 2, 1.6], [x, 3, 9.4 - x * 0.16]);
          s.ball(spot, [3, 1.8, 1.8], [-14, 2, 8.4]);
        }
        if (extra === 'spikes')
          for (let n = 0; n < 26; n++) {
            // Spread evenly over the ball.
            const y = 1 - ((n + 0.5) / 26) * 2;
            const angle = n * 2.4;
            const flat = Math.sqrt(1 - y * y);
            const [dx, dz] = [Math.cos(angle) * flat, Math.sin(angle) * flat];
            s.limb(
              spot,
              [
                [dx * 20, y * 13, dz * 9],
                [dx * 27, y * 20, dz * 14],
              ],
              1.7,
              0.4,
            );
          }
        if (extra === 'hammer') {
          s.ball(body, [5.5, 16, 7], [-25, -1, 0]);
          s.ball(spot, [2.4, 14, 5], [-29, -1, 0]);
          s.ball(body, [9, 9, 8], [-15, -1, 0]);
        }
        if (extra === 'sword')
          s.limb(
            spot,
            [
              [-19, -1, 0],
              [-42, -4, 0],
            ],
            3.2,
            0.6,
          );
        s.eye(extra === 'hammer' ? [-26, -11, 5.6] : [-11, -4, 8.2], 2.6);
        break;
      case 'turtle':
        s.ball(spot, [23, 15, 17], [2, -3, 0]);
        s.ball(belly, [24, 5, 18], [2, 5, 0]);
        for (const [x, y, z] of [
          [-7, -10, 11],
          [5, -13, 9],
          [14, -6, 11],
          [2, -3, 16.5],
          [-13, -2, 11.5],
        ] as const)
          s.ball(belly, [4.6, 4, 2.4], [x, y, z]);
        s.ball(body, [9, 7.5, 7.5], [-25, -3, 2]);
        s.ball(fin, [6, 13, 2.6], [-9, 14, 13], 0.7);
        s.ball(fin, [5, 9, 2.6], [17, 12, 11], -0.7);
        s.ball(fin, [6, 13, 2.6], [-12, 11, -12], 0.9);
        s.eye([-28, -5, 7.4], 2.4, false);
        break;
      case 'seahorse':
        s.limb(
          body,
          [
            [-2, -12, 0],
            [6, -7, 0],
            [9, 2, 0],
            [6, 10, 0],
            [1, 16, 0],
            [1, 22, 0],
            [6, 23, 0],
          ],
          6.4,
          2.4,
        );
        s.ball(belly, [4, 9, 6], [2, 0, 2]);
        s.ball(body, [8, 7, 6.4], [-3, -16, 0]);
        s.limb(
          body,
          [
            [-8, -14, 0],
            [-20, -13, 0],
          ],
          3,
          2.4,
        );
        for (const [x, y] of [
          [-7, -23],
          [-2, -25],
          [3, -23],
        ] as const)
          s.ball(fin, [1.7, 4, 1.7], [x, y, 0], (x + 2) * -0.06);
        s.fin(
          fin,
          [
            [12, -7],
            [21, -3],
            [14, 6],
          ],
          0,
          2,
        );
        s.eye([-5, -17, 5.4], 2.5, false);
        break;
      case 'jelly':
        s.ball(body, [21, 17, 19], [0, -5, 0]);
        s.ball(belly, [18, 5, 16], [0, 5, 0]);
        s.ball(spot, [7, 3, 2.6], [-8, -14, 11], 0.6);
        for (const [x, z] of [
          [-14, 4],
          [-6, 9],
          [3, 9],
          [12, 4],
          [0, -8],
        ] as const)
          s.limb(
            fin,
            [
              [x, 6, z],
              [x - 3, 12, z],
              [x + 1, 18, z],
              [x - 1, 25, z],
            ],
            2.2,
            0.9,
          );
        s.eye([-8, -2, 16.4], 2.6, false);
        s.eye([4, -2, 17.6], 2.6, false);
        break;
      case 'ray':
        s.ball(body, [21, 6, 13], [-3, 2, 0], 0.18);
        s.ball(belly, [19, 4, 12], [-4, 5, 1], 0.18);
        s.fin(
          body,
          [
            [-15, 1],
            [2, -20],
            [9, -8],
            [15, 3],
          ],
          -2,
          3,
        );
        s.fin(
          fin,
          [
            [-13, 6],
            [-5, 20],
            [6, 14],
            [13, 5],
          ],
          6,
          3,
        );
        for (const [x, y, r] of [
          [1, -10, 2.4],
          [6, -4, 2],
          [-4, -6, 1.8],
        ] as const)
          s.ball(spot, [r, r, 1.4], [x, y, 1]);
        s.eye([-16, -2, 9.6], 2.4);
        break;
      case 'whale':
        s.ball(body, [27, 15.5, 15], [-1, -1, 0]);
        s.ball(belly, [23, 9, 13], [-4, 6, 0]);
        if (extra === 'brow') s.ball(body, [15, 15.5, 14], [-13, -3, 0]);
        else
          s.fin(
            fin,
            [
              [1, -14],
              [12, -25],
              [13, -11],
            ],
            0,
            3,
          );
        if (extra === 'horn')
          s.limb(
            spot,
            [
              [-24, -5, 0],
              [-39, -17, 0],
            ],
            2.6,
            0.5,
          );
        if (extra === undefined) s.ball(body, [9, 4, 5], [-26, 1, 0]);
        if (extra === 'patch') s.ball(spot, [6, 3.6, 2.4], [-10, -8, 11.6], -0.25);
        s.ball(fin, [4, 9, 2.2], [3, 13, 12], -0.5);
        if (extra === 'moons')
          for (const [x, y, r] of [
            [-3, -7, 3.6],
            [10, -5, 2.8],
            [4, 1, 1.6],
            [17, 0, 1.5],
            [-9, -11, 1.6],
          ] as const)
            s.ball(spot, [r, r, 1.6], [x, y, 14.2 - Math.abs(x) * 0.18 - Math.abs(y) * 0.3]);
        s.eye([-18, -2, 11.4], 2.6, false);
        break;
      case 'squid':
        if (extra === 'ears') {
          s.ball(body, [17, 15, 14], [0, -4, 0]);
          s.ball(fin, [8.5, 6, 2.6], [-21, -7, 0], -0.4);
          s.ball(fin, [8.5, 6, 2.6], [21, -7, 0], 0.4);
        } else {
          s.ball(body, [14, 18, 12], [0, -5, 0]);
          s.fin(
            fin,
            [
              [0, -26],
              [-15, -13],
              [15, -13],
            ],
            -1,
            3,
          );
        }
        for (const [x, z] of [
          [-11, 4],
          [-4, 8],
          [4, 8],
          [11, 4],
          [-7, -5],
          [7, -5],
        ] as const)
          s.limb(
            fin,
            [
              [x, 6, z],
              [x * 1.25, 13, z],
              [x * 1.1, 19, z],
              [x * 1.4, 24, z],
            ],
            3,
            1.2,
          );
        s.eye([-6.5, -1, 11], 2.8);
        s.eye([6, -1, 11], 2.8);
        s.ball(INK, [2.6, 0.9, 1], [-0.5, 5, 12.4]);
        break;
      case 'nautilus':
        s.ball(body, [20, 20, 11], [4, -1, 0]);
        for (const [x, y, turn] of [
          [14, -12, 0.8],
          [20, 1, 0],
          [13, 12, -0.8],
          [0, -17, 1.5],
        ] as const)
          s.ball(spot, [3, 7, 10], [x, y, 0], turn + Math.PI / 2);
        s.ball(fin, [10, 11, 9], [-9, 4, 1]);
        for (const [y, z] of [
          [5, 5],
          [9, 2],
          [12, 6],
        ] as const)
          s.limb(
            belly,
            [
              [-14, y, z],
              [-22, y + 1, z],
              [-28, y + 6, z],
            ],
            2.2,
            0.9,
          );
        s.eye([-10, 3, 9.4], 2.8);
        break;
      case 'crab':
        s.ball(body, [18, 12, 13], [0, 2, 0]);
        s.ball(belly, [15, 6, 11], [0, 8, 1]);
        for (const side of [-1, 1]) {
          for (const [y, z] of [
            [5, 2],
            [8, 6],
            [6, -5],
          ] as const)
            s.limb(
              fin,
              [
                [side * 14, y, z],
                [side * 26, y + 4, z],
                [side * 28, y + 15, z],
              ],
              2.2,
              1.1,
            );
          s.limb(
            fin,
            [
              [side * 14, -3, 5],
              [side * 25, -9, 6],
            ],
            2.6,
          );
          s.ball(body, [5, 8.5, 4], [side * 26, -16, 6], side * 0.35);
          s.ball(body, [3, 6, 3], [side * 31, -14, 6], side * -0.4);
          s.limb(
            fin,
            [
              [side * 6, -8, 5],
              [side * 6, -15, 6],
            ],
            1.4,
          );
          s.eye([side * 6, -17, 6], 2.6);
        }
        s.ball(INK, [3.4, 1, 1], [0, 5, 13]);
        break;
    }
  });
  const root = new Group();
  const skin = kit.painted.clone();
  main.material = skin;
  root.add(main);
  let tail: Group | null = null;
  if (family === 'fish' || family === 'whale') {
    const whale = family === 'whale';
    const end = sketch('tail', (s) =>
      whale
        ? s.fin(
            fin,
            [
              [-4, 0],
              [6, -5],
              [13, -15],
              [14, -4],
              [8, 1],
              [14, 6],
              [12, 13],
              [5, 7],
              [-4, 5],
            ],
            0,
            3,
          )
        : s.fin(
            fin,
            [
              [-4, 0],
              [13, -13],
              [10, 0],
              [13, 13],
            ],
            0,
            2.5,
          ),
    );
    end.material = skin;
    tail = new Group();
    tail.position.x = (whale ? 23 : 20) * PER_UNIT;
    tail.add(end);
    root.add(tail);
  }
  return { root, tail, skin, pulses: family === 'jelly' || family === 'squid' };
}

/** Okta's little submarine, about 2.4 long, its nose to the right and its middle at 0. */
export interface Boat {
  readonly root: Group;
  readonly screw: Group;
  /** Okta behind the big window. */
  readonly captain: Group;
  readonly eyes: Group;
  /** The arm that shows on the rope how deep the boat is; 1 long, to the left. */
  readonly arm: Group;
}
export function makeBoat(kit: Kit): Boat {
  const root = new Group();
  const gold = kit.mat('#ffc22e');
  const deep = kit.mat('#ef9f1c');
  const red = kit.mat('#e8573f');
  const brass = kit.mat('#a5670a');
  const iron = kit.mat('#4b5b78');
  root.add(
    kit.bake('boat', () => {
      const parts = new Group();
      parts.add(kit.blob(gold, 1.05, 0.62, 0.62), kit.blob(deep, 0.98, 0.5, 0.6, 0, -0.15, 0));
      // The tower with its hatch and the periscope.
      parts.add(
        kit.can(gold, 0.32, 0.42, -0.2, 0.7, 0),
        kit.can(red, 0.36, 0.09, -0.2, 0.92, 0),
        kit.rod(iron, new Vector3(-0.32, 0.9, 0), new Vector3(-0.32, 1.28, 0), 0.05),
        kit.rod(iron, new Vector3(-0.32, 1.26, 0), new Vector3(-0.1, 1.26, 0), 0.06),
      );
      // Fins at the back, and the lamp at the front.
      for (const [x, y, z, rx, ry, rz] of [
        [-0.98, 0.32, 0, 0.2, 0.32, 0.06],
        [-0.98, -0.32, 0, 0.2, 0.32, 0.06],
        [-0.98, 0, 0.34, 0.2, 0.06, 0.3],
      ] as const)
        parts.add(kit.blob(red, rx, ry, rz, x, y, z));
      const lamp = kit.can(iron, 0.17, 0.26, 1.1, -0.05, 0);
      lamp.rotation.z = Math.PI / 2;
      parts.add(lamp, kit.blob(kit.mat('#fff6cf'), 0.09, 0.15, 0.15, 1.24, -0.05, 0));
      // The frames of the windows.
      const ring = (r: number, thick: number, x: number, y: number, z: number, lean: number) => {
        const mesh = new Mesh(new TorusGeometry(r, thick, 8, 28), brass);
        mesh.position.set(x, y, z);
        mesh.rotation.y = lean;
        parts.add(mesh);
      };
      ring(0.4, 0.065, 0.32, 0.04, 0.6, 0.18);
      ring(0.17, 0.05, -0.42, 0.04, 0.6, -0.2);
      parts.add(kit.blob(kit.mat('#bfeaf7'), 0.16, 0.16, 0.05, -0.42, 0.04, 0.58));
      parts.add(kit.blob(kit.mat('#2b5d86'), 0.38, 0.38, 0.05, 0.32, 0.04, 0.56));
      return parts;
    }),
  );
  const captain = new Group();
  captain.position.set(0.32, -0.02, 0.62);
  captain.add(
    kit.bake('okta', () => {
      const parts = new Group();
      const pink = kit.mat('#e8608c');
      parts.add(kit.blob(pink, 0.2, 0.21, 0.12, 0, 0.07, 0));
      for (const x of [-0.21, -0.07, 0.07, 0.21])
        parts.add(kit.blob(pink, 0.075, 0.1, 0.07, x, -0.17, 0.03));
      for (const side of [-1, 1])
        parts.add(kit.blob(kit.mat('#ffb3c9'), 0.045, 0.03, 0.02, side * 0.13, -0.01, 0.115));
      parts.add(kit.blob(kit.mat('#7d1f45'), 0.045, 0.02, 0.02, 0, -0.015, 0.13));
      // The captain's cap.
      parts.add(
        kit.blob(kit.mat(WHITE), 0.17, 0.07, 0.12, 0, 0.27, 0),
        kit.blob(kit.mat('#1f4b86'), 0.15, 0.035, 0.13, 0, 0.225, 0.02),
      );
      return parts;
    }),
  );
  const eyes = new Group();
  for (const side of [-1, 1])
    eyes.add(
      kit.blob(kit.mat(WHITE), 0.055, 0.062, 0.03, side * 0.075, 0.1, 0.115),
      kit.blob(kit.mat(INK, { roughness: 0.2 }), 0.032, 0.038, 0.02, side * 0.075, 0.1, 0.14),
    );
  captain.add(eyes);
  root.add(captain);
  // Glass over it, so that it shines a little.
  const glass = kit.blob(
    kit.mat('#d9f6ff', { transparent: true, opacity: 0.2, roughness: 0.1, depthWrite: false }),
    0.39,
    0.39,
    0.2,
    0.32,
    0.04,
    0.62,
  );
  root.add(glass);
  const screw = new Group();
  screw.position.x = -1.2;
  screw.add(
    kit.bake('screw', () => {
      const parts = new Group();
      parts.add(kit.blob(iron, 0.1, 0.08, 0.08));
      for (let n = 0; n < 3; n++) {
        const angle = (n / 3) * Math.PI * 2;
        const blade = kit.blob(
          brass,
          0.05,
          0.2,
          0.09,
          0,
          Math.cos(angle) * 0.18,
          Math.sin(angle) * 0.18,
        );
        blade.rotation.x = angle;
        parts.add(blade);
      }
      return parts;
    }),
  );
  root.add(screw);
  const arm = new Group();
  arm.add(
    kit.bake('arm', () => {
      const parts = new Group();
      parts.add(kit.rod(iron, new Vector3(0, 0, 0), new Vector3(-1, 0, 0), 0.055));
      return parts;
    }),
  );
  return { root, screw, captain, eyes, arm };
}

/** The end of the arm: a red arrow head that points at the rope, its tip at 0. */
export function makePointer(kit: Kit): Mesh {
  return kit.bake('pointer', () => {
    const parts = new Group();
    const tip = new Mesh(kit.cone, kit.mat('#e8573f'));
    tip.scale.set(0.24, 0.42, 0.24);
    tip.rotation.z = Math.PI / 2;
    tip.position.x = 0.21;
    parts.add(tip, kit.can(kit.mat(WHITE), 0.1, 0.1, 0.46, 0, 0));
    return parts;
  });
}

/** The way to go beside the rope: a row of beads down (or up) to an arrow head, starting at 0. */
export function makeWay(kit: Kit, long: number, unit: number): Mesh {
  return kit.bake(`way ${long.toFixed(2)} ${unit.toFixed(2)}`, () => {
    const parts = new Group();
    const pink = kit.mat('#ff86b2');
    const by = Math.sign(long);
    const tip = unit * 0.42;
    for (let y = 0; y < Math.abs(long) - tip * 1.4; y += unit * 0.38)
      parts.add(kit.blob(pink, unit * 0.13, unit * 0.13, unit * 0.1, 0, y * by, 0));
    const head = new Mesh(kit.cone, pink);
    head.scale.set(unit * 0.24, tip, unit * 0.24);
    if (by < 0) head.rotation.z = Math.PI;
    head.position.y = long - (by * tip) / 2;
    parts.add(head);
    return parts;
  });
}

interface RopeEnds {
  readonly top: number;
  readonly bottom: number;
  readonly unit: number;
  readonly buoy: boolean;
  readonly stone: boolean;
}
/** The rope with its marks. `marks`: how high each hangs, and how big it is. */
export function makeRope(
  kit: Kit,
  marks: readonly { readonly y: number; readonly half: number; readonly named: boolean }[],
  { top, bottom, unit, buoy, stone }: RopeEnds,
): Mesh {
  const key = marks.map(({ y, half }) => `${y.toFixed(2)}/${half.toFixed(2)}`).join(' ');
  return kit.bake(`rope ${key} ${top.toFixed(2)} ${bottom.toFixed(2)}`, () => {
    const root = new Group();
    const rope = kit.mat('#f5dfae');
    const dark = kit.mat('#c79a55');
    root.add(kit.rod(rope, new Vector3(0, bottom, 0), new Vector3(0, top, 0), unit * 0.085));
    if (buoy) {
      const red = kit.mat('#e8573f');
      root.add(
        kit.blob(red, unit * 0.42, unit * 0.32, unit * 0.42, 0, top + unit * 0.2, -0.1),
        kit.can(kit.mat(WHITE), unit * 0.43, unit * 0.12, 0, top + unit * 0.2, -0.1),
        kit.blob(red, unit * 0.12, unit * 0.16, unit * 0.12, 0, top + unit * 0.55, -0.1),
      );
    }
    if (stone)
      root.add(
        kit.blob(kit.mat('#8f89a8'), unit * 0.5, unit * 0.32, unit * 0.4, 0, bottom, 0),
        kit.blob(
          kit.mat('#a9a3c0'),
          unit * 0.3,
          unit * 0.2,
          unit * 0.3,
          -unit * 0.1,
          bottom + unit * 0.14,
          0.1,
        ),
      );
    // Its twist, where it can be seen.
    const step = unit * 0.3;
    const from = Math.max(bottom, marks.at(-1)!.y - unit * 2);
    for (let y = from; y < Math.min(top, marks[0]!.y + unit * 2); y += step) {
      const turn = kit.blob(dark, unit * 0.095, unit * 0.03, unit * 0.095, 0, y, 0);
      turn.rotation.z = 0.5;
      root.add(turn);
    }
    for (const { y, half, named } of marks) {
      const mat = kit.mat(named ? '#ffd257' : '#fff3d6');
      const thick = unit * (named ? 0.1 : 0.065);
      root.add(kit.rod(mat, new Vector3(-half, y, 0.05), new Vector3(half, y, 0.05), thick));
      for (const side of [-1, 1])
        root.add(kit.blob(mat, thick * 1.3, thick * 1.3, thick * 1.3, side * half, y, 0.05));
    }
    return root;
  });
}

/** A house on the rope: a dome on a red ring, about 1.2 wide, its middle at 0. */
export function makeStation(kit: Kit): { readonly root: Group; readonly dome: Mesh } {
  const root = new Group();
  root.add(
    kit.bake('station', () => {
      const parts = new Group();
      parts.add(
        kit.can(kit.mat('#e8573f'), 0.62, 0.2, 0, -0.18, 0),
        kit.can(kit.mat('#fff3d6'), 0.52, 0.12, 0, -0.33, 0),
        kit.blob(kit.mat('#14436e'), 0.15, 0.22, 0.06, 0, 0.04, 0.5),
        kit.blob(kit.mat('#e8573f'), 0.1, 0.12, 0.1, 0, 0.5, 0),
      );
      return parts;
    }),
  );
  const dome = new Mesh(kit.hemisphere, kit.mat('#9fd8ea').clone());
  dome.scale.set(0.54, 0.56, 0.54);
  dome.position.y = -0.1;
  root.add(dome);
  return { root, dome };
}

/** The little flag that shows where a rough guess was wanted, its tip at 0. */
export function makeFlag(kit: Kit): Mesh {
  return kit.bake('flag', () => {
    const parts = new Group();
    const wood = kit.mat('#8a5a34');
    parts.add(kit.rod(wood, new Vector3(0, 0, 0), new Vector3(0.95, 0, 0), 0.05));
    const cloth = new Mesh(kit.cone, kit.mat('#ffd257'));
    cloth.scale.set(0.3, 0.55, 0.06);
    cloth.rotation.z = Math.PI / 2;
    cloth.position.set(0.55, 0, 0.06);
    parts.add(cloth, kit.blob(wood, 0.09, 0.09, 0.09, 0.95, 0, 0));
    return parts;
  });
}

/**
 * A strip of flat triangles between two edges, for the surface of the water. With gaps every other
 * piece is left out: the rays of the sun.
 */
export function strip(columns: number, gaps = false): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute(new Float32Array((columns + 1) * 6), 3),
  );
  const index: number[] = [];
  for (let n = 0; n < columns; n += gaps ? 2 : 1) {
    const a = n * 2;
    index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  geometry.setIndex(index);
  return geometry;
}
