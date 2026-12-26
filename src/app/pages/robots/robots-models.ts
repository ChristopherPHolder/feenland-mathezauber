import {
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  Path,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  TorusGeometry,
} from 'three';
import type { Bit } from '../../shared/bits/bits';
import { solid, solids } from '../../shared/bits/bits-solid';
import { roundRect } from '../../shared/three/heap';
import type { Kit } from '../../shared/three/toy-kit';
import { type Figure, figureOf, GADGETS, type Limb, rustOn } from './robots-figure';
import {
  HOLE,
  HOLE_EDGE,
  HOLE_LINE,
  INK,
  MIRROR,
  PART_COLORS,
  PICTURE,
  PICTURE_SIZE,
  type RobotLook,
  robotLook,
  RUST,
  WALL,
  WOOD,
} from './robots-looks';
import { bendsOf, type Cell, extentOf, type Part, poseCells, STRAIGHT } from './robots-parts';
import type { Belly } from './robots-solver';

const DEG = Math.PI / 180;

/** Some squares as flat shapes with round corners, one for every piece; `y` goes up here. */
export function shapesOf(cells: readonly Cell[], inset: number, round: number): Shape[] {
  const loops = bendsOf(cells, inset, round);
  const trace = <T extends Path>(path: T, bends: (typeof loops)[number]): T => {
    bends.forEach(({ from, by, to }, n) => {
      if (n) path.lineTo(from[0], -from[1]);
      else path.moveTo(from[0], -from[1]);
      path.quadraticCurveTo(by[0], -by[1], to[0], -to[1]);
    });
    path.closePath();
    return path;
  };
  const area = (bends: (typeof loops)[number]) =>
    bends.reduce((sum, { by: [x, y] }, n) => {
      const [nx, ny] = bends[(n + 1) % bends.length]!.by;
      return sum + x * ny - nx * y;
    }, 0);
  const holes = loops.filter((bends) => area(bends) < 0);
  return loops
    .filter((bends) => area(bends) > 0)
    .map((outer) => {
      const shape = trace(new Shape(), outer);
      shape.holes = holes
        .filter((bends) => within(bends[0]!.by, outer))
        .map((bends) => trace(new Path(), bends));
      return shape;
    });
}
/** Whether a place lies in the box round an outline. */
const within = ([x, y]: Cell, bends: readonly { readonly by: Cell }[]) => {
  const [xs, ys] = [bends.map(({ by }) => by[0]), bends.map(({ by }) => by[1])];
  return x > Math.min(...xs) && x < Math.max(...xs) && y > Math.min(...ys) && y < Math.max(...ys);
};
/** The same for squares in one piece. */
export const shapeOf = (cells: readonly Cell[], inset: number, round: number): Shape =>
  shapesOf(cells, inset, round)[0]!;
/** How thick a part is. */
const PLATE = 0.2;
/** A part with its gadgets, round the middle of its own box, one unit a square. */
export function makePart(kit: Kit, part: Part, rusty = false): Mesh {
  return kit.bake(`part ${part} ${rusty}`, () => {
    const cells = poseCells(part, STRAIGHT);
    const { width, height } = extentOf(cells);
    const root = new Group();
    const plate = new Mesh(
      solid(shapeOf(cells, 0.1, 0.16), PLATE, 0.05),
      kit.mat(rusty ? RUST.base : PART_COLORS[part]),
    );
    plate.position.z = 0.05;
    const gadgets = solids(kit, [...(rusty ? rustOn(part) : []), ...GADGETS[part]]);
    gadgets.position.z = PLATE;
    gadgets.scale.z = 0.8;
    root.add(plate, gadgets);
    for (const child of root.children) child.position.set(-width / 2, height / 2, child.position.z);
    return root;
  });
}

const keyOf = (cells: readonly Cell[]) => cells.map((cell) => cell.join('')).join('.');
const picturesOf = ({ sockets = [] }: Belly) =>
  sockets.map(({ cell, part }) => `${cell.join('')}${part}`).join('.');
/** The hole in the belly, from its upper left corner. */
export const makeHole = (kit: Kit, belly: Belly): Mesh =>
  kit.bake(`hole ${keyOf(belly.cells)} ${picturesOf(belly)} ${!!belly.mirror}`, () => {
    const { cells, sockets = [] } = belly;
    const root = new Group();
    const flat = (inset: number, round: number, color: string, z: number) => {
      const mesh = new Mesh(new ShapeGeometry(shapesOf(cells, inset, round), 4), kit.mat(color));
      mesh.position.z = z;
      root.add(mesh);
    };
    flat(-0.08, 0.24, HOLE_EDGE, 0.01);
    flat(0, 0.2, HOLE, 0.015);
    for (const [x, y] of cells)
      for (const [size, color, z] of [
        [0.82, HOLE_LINE, 0.02],
        [0.75, HOLE, 0.025],
      ] as const) {
        const mesh = new Mesh(new ShapeGeometry(roundRect(size, size, 0.13), 3), kit.mat(color));
        mesh.position.set(x + 0.5, -y - 0.5, z);
        root.add(mesh);
      }
    // The picture of who goes there, on a card of its own.
    for (const {
      cell: [x, y],
      part,
    } of sockets) {
      const picture = poseCells(part, STRAIGHT);
      const { width, height } = extentOf(picture);
      const size = PICTURE_SIZE / Math.max(width, height);
      const card = new Mesh(new ShapeGeometry(roundRect(0.8, 0.8, 0.13), 3), kit.mat(PICTURE));
      card.position.set(x + 0.5, -y - 0.5, 0.03);
      root.add(card);
      for (const [inset, color, z] of [
        [-0.09, INK, 0.035],
        [0, PART_COLORS[part], 0.04],
      ] as const) {
        const mesh = new Mesh(new ShapeGeometry(shapeOf(picture, inset, 0.12), 3), kit.mat(color));
        mesh.scale.set(size, size, 1);
        mesh.position.set(x + 0.5 - (width / 2) * size, -y - 0.5 + (height / 2) * size, z);
        root.add(mesh);
      }
    }
    if (belly.mirror)
      for (let y = 0.2; y < belly.height; y += 0.36) {
        const dash = new Mesh(new ShapeGeometry(roundRect(0.09, 0.22, 0.04), 3), kit.mat(MIRROR));
        dash.position.set(belly.width / 2, -y, 0.03);
        root.add(dash);
      }
    return root;
  });
/** The frame of the lid, and its glass, in the shape of the belly. */
export function makeLid(kit: Kit, cells: readonly Cell[], look: RobotLook, glass: Material) {
  const root = new Group();
  const frame = kit.bake(`lid ${look.name} ${keyOf(cells)}`, () => {
    const narrows = shapesOf(cells, 0.03, 0.18);
    // One ring round every belly, and one round every island in it.
    const rings = shapesOf(cells, -0.17, 0.3).flatMap((wide, n) => {
      const narrow = narrows[n]!;
      return [[wide, narrow], ...wide.holes.map((hole, k) => [narrow.holes[k]!, hole])];
    });
    const root = new Group();
    for (const [outer, inner] of rings) {
      const ring = new Shape(outer!.getPoints(4));
      ring.holes = [new Path(inner!.getPoints(4))];
      root.add(new Mesh(solid(ring, 0.12, 0.03), kit.mat(look.accent)));
    }
    return root;
  });
  const pane = new Mesh(
    kit.shape(`pane ${keyOf(cells)}`, () => new ShapeGeometry(shapesOf(cells, 0, 0.2), 4)),
    glass,
  );
  pane.position.z = 0.08;
  root.add(frame, pane);
  return root;
}

const FACE: Readonly<Record<RobotLook['head'], number>> = {
  box: 0.66,
  dome: 0.74,
  screen: 0.66,
  pot: 0.66,
  cat: 0.66,
};
/** A whole robot round the middle of its belly, with a face that can sleep and laugh. */
export class RobotModel {
  readonly root = new Group();
  readonly head = new Group();
  readonly arms: readonly [Group, Group];
  readonly feet: Mesh;
  readonly figure: Figure;
  readonly look: RobotLook;
  private readonly asleep = new Group();
  private readonly open = new Group();
  private readonly pupils: Mesh[] = [];
  private readonly tip: Mesh;

  constructor(
    private readonly kit: Kit,
    robot: number,
    width: number,
    height: number,
    size = 1,
  ) {
    this.look = robotLook(robot);
    const k = Math.round(size * 20) / 20;
    this.figure = figureOf(this.look, width, height, k);
    const { body, head, arms, feet, eyes, mouth, tip } = this.figure;
    const key = `${robot} ${width} ${height} ${k}`;
    const limb = (name: string, { x, y, bits }: Limb, z: number, group = new Group()) => {
      group.position.set(x, -y, z);
      group.add(kit.bake(`${name} ${key}`, () => solids(kit, bits)));
      this.root.add(group);
      return group;
    };
    limb('body', body, 0);
    limb('head', head, -0.25, this.head);
    this.arms = [limb('left', arms[0], 0.05), limb('right', arms[1], 0.05)];
    this.feet = kit.bake(`feet ${key}`, () => solids(kit, feet.bits));
    this.feet.position.set(feet.x, -feet.y, -0.5);
    this.root.add(this.feet);

    const z = FACE[this.look.head];
    const ink = this.look.head === 'screen' ? '#bfe9ff' : INK;
    const smile = (width: number, thick: number, x: number, y: number) => {
      const mesh = new Mesh(
        kit.shape(`smile ${width.toFixed(2)} ${thick}`, () =>
          new TorusGeometry(width / 2, thick, 6, 14, Math.PI * 0.72).rotateZ(Math.PI * 1.14),
        ),
        kit.mat(ink),
      );
      mesh.position.set(x, -y + width * 0.2, z);
      return mesh;
    };
    for (const { x, y, r } of eyes) {
      this.asleep.add(smile(r * 2.1, 0.045, x, y));
      const white = kit.blob(kit.mat('#ffffff'), r, r, 0.1, x, -y, z);
      const pupil = kit.blob(kit.mat(INK), r * 0.52, r * 0.52, 0.08, x, -y, z + 0.06);
      this.pupils.push(pupil);
      this.open.add(white, pupil);
      this.open.add(
        kit.blob(kit.mat('#ffffff'), r * 0.2, r * 0.2, 0.05, x - r * 0.2, -y + r * 0.25, z + 0.13),
      );
    }
    this.asleep.add(smile(mouth.w * 0.5, 0.035, mouth.x, mouth.y));
    const laugh = new Mesh(
      kit.shape(`laugh ${mouth.w.toFixed(2)}`, () => {
        const shape = new Shape();
        const half = mouth.w / 2;
        shape.moveTo(-half, 0.05);
        shape.quadraticCurveTo(0, -mouth.w * 0.8, half, 0.05);
        shape.closePath();
        return solid(shape, 0.06, 0.02);
      }),
      kit.mat('#c23a55'),
    );
    laugh.position.set(mouth.x, -mouth.y, z);
    this.open.add(laugh);
    this.tip = kit.blob(kit.mat(this.look.dark), 0.17, 0.17, 0.17, tip.x, -tip.y, 0.05);
    this.head.add(this.asleep, this.open, this.tip);
    this.wake(false);
  }

  wake(awake: boolean) {
    this.open.visible = awake;
    this.asleep.visible = !awake;
    this.tip.material = awake
      ? this.kit.mat('#ffe680', { emissive: '#ffc72e', emissiveIntensity: 0.8 })
      : this.kit.mat(this.look.dark);
  }
  /** Where it looks, from -1 to 1. */
  gaze(x: number, y: number) {
    this.pupils.forEach((pupil, n) => {
      const { x: ex, y: ey, r } = this.figure.eyes[n]!;
      pupil.position.x = ex + x * r * 0.35;
      pupil.position.y = -ey + y * r * 0.35;
    });
  }
}

// ---- The workshop ------------------------------------------------------------------------------------------

/** The bench everybody stands on: ten units wide, its edge at the front, its top at zero. */
export const makeBench = (kit: Kit): Mesh =>
  kit.bake('bench', () =>
    solids(kit, [
      { ...PLAIN, color: WOOD.base, y: 1, w: 10, h: 2, deep: 2, z: -2 },
      { ...PLAIN, color: WOOD.light, y: 0.07, w: 10, h: 0.14, deep: 2.1, z: -2 },
      { ...PLAIN, color: WOOD.dark, y: 0.5, w: 10, h: 0.05, deep: 0.02, z: 0 },
      { ...PLAIN, color: WOOD.dark, y: 0.95, w: 10, h: 0.05, deep: 0.02, z: 0 },
    ]),
  );
const PLAIN = { kind: 'box', x: 0, y: 0, w: 1, h: 1, r: 0.01, turn: 0, z: 0, deep: 0.1 } as const;
const bit = (
  kind: Bit['kind'],
  color: string,
  [x, y, w, h]: readonly [number, number, number, number],
  r = 0.06,
  more: Partial<Bit> = {},
): Bit => ({ ...PLAIN, kind, color, x, y, w, h, r, ...more });

/** What hangs on the wall: tools on the one side, a shelf with jars on the other. */
export const makeTools = (kit: Kit): Mesh =>
  kit.bake('tools', () =>
    solids(kit, [
      bit('box', WALL.dark, [0, 0, 2.6, 2.5], 0.14),
      bit('box', WALL.light, [0, 0, 2.4, 2.3], 0.1, { z: 0.02 }),
      ...[-0.9, -0.3, 0.3, 0.9].flatMap((x) =>
        [-0.9, 0, 0.9].map((y) => bit('ball', WALL.dark, [x, y, 0.09, 0.09], 0, { z: 0.05 })),
      ),
      // A spanner, a hammer and a screwdriver.
      bit('line', '#dfe3ee', [-0.8, -0.5, -0.8, 0.75], 0.17, { z: 0.15 }),
      bit('ball', '#dfe3ee', [-0.8, -0.66, 0.5, 0.5], 0, { z: 0.15 }),
      bit('box', WALL.light, [-0.8, -0.82, 0.2, 0.36], 0.04, { z: 0.2 }),
      bit('line', WOOD.base, [0, -0.5, 0, 0.8], 0.15, { z: 0.15 }),
      bit('box', '#8b8fa8', [0, -0.62, 0.82, 0.32], 0.08, { z: 0.15, deep: 0.2 }),
      bit('line', '#dfe3ee', [0.8, 0, 0.8, 0.75], 0.09, { z: 0.15 }),
      bit('box', '#f06a6a', [0.8, -0.42, 0.28, 0.85], 0.12, { z: 0.15 }),
    ]),
  );
export const makeShelf = (kit: Kit): Mesh =>
  kit.bake('shelf', () =>
    solids(kit, [
      ...[-0.1, 1.3].map((y) =>
        bit('box', WOOD.base, [0, y, 2.7, 0.16], 0.04, { deep: 0.6, z: -0.2 }),
      ),
      ...(
        [
          [-0.9, '#ff9a4d'],
          [-0.15, '#6cc6ff'],
          [0.6, '#a9cf55'],
        ] as const
      ).flatMap(([x, color]) => [
        bit('box', '#e8f7f5', [x, -0.5, 0.6, 0.62], 0.12, { deep: 0.2 }),
        bit('box', color, [x, -0.4, 0.5, 0.4], 0.08, { deep: 0.06, z: 0.18 }),
        bit('box', '#c9553c', [x, -0.84, 0.5, 0.14], 0.05, { deep: 0.24 }),
      ]),
      ...[0, 45, 90, 135].map((turn) =>
        bit('box', '#ffd257', [-0.72, 0.72, 0.94, 0.24], 0.03, { turn }),
      ),
      bit('ball', '#ffd257', [-0.72, 0.72, 0.72, 0.72], 0),
      bit('ball', WALL.dark, [-0.72, 0.72, 0.26, 0.26], 0, { z: 0.05 }),
      bit('box', '#b69aff', [0.45, 0.88, 1.1, 0.62], 0.08, { deep: 0.3 }),
      bit('box', '#ffffff', [0.45, 0.88, 0.62, 0.24], 0.04, { deep: 0.02, z: 0.3 }),
    ]),
  );
/** How bright the lamp's cone is. */
export const BEAM = 0.13;
/** The lamp over the bench, hanging from above; its light is a soft cone. */
export function makeLamp(kit: Kit) {
  const root = new Group();
  root.add(
    kit.bake('lamp', () =>
      solids(kit, [
        bit('line', INK, [0, -6, 0, -0.2], 0.06),
        bit('box', '#f0506a', [0, 0, 0.7, 0.34], 0.12, { deep: 0.4 }),
        bit('box', '#f0506a', [0, 0.28, 1.7, 0.34], 0.16, { deep: 0.6 }),
        bit('ball', '#fff3b8', [0, 0.5, 0.7, 0.4], 0, { deep: 0.3 }),
      ]),
    ),
  );
  const cone = new Shape();
  cone.moveTo(-0.6, -0.5);
  cone.lineTo(0.6, -0.5);
  cone.lineTo(4.6, -11);
  cone.lineTo(-4.6, -11);
  cone.closePath();
  const beam = new Mesh(
    new ShapeGeometry(cone),
    new MeshBasicMaterial({
      color: '#fff3c0',
      transparent: true,
      opacity: BEAM,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  beam.position.z = -3;
  root.add(beam);
  return { root, beam };
}

/** The alarm clock: when its hand is up, the robot hiccups. */
export function makeClock(kit: Kit) {
  const root = new Group();
  root.add(
    kit.bake('clock', () =>
      solids(kit, [
        bit('line', '#a3273c', [-0.42, 0.62, -0.62, 0.92], 0.16),
        bit('line', '#a3273c', [0.42, 0.62, 0.62, 0.92], 0.16),
        bit('ball', '#ffd257', [-0.5, -0.78, 0.66, 0.5], 0, { turn: -36, deep: 0.3 }),
        bit('ball', '#ffd257', [0.5, -0.78, 0.66, 0.5], 0, { turn: 36, deep: 0.3 }),
        bit('line', '#a3273c', [0, -0.8, 0, -1.04], 0.1),
        bit('ball', '#f0506a', [0, 0, 1.8, 1.8], 0, { deep: 0.36 }),
        bit('ball', '#fff8e8', [0, 0, 1.44, 1.44], 0, { deep: 0.36, z: 0.06 }),
        ...[0, 90, 180, 270].map((a) =>
          bit('ball', INK, [Math.sin(a * DEG) * 0.56, Math.cos(a * DEG) * 0.56, 0.12, 0.12], 0, {
            z: 0.28,
          }),
        ),
      ]),
    ),
  );
  const hand = new Group();
  hand.add(
    kit.bake('hand', () =>
      solids(kit, [bit('line', '#e0405a', [0, 0, 0, -0.5], 0.09, { z: 0.36 })]),
    ),
  );
  root.add(hand);
  return { root, hand };
}

/** A soft square of light over a square of the belly. */
export const makeGlow = (color: string) =>
  new Mesh(
    new PlaneGeometry(1, 1),
    new MeshBasicMaterial({ color, transparent: true, opacity: 0.6, toneMapped: false }),
  );
