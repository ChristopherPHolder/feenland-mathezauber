import {
  Box3,
  type BufferGeometry,
  Group,
  type Mesh,
  type Object3D,
  Shape,
  SphereGeometry,
  Vector3,
} from 'three';
import type { Kit } from './toy-kit';
import { box, hoop, put, slab, starShape, tube, turned } from './toy-shapes';

/*
 * Toy things that more than one game shows, and the small helpers every toy is built with. Each
 * `Build` makes its own geometry, so call it inside `kit.bake`.
 */

/** A thing's colours: the main one, a darker one for seams, a pale one for details. */
export interface Paint {
  readonly main: string;
  readonly dark: string;
  readonly pale: string;
}

export const TOY = {
  wood: '#b9783f',
  dark: '#3b3247',
  gold: '#ffc94a',
  goldDeep: '#d99518',
  white: '#fffaf2',
} as const;
const { wood: WOOD, dark: DARK, gold: GOLD, white: WHITE } = TOY;

export type Build = (kit: Kit, paint: Paint) => Object3D;

export function group(...parts: readonly Object3D[]): Group {
  const g = new Group();
  if (parts.length) g.add(...parts);
  return g;
}

export function turn<T extends Object3D>(object: T, x: number, y = 0, z = 0): T {
  object.rotation.set(x, y, z);
  return object;
}

export function moved<T extends Object3D>(object: T, x: number, y: number, z = 0): T {
  object.position.set(x, y, z);
  return object;
}

const boot = (kit: Kit, paint: Paint) => {
  const main = kit.mat(paint.main);
  return group(
    kit.can(main, 0.17, 0.42, 0, 0.42, -0.06),
    kit.blob(main, 0.18, 0.17, 0.27, 0, 0.17, 0.06),
    kit.blob(kit.mat(paint.dark), 0.2, 0.05, 0.31, 0, 0.05, 0.05),
    kit.can(kit.mat(paint.dark), 0.17, 0.09, 0, 0.055, -0.07),
    turn(moved(hoop(kit.mat(paint.pale), 0.165, 0.045), 0, 0.62, -0.06), Math.PI / 2),
    box(kit.mat(GOLD), 0.1, 0.09, 0.04, [0, 0.4, 0.12], 0.02),
  );
};

const sock = (kit: Kit, paint: Paint) => {
  const main = kit.mat(paint.main, { roughness: 0.95 });
  const pale = kit.mat(paint.pale, { roughness: 0.95 });
  const dark = kit.mat(paint.dark, { roughness: 0.95 });
  return group(
    box(main, 0.27, 0.5, 0.2, [0, 0.42, 0], 0.09),
    kit.blob(main, 0.25, 0.135, 0.115, 0.13, 0.145, 0),
    kit.blob(dark, 0.12, 0.128, 0.122, 0.3, 0.14, 0),
    kit.blob(dark, 0.13, 0.12, 0.112, -0.03, 0.13, 0),
    box(pale, 0.3, 0.11, 0.23, [0, 0.67, 0], 0.05),
    box(pale, 0.28, 0.06, 0.212, [0, 0.52, 0], 0.03),
    box(pale, 0.28, 0.06, 0.212, [0, 0.4, 0], 0.03),
  );
};

/** In the shape a five-year-old would draw it: one clear silhouette facing the front. */
export const TOY_THINGS = {
  shirt: (kit, paint) => {
    const shape = new Shape();
    shape.moveTo(-0.28, 0);
    shape.lineTo(0.28, 0);
    shape.lineTo(0.29, 0.5);
    shape.lineTo(0.42, 0.42);
    shape.lineTo(0.56, 0.62);
    shape.lineTo(0.3, 0.86);
    shape.lineTo(0.15, 0.9);
    shape.quadraticCurveTo(0, 0.74, -0.15, 0.9);
    shape.lineTo(-0.3, 0.86);
    shape.lineTo(-0.56, 0.62);
    shape.lineTo(-0.42, 0.42);
    shape.lineTo(-0.29, 0.5);
    shape.closePath();
    return group(
      slab(kit.mat(paint.main, { roughness: 0.95 }), shape, 0.2, 0.07),
      slab(kit.mat(paint.pale), starShape(0.17), 0.06, 0.02, [0, 0.42, 0.09]),
      tube(
        kit.mat(paint.dark),
        [
          [-0.15, 0.87, 0.05],
          [-0.08, 0.81, 0.09],
          [0, 0.79, 0.1],
          [0.08, 0.81, 0.09],
          [0.15, 0.87, 0.05],
        ],
        0.025,
      ),
    );
  },
  ball: (kit, paint) => {
    const g = new Group();
    const colors = [paint.main, paint.pale, paint.main, paint.pale, paint.main, paint.pale];
    colors.forEach((color, index) => {
      const span = (Math.PI * 2) / colors.length;
      g.add(
        put(
          new SphereGeometry(0.5, 10, 22, index * span, span),
          kit.mat(color, { roughness: 0.4 }),
        ),
      );
    });
    for (const y of [-0.485, 0.485])
      g.add(kit.blob(kit.mat(paint.dark), 0.11, 0.03, 0.11, 0, y, 0));
    return group(moved(turn(g, 0.55, 0.3, -0.35), 0, 0.5));
  },
  torch: (kit) => {
    const g = group(
      kit.can(kit.mat('#ffb52e', { roughness: 0.45 }), 0.13, 0.6, 0, 0.3, 0),
      kit.can(kit.mat(DARK), 0.135, 0.09, 0, 0.05, 0),
      kit.can(kit.mat(DARK), 0.135, 0.05, 0, 0.55, 0),
      turned(kit.mat('#ff7a3d', { roughness: 0.45 }), [
        [0.12, 0.56],
        [0.15, 0.62],
        [0.26, 0.8],
        [0.27, 0.9],
        [0.22, 0.9],
      ]),
      kit.blob(kit.mat('#fff6b0', { roughness: 0.1 }), 0.225, 0.06, 0.225, 0, 0.88, 0),
      box(kit.mat('#ff5f57'), 0.09, 0.14, 0.06, [0, 0.36, 0.12], 0.03),
    );
    return turn(g, 0.62, 0, -0.62);
  },
  boots: (kit, paint) =>
    group(
      moved(turn(boot(kit, paint), 0, 0.6), -0.25, 0, 0),
      moved(turn(boot(kit, paint), 0, 0.6), 0.25, 0, 0.06),
    ),
  scarf: (kit, paint) => {
    const main = kit.mat(paint.main, { roughness: 0.95 });
    const pale = kit.mat(paint.pale, { roughness: 0.95 });
    const loop = hoop(main, 0.25, 0.115, [0, 0.8, 0]);
    loop.scale.set(1.15, 0.66, 1);
    const tail = (length: number, x: number, z: number, lean: number) => {
      const t = group(box(main, 0.24, length, 0.1, [0, -length / 2, 0], 0.045));
      for (const share of [0.62, 0.8])
        t.add(box(pale, 0.246, 0.07, 0.108, [0, -length * share, 0], 0.03));
      for (const at of [-0.08, 0, 0.08])
        t.add(kit.blob(pale, 0.032, 0.06, 0.035, at, -length - 0.02, 0));
      return moved(turn(t, 0, 0, lean), x, 0.72, z);
    };
    return group(
      loop,
      kit.blob(kit.mat(paint.dark, { roughness: 0.95 }), 0.15, 0.13, 0.13, -0.02, 0.63, 0.08),
      tail(0.6, -0.08, 0.06, -0.14),
      tail(0.5, 0.1, 0.02, 0.24),
    );
  },
  hat: (kit, paint) => {
    const wool = kit.mat(paint.main, { roughness: 0.98 });
    const pale = kit.mat(paint.pale, { roughness: 0.98 });
    const dome = put(kit.hemisphere, wool, [0, 0.2, 0]);
    dome.scale.set(0.42, 0.5, 0.4);
    const g = group(dome, turn(moved(hoop(pale, 0.4, 0.1), 0, 0.14), Math.PI / 2));
    const stripe = turn(moved(hoop(pale, 0.375, 0.035), 0, 0.42, 0), Math.PI / 2);
    stripe.scale.z = 1.2;
    g.add(stripe);
    for (let index = 0; index < 14; index++) {
      const a = (index / 14) * Math.PI * 2;
      g.add(kit.blob(pale, 0.02, 0.066, 0.03, Math.sin(a) * 0.485, 0.14, Math.cos(a) * 0.485));
    }
    // The bobble: a clump of small tufts.
    for (const [x, y, z] of [
      [0, 0.8, 0],
      [0.08, 0.77, 0.05],
      [-0.08, 0.78, 0.05],
      [0.03, 0.86, 0.03],
      [-0.04, 0.84, -0.04],
      [0, 0.74, 0.09],
    ])
      g.add(kit.blob(kit.mat(paint.dark, { roughness: 1 }), 0.1, 0.1, 0.1, x, y, z));
    return g;
  },
  apple: (kit) =>
    group(
      turned(
        kit.mat('#e2483f', { roughness: 0.32 }),
        [
          [0, 0.05],
          [0.12, 0.0],
          [0.3, 0.08],
          [0.43, 0.32],
          [0.44, 0.52],
          [0.35, 0.72],
          [0.19, 0.78],
          [0.05, 0.71],
          [0, 0.68],
        ],
        true,
      ),
      tube(
        kit.mat('#7a4a2b'),
        [
          [0, 0.68, 0],
          [0.02, 0.82, 0],
          [0.07, 0.94, 0],
        ],
        0.03,
      ),
      turn(kit.blob(kit.mat('#4fae5a'), 0.17, 0.075, 0.03, 0.22, 0.89, 0.02), 0, 0.2, 0.35),
      turn(
        kit.blob(kit.mat('#ffb0a6', { roughness: 0.2 }), 0.05, 0.12, 0.02, -0.25, 0.52, 0.345),
        0,
        -0.6,
        0.25,
      ),
    ),
  guitar: (kit) => {
    const facing = (mesh: Mesh) => turn(mesh, Math.PI / 2);
    const wood = kit.mat('#e08a3c', { roughness: 0.4 });
    const g = group(
      kit.blob(wood, 0.31, 0.29, 0.09, 0, 0.29, 0),
      kit.blob(wood, 0.23, 0.22, 0.09, 0, 0.6, 0),
      kit.blob(kit.mat('#f7bf6a', { roughness: 0.4 }), 0.26, 0.24, 0.02, 0, 0.29, 0.078),
      kit.blob(kit.mat('#f7bf6a', { roughness: 0.4 }), 0.185, 0.175, 0.02, 0, 0.6, 0.078),
      facing(kit.can(kit.mat(DARK), 0.095, 0.02, 0, 0.47, 0.1)),
      hoop(kit.mat('#7a4a2b'), 0.1, 0.018, [0, 0.47, 0.108]),
      box(kit.mat('#7a4a2b'), 0.24, 0.05, 0.04, [0, 0.2, 0.11], 0.015),
      box(kit.mat('#7a4a2b'), 0.1, 0.62, 0.06, [0, 0.98, 0.07], 0.02),
      box(kit.mat('#5a3418'), 0.17, 0.2, 0.06, [0, 1.34, 0.06], 0.03),
    );
    for (const x of [-0.027, 0, 0.027])
      g.add(
        kit.rod(kit.mat(WHITE), new Vector3(x, 0.2, 0.132), new Vector3(x, 1.28, 0.108), 0.006),
      );
    for (const side of [-1, 1])
      for (const y of [1.29, 1.38])
        g.add(kit.blob(kit.mat(GOLD), 0.032, 0.026, 0.026, side * 0.11, y, 0.06));
    return turn(g, 0, 0.18, -0.42);
  },
  banana: (kit) => {
    const skin = kit.mat('#ffd93f', { roughness: 0.5 });
    const g = new Group();
    for (const [spread, z] of [
      [0, 0.07],
      [0.16, -0.06],
    ] as const) {
      const part = group(
        tube(
          skin,
          [
            [-0.36, 0.78, 0],
            [-0.32, 0.5, 0],
            [-0.14, 0.24, 0],
            [0.14, 0.14, 0],
            [0.42, 0.22, 0],
          ],
          (share) => 0.05 + 0.1 * Math.sin(Math.PI * Math.min(1, share * 1.02)) ** 0.7,
        ),
        kit.blob(kit.mat('#7a5a22'), 0.05, 0.05, 0.05, 0.43, 0.225, 0),
        kit.rod(
          kit.mat('#b99a2e'),
          new Vector3(-0.36, 0.74, 0),
          new Vector3(-0.38, 0.92, 0),
          0.05,
          0.04,
        ),
      );
      g.add(moved(turn(part, 0, spread, spread * 0.9), 0, 0, z));
    }
    return g;
  },
  drum: (kit) => {
    const red = kit.mat('#e2483f', { roughness: 0.5 });
    const g = group(
      kit.can(red, 0.4, 0.44, 0, 0.28, 0),
      kit.can(kit.mat(GOLD), 0.42, 0.07, 0, 0.08, 0),
      kit.can(kit.mat(GOLD), 0.42, 0.07, 0, 0.5, 0),
      kit.can(kit.mat(WHITE), 0.38, 0.03, 0, 0.54, 0),
    );
    for (let index = 0; index < 12; index++) {
      const a = (index / 12) * Math.PI * 2;
      const b = ((index + 1) / 12) * Math.PI * 2;
      const [low, high] = index % 2 ? [0.12, 0.46] : [0.46, 0.12];
      g.add(
        kit.rod(
          kit.mat(WHITE),
          new Vector3(Math.sin(a) * 0.405, low, Math.cos(a) * 0.405),
          new Vector3(Math.sin(b) * 0.405, high, Math.cos(b) * 0.405),
          0.016,
        ),
      );
    }
    for (const side of [-1, 1])
      g.add(
        kit.rod(
          kit.mat('#d99a56'),
          new Vector3(side * 0.05, 0.6, 0.12),
          new Vector3(side * 0.46, 0.84, -0.05),
          0.028,
        ),
        kit.blob(kit.mat(WOOD), 0.055, 0.055, 0.055, side * 0.04, 0.6, 0.125),
      );
    return turn(g, 0.2);
  },
  socks: (kit, paint) =>
    group(
      moved(turn(sock(kit, paint), 0, 0.35, 0.05), -0.33, 0, -0.04),
      moved(turn(sock(kit, paint), 0, 0.35, -0.03), 0.2, 0, 0.08),
    ),
} as const satisfies Readonly<Record<string, Build>>;

/** Scales a model to fit one unit and stands it on the ground, its middle over the origin. */
export function fitted(model: Object3D): Group {
  model.updateMatrixWorld(true);
  const bounds = new Box3().setFromObject(model, true);
  const size = bounds.getSize(new Vector3());
  const centre = bounds.getCenter(new Vector3());
  const scale = 1 / Math.max(size.x, size.y);
  const inner = group(model);
  inner.position.set(-centre.x * scale, -bounds.min.y * scale, -centre.z * scale);
  inner.scale.setScalar(scale);
  return group(inner);
}

/** The height of a thing's middle, for turning it round itself. */
export function middleOf(mesh: Mesh): number {
  const geometry = mesh.geometry as BufferGeometry;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  return (min.y + max.y) / 2;
}
