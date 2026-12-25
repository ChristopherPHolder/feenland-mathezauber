import { type Mesh, type Object3D, Shape } from 'three';
import type { Kit } from '../../shared/three/toy-kit';
import { box, hoop, outline, slab, tube, turned } from '../../shared/three/toy-shapes';
import {
  type Build,
  fitted,
  group,
  moved,
  type Paint,
  TOY,
  TOY_THINGS,
  turn,
} from '../../shared/three/toy-things';
import { at } from '../../shared/three/toy-animals';
import { ANIMALS, FOOD, leafShape, PAINT } from './picky-animals';
import type { ThingId } from './picky-things';

export { Kit } from '../../shared/three/toy-kit';
export { middleOf } from '../../shared/three/toy-things';

const { dark: DARK, gold: GOLD, goldDeep: GOLD_DEEP, white: WHITE, wood: WOOD } = TOY;
const GLASS = '#bfe6ff';
const facing = <T extends Object3D>(mesh: T) => turn(mesh, Math.PI / 2);

/** A wheel seen from the side. */
const wheel = (
  kit: Kit,
  radius: number,
  x: number,
  z: number,
  wide = 0.11,
  hub: string = '#f4e3c0',
) =>
  group(
    facing(kit.can(kit.mat(PAINT.tyre), radius, wide, x, radius, z)),
    facing(kit.can(kit.mat(hub), radius * 0.52, wide + 0.02, x, radius, z)),
    facing(kit.can(kit.mat(PAINT.tyre), radius * 0.16, wide + 0.03, x, radius, z)),
  );
/** A thin wheel with spokes. */
const spoked = (kit: Kit, radius: number, x: number) => {
  const g = group(
    hoop(kit.mat(PAINT.tyre), radius, 0.035, [x, radius + 0.035, 0]),
    kit.blob(kit.mat(DARK), 0.04, 0.04, 0.05, x, radius + 0.035, 0),
  );
  for (let n = 0; n < 4; n++) {
    const a = (n * Math.PI) / 4;
    const [dx, dy] = [Math.cos(a) * radius, Math.sin(a) * radius];
    g.add(
      kit.rod(
        kit.mat('#b8bfcc'),
        at(x - dx, radius + 0.035 - dy),
        at(x + dx, radius + 0.035 + dy),
        0.009,
      ),
    );
  }
  return g;
};

const paint = (main: string, dark: string, pale: string): Paint => ({ main, dark, pale });
const NONE = paint(PAINT.red, PAINT.redDark, WHITE);
/** The colours of what the shared toys leave open. */
const PAINTS: Partial<Record<ThingId, Paint>> = {
  shirt: paint(PAINT.green, PAINT.greenDark, '#e3f7cf'),
  boots: paint(PAINT.yellow, PAINT.yellowDark, '#fff4c4'),
  hat: paint('#8a5fc7', '#5f3d97', '#fdf0ff'),
  socks: paint(PAINT.blue, PAINT.blueDark, '#d6e6ff'),
  beachball: paint('#ff7fa8', '#c94a78', '#fffaf0'),
};

const { ball, ...SHARED } = TOY_THINGS;

const BUILD: Readonly<Record<ThingId, Build>> = {
  ...ANIMALS,
  ...FOOD,
  ...SHARED,
  beachball: ball,

  // ---- On wheels --------------------------------------------------------------------------------
  firetruck: (kit) => {
    const red = kit.mat(PAINT.red, { roughness: 0.4 });
    const g = group(
      box(red, 0.74, 0.34, 0.36, [0.14, 0.36, 0], 0.05),
      box(red, 0.36, 0.48, 0.37, [-0.36, 0.43, 0], 0.07),
      box(kit.mat(GLASS, { roughness: 0.15 }), 0.2, 0.18, 0.02, [-0.38, 0.52, 0.185], 0.03),
      box(kit.mat(WHITE), 1.06, 0.06, 0.375, [-0.01, 0.3, 0], 0.02),
      box(kit.mat('#4a8fff', { roughness: 0.2 }), 0.13, 0.09, 0.13, [-0.36, 0.71, 0], 0.035),
      kit.blob(kit.mat('#fff3b0'), 0.035, 0.045, 0.045, -0.545, 0.3, 0.12),
      wheel(kit, 0.15, -0.33, 0.15),
      wheel(kit, 0.15, 0.3, 0.15),
    );
    const ladder = group(
      ...[-1, 1].map((side) =>
        box(kit.mat(PAINT.steel), 0.86, 0.035, 0.035, [0, side * 0.065, 0], 0.01),
      ),
      ...[-3, -2, -1, 0, 1, 2, 3].map((n) =>
        box(kit.mat(PAINT.steel), 0.03, 0.13, 0.03, [n * 0.12, 0, 0], 0.01),
      ),
    );
    g.add(moved(turn(ladder, 0, 0, 0.16), 0.13, 0.68, 0.1));
    for (const x of [0, 0.22, 0.42])
      g.add(box(kit.mat(PAINT.redDark), 0.17, 0.12, 0.02, [x - 0.02, 0.44, 0.18], 0.02));
    return turn(g, 0.08, 0.22);
  },
  bus: (kit) => {
    const yellow = kit.mat(PAINT.yellow, { roughness: 0.4 });
    const glass = kit.mat(GLASS, { roughness: 0.15 });
    const g = group(
      box(yellow, 1.1, 0.5, 0.4, [0, 0.42, 0], 0.09),
      box(kit.mat('#fff4c4'), 1, 0.06, 0.36, [0, 0.68, 0], 0.03),
      box(kit.mat(PAINT.yellowDark), 1.11, 0.05, 0.405, [0, 0.3, 0], 0.02),
      wheel(kit, 0.13, -0.31, 0.17),
      wheel(kit, 0.13, 0.31, 0.17),
      kit.blob(kit.mat(WHITE), 0.02, 0.045, 0.045, -0.55, 0.26, 0.12),
    );
    for (const x of [-0.4, -0.16, 0.08]) g.add(box(glass, 0.19, 0.2, 0.02, [x, 0.5, 0.2], 0.035));
    g.add(box(glass, 0.18, 0.36, 0.02, [0.35, 0.42, 0.2], 0.03));
    g.add(box(yellow, 0.02, 0.36, 0.03, [0.35, 0.42, 0.205], 0.008));
    return turn(g, 0.08, 0.22);
  },
  tractor: (kit) => {
    const green = kit.mat(PAINT.green, { roughness: 0.4 });
    const roof = kit.mat(PAINT.greenDark);
    return turn(
      group(
        box(green, 0.56, 0.28, 0.28, [-0.24, 0.42, 0], 0.06),
        box(green, 0.34, 0.22, 0.32, [0.2, 0.38, 0], 0.04),
        box(roof, 0.46, 0.06, 0.4, [0.2, 0.93, 0], 0.03),
        ...[0.04, 0.37].map((x) => box(roof, 0.035, 0.42, 0.3, [x, 0.7, 0], 0.015)),
        box(kit.mat(GLASS, { roughness: 0.15 }), 0.3, 0.32, 0.24, [0.2, 0.68, 0], 0.03),
        kit.can(kit.mat(PAINT.tyre), 0.03, 0.26, -0.33, 0.66, 0.02),
        kit.blob(kit.mat('#d9dde6'), 0.06, 0.05, 0.05, -0.28, 0.84, 0.02),
        kit.blob(kit.mat(WHITE), 0.02, 0.05, 0.05, -0.52, 0.45, 0.07),
        wheel(kit, 0.29, 0.26, 0.2, 0.15, '#ffd34d'),
        wheel(kit, 0.17, -0.34, 0.18, 0.12, '#ffd34d'),
      ),
      0.06,
      0.2,
    );
  },
  bike: (kit) => {
    const blue = kit.mat(PAINT.blue, { roughness: 0.35 });
    const y = 0.265;
    const [back, front, pedal, seat, head] = [
      at(-0.4, y),
      at(0.42, y),
      at(-0.06, y - 0.02),
      at(-0.18, 0.64),
      at(0.27, 0.68),
    ] as const;
    return group(
      spoked(kit, 0.23, -0.4),
      spoked(kit, 0.23, 0.42),
      kit.rod(blue, back, pedal, 0.032),
      kit.rod(blue, back, seat, 0.03),
      kit.rod(blue, pedal, seat, 0.036),
      kit.rod(blue, pedal, head, 0.036),
      kit.rod(blue, seat, head, 0.036),
      kit.rod(blue, head, front, 0.034),
      kit.rod(kit.mat(PAINT.steel), head, at(0.24, 0.82), 0.024),
      tube(
        kit.mat(DARK),
        [
          [0.36, 0.86, 0.12],
          [0.24, 0.83, 0.06],
          [0.2, 0.83, 0],
          [0.24, 0.83, -0.06],
        ],
        0.03,
      ),
      kit.blob(kit.mat(DARK), 0.13, 0.04, 0.07, -0.2, 0.71, 0),
      kit.rod(kit.mat(DARK), at(-0.06, y), at(0.02, y - 0.12, 0.08), 0.02),
      box(kit.mat(DARK), 0.12, 0.03, 0.09, [0.02, y - 0.13, 0.1], 0.012),
    );
  },
  scooter: (kit) => {
    const pink = kit.mat('#ff6fa3', { roughness: 0.35 });
    return group(
      wheel(kit, 0.12, -0.36, 0, 0.09, WHITE),
      wheel(kit, 0.12, 0.38, 0, 0.09, WHITE),
      box(pink, 0.68, 0.06, 0.18, [0, 0.17, 0], 0.03),
      kit.rod(pink, at(0.36, 0.16), at(0.24, 0.9), 0.036),
      kit.rod(kit.mat(PAINT.steel), at(0.25, 0.84), at(0.23, 0.98), 0.028),
      kit.rod(kit.mat(PAINT.steel), at(0.1, 0.98, 0.14), at(0.36, 0.98, -0.1), 0.028),
      kit.blob(kit.mat('#7d4fc4'), 0.055, 0.045, 0.07, 0.1, 0.98, 0.14),
      kit.blob(kit.mat('#7d4fc4'), 0.055, 0.045, 0.07, 0.36, 0.98, -0.1),
    );
  },
  train: (kit) => {
    const body = kit.mat('#7d4fc4', { roughness: 0.4 });
    const dark = kit.mat('#553089');
    const gold = kit.mat(GOLD, { roughness: 0.35 });
    const g = group(
      turn(kit.can(body, 0.2, 0.6, -0.2, 0.46, 0), 0, 0, Math.PI / 2),
      turn(kit.can(gold, 0.205, 0.05, -0.49, 0.46, 0), 0, 0, Math.PI / 2),
      kit.blob(kit.mat('#fff3b0'), 0.03, 0.08, 0.08, -0.52, 0.52, 0.02),
      box(body, 0.36, 0.52, 0.42, [0.28, 0.53, 0], 0.05),
      box(dark, 0.48, 0.07, 0.5, [0.28, 0.82, 0], 0.03),
      box(kit.mat(GLASS, { roughness: 0.15 }), 0.18, 0.18, 0.02, [0.29, 0.62, 0.21], 0.03),
      box(dark, 1, 0.09, 0.36, [-0.02, 0.24, 0], 0.03),
      turned(dark, [
        [0.06, 0.62],
        [0.06, 0.78],
        [0.11, 0.9],
        [0.08, 0.91],
      ]),
      kit.blob(gold, 0.07, 0.08, 0.07, -0.08, 0.68, 0),
      wheel(kit, 0.17, 0.28, 0.17, 0.08, GOLD),
      wheel(kit, 0.12, -0.08, 0.17, 0.08, GOLD),
      wheel(kit, 0.12, -0.36, 0.17, 0.08, GOLD),
      kit.blob(kit.mat('#e8ebf2'), 0.1, 0.08, 0.08, 0.05, 1.03, 0),
      kit.blob(kit.mat('#e8ebf2'), 0.13, 0.1, 0.1, 0.2, 1.13, 0),
    );
    // The chimney stands in front.
    g.children[7]!.position.x = -0.36;
    return turn(g, 0.05, 0.2);
  },

  // ---- In the air -------------------------------------------------------------------------------
  plane: (kit) => {
    const white = kit.mat(WHITE, { roughness: 0.35 });
    const trim = kit.mat(PAINT.orange, { roughness: 0.4 });
    const g = group(
      kit.blob(white, 0.56, 0.14, 0.14, 0, 0, 0),
      turn(box(trim, 0.24, 0.035, 0.98, [0.02, -0.02, 0.05], 0.016), 0, 0.25, 0),
      turn(box(trim, 0.13, 0.03, 0.4, [0.46, 0.05, 0], 0.014), 0, 0.25, 0),
      slab(
        trim,
        outline([
          [0.34, 0.06],
          [0.56, 0.06],
          [0.6, 0.34],
          [0.48, 0.34],
        ]),
        0.05,
        0.02,
      ),
      kit.blob(kit.mat('#5b6b8c', { roughness: 0.15 }), 0.09, 0.055, 0.1, -0.38, 0.06, 0.02),
    );
    for (const x of [-0.2, -0.08, 0.04, 0.16])
      g.add(kit.blob(kit.mat('#5b6b8c'), 0.03, 0.035, 0.012, x, 0.045, 0.135));
    return moved(turn(g, 0.55, -0.3, -0.3), 0, 0.5);
  },
  helicopter: (kit) => {
    const body = kit.mat(PAINT.orange, { roughness: 0.4 });
    const dark = kit.mat(DARK);
    return turn(
      group(
        kit.blob(body, 0.32, 0.25, 0.23, -0.16, 0.42, 0),
        kit.blob(kit.mat(GLASS, { roughness: 0.12 }), 0.2, 0.17, 0.2, -0.29, 0.45, 0.05),
        kit.rod(body, at(0.05, 0.46), at(0.56, 0.54), 0.085, 0.035),
        slab(
          kit.mat('#d9620c'),
          outline([
            [0.5, 0.48],
            [0.64, 0.48],
            [0.68, 0.76],
            [0.58, 0.76],
          ]),
          0.045,
          0.018,
        ),
        kit.can(dark, 0.03, 0.16, -0.12, 0.72, 0),
        box(dark, 1.06, 0.028, 0.1, [-0.12, 0.8, 0], 0.012),
        kit.blob(dark, 0.07, 0.04, 0.07, -0.12, 0.81, 0),
        hoop(dark, 0.085, 0.014, [0.62, 0.62, 0.05]),
        ...[-0.12, 0.14].flatMap((z) => [
          kit.rod(dark, at(-0.4, 0.09, z), at(0.12, 0.09, z), 0.024),
          kit.rod(dark, at(-0.28, 0.1, z), at(-0.24, 0.24, z * 0.6), 0.018),
          kit.rod(dark, at(0, 0.1, z), at(-0.04, 0.24, z * 0.6), 0.018),
        ]),
      ),
      0.1,
      0.2,
    );
  },
  kite: (kit) => {
    const half = (points: readonly (readonly [number, number])[], color: string) =>
      slab(kit.mat(color), outline(points), 0.05, 0.01);
    const g = group(
      half(
        [
          [0, 0.1],
          [0.34, 0.62],
          [0, 0.62],
        ],
        '#ff6fa3',
      ),
      half(
        [
          [0, 0.62],
          [0.34, 0.62],
          [0, 1],
        ],
        '#7d4fc4',
      ),
      half(
        [
          [0, 0.1],
          [0, 0.62],
          [-0.34, 0.62],
        ],
        '#7d4fc4',
      ),
      half(
        [
          [-0.34, 0.62],
          [0, 0.62],
          [0, 1],
        ],
        '#ff6fa3',
      ),
      tube(
        kit.mat(DARK),
        [
          [0, 0.1, 0],
          [0.1, -0.04, 0],
          [-0.04, -0.18, 0],
          [0.08, -0.34, 0],
        ],
        0.014,
      ),
    );
    for (const [x, y, lean] of [
      [0.09, -0.02, 0.6],
      [-0.03, -0.18, -0.4],
      [0.07, -0.33, 0.5],
    ] as const)
      for (const side of [-1, 1])
        g.add(
          turn(
            kit.blob(kit.mat('#ffb35c'), 0.065, 0.035, 0.02, x + side * 0.05, y, 0.01),
            0,
            0,
            lean * side,
          ),
        );
    return turn(g, 0, 0, -0.3);
  },
  balloon: (kit) => {
    const g = group(
      box(kit.mat('#b9783f'), 0.24, 0.17, 0.2, [0, 0.1, 0], 0.04),
      box(kit.mat('#8a5526'), 0.27, 0.04, 0.23, [0, 0.19, 0], 0.018),
      ...[-1, 1].map((side) =>
        kit.rod(kit.mat(DARK), at(side * 0.11, 0.19, 0.08), at(side * 0.16, 0.42, 0.1), 0.01),
      ),
    );
    const colors = ['#ff6fa3', '#fff3df', '#7d4fc4', '#fff3df'];
    const stripes = 12;
    for (let n = 0; n < stripes; n++) {
      const panel = turned(
        kit.mat(colors[n % 4]!),
        [
          [0.09, 0.4],
          [0.26, 0.56],
          [0.38, 0.8],
          [0.34, 1.02],
          [0.18, 1.16],
          [0, 1.19],
        ],
        true,
      );
      // Only one slice of the turned shape is this colour.
      const index = panel.geometry.getIndex()!;
      const each = index.count / 32;
      panel.geometry.setDrawRange(0, index.count);
      const from = Math.round((n * 32) / stripes) * each;
      const to = Math.round(((n + 1) * 32) / stripes) * each;
      panel.geometry.setIndex([...index.array.slice(from, to)]);
      g.add(panel);
    }
    return g;
  },

  // ---- In the house -----------------------------------------------------------------------------
  sun: (kit) => {
    const yellow = kit.mat(PAINT.yellow, { roughness: 0.4 });
    const g = group(
      kit.blob(yellow, 0.3, 0.3, 0.12, 0, 0.5, 0),
      ...[-1, 1].flatMap((side) => [
        kit.blob(kit.mat(DARK), 0.03, 0.042, 0.02, side * 0.1, 0.54, 0.115),
        kit.blob(kit.mat('#ff9a5c'), 0.045, 0.03, 0.015, side * 0.17, 0.45, 0.095),
      ]),
      tube(
        kit.mat(DARK),
        [
          [-0.08, 0.45, 0.12],
          [0, 0.4, 0.13],
          [0.08, 0.45, 0.12],
        ],
        0.014,
      ),
    );
    for (let n = 0; n < 10; n++) {
      const a = (n / 10) * Math.PI * 2;
      const ray = slab(
        kit.mat(n % 2 ? '#ffb01f' : PAINT.yellow),
        outline([
          [-0.075, 0.34],
          [0.075, 0.34],
          [0, 0.52],
        ]),
        0.08,
        0.02,
      );
      g.add(moved(turn(ray, 0, 0, a), 0, 0.5));
    }
    return g;
  },
  table: (kit) => {
    const wood = kit.mat(WOOD, { roughness: 0.7 });
    const g = group(box(kit.mat('#cf9152'), 1.04, 0.08, 0.6, [0, 0.62, 0], 0.03));
    for (const x of [-0.42, 0.42])
      for (const z of [-0.2, 0.2]) g.add(box(wood, 0.09, 0.6, 0.09, [x, 0.3, z], 0.03));
    g.add(box(wood, 0.8, 0.09, 0.04, [0, 0.54, 0.22], 0.015));
    return turn(g, 0.32, 0.4);
  },
  chair: (kit) => {
    const wood = kit.mat('#d98f7a', { roughness: 0.7 });
    const deep = kit.mat('#b06a58', { roughness: 0.7 });
    const g = group(
      box(wood, 0.5, 0.08, 0.46, [0, 0.46, 0], 0.03),
      ...[-0.2, 0.2].flatMap((x) => [
        box(deep, 0.07, 0.44, 0.07, [x, 0.22, 0.18], 0.025),
        box(deep, 0.07, 1.06, 0.07, [x, 0.53, -0.19], 0.025),
      ]),
      box(wood, 0.42, 0.12, 0.05, [0, 0.96, -0.19], 0.025),
      box(wood, 0.42, 0.1, 0.05, [0, 0.74, -0.19], 0.025),
    );
    return turn(g, 0.22, 0.5);
  },
  candle: (kit) => {
    const holder = kit.mat('#9a7bd0', { roughness: 0.4 });
    return turn(
      group(
        turned(holder, [
          [0, 0],
          [0.3, 0],
          [0.34, 0.06],
          [0.3, 0.07],
          [0.16, 0.05],
          [0.16, 0.14],
          [0, 0.14],
        ]),
        hoop(holder, 0.08, 0.03, [0.38, 0.12, 0]),
        kit.can(kit.mat('#fff4df', { roughness: 0.6 }), 0.13, 0.5, 0, 0.38, 0),
        kit.blob(kit.mat('#fff4df'), 0.04, 0.09, 0.03, -0.07, 0.56, 0.115),
        kit.can(kit.mat(DARK), 0.014, 0.08, 0, 0.66, 0),
        kit.blob(kit.mat('#ff9a1f', { roughness: 0.9 }), 0.085, 0.17, 0.07, 0, 0.82, 0),
        kit.blob(kit.mat('#ffe27a', { roughness: 0.9 }), 0.05, 0.1, 0.05, 0, 0.785, 0.035),
      ),
      0.15,
    );
  },
  lamp: (kit) => {
    const foot = kit.mat('#5f7fa8', { roughness: 0.4 });
    return turn(
      group(
        turned(foot, [
          [0, 0],
          [0.24, 0],
          [0.24, 0.04],
          [0.05, 0.08],
          [0.09, 0.22],
          [0.12, 0.34],
          [0.04, 0.46],
          [0.03, 0.58],
        ]),
        turned(kit.mat('#ffeec2', { roughness: 0.8 }), [
          [0.42, 0.5],
          [0.24, 0.96],
        ]),
        turn(moved(hoop(kit.mat('#ff9fc0'), 0.42, 0.02), 0, 0.51), Math.PI / 2),
        turn(moved(hoop(kit.mat('#ff9fc0'), 0.24, 0.018), 0, 0.95), Math.PI / 2),
        kit.blob(kit.mat('#fff9dc', { roughness: 0.2 }), 0.12, 0.12, 0.12, 0, 0.55, 0),
        kit.can(kit.mat(GOLD), 0.012, 0.16, 0.16, 0.42, 0.14),
        kit.blob(kit.mat(GOLD), 0.026, 0.026, 0.026, 0.16, 0.34, 0.14),
      ),
      0.08,
    );
  },
  lighthouse: (kit) => {
    const white = kit.mat(WHITE, { roughness: 0.5 });
    const band = kit.mat('#5a8fb8', { roughness: 0.5 });
    const g = group(
      kit.blob(kit.mat('#a59b8f', { roughness: 1 }), 0.36, 0.1, 0.24, 0, 0.05, 0),
      turned(white, [
        [0, 0.06],
        [0.22, 0.06],
        [0.13, 0.82],
        [0, 0.82],
      ]),
      ...[0.24, 0.54].map((y) =>
        turned(band, [
          [0.225 - y * 0.115, y],
          [0.228 - (y + 0.13) * 0.115, y + 0.13],
        ]),
      ),
      kit.can(kit.mat(DARK), 0.19, 0.035, 0, 0.84, 0),
      kit.can(kit.mat('#ffe27a', { roughness: 0.2 }), 0.1, 0.16, 0, 0.93, 0),
      kit.can(kit.mat(DARK), 0.012, 0.16, 0.1, 0.93, 0.02),
      kit.can(kit.mat(DARK), 0.012, 0.16, -0.1, 0.93, 0.02),
      turned(band, [
        [0.15, 1.01],
        [0, 1.15],
      ]),
      box(kit.mat('#7a4a2b'), 0.1, 0.15, 0.04, [0, 0.14, 0.2], 0.03),
    );
    for (const side of [-1, 1])
      g.add(
        slab(
          kit.mat('#ffeeb0', { roughness: 1 }),
          outline([
            [side * 0.13, 0.91],
            [side * 0.13, 0.95],
            [side * 0.52, 1.07],
            [side * 0.52, 0.8],
          ]),
          0.02,
          0.004,
        ),
      );
    return g;
  },

  // ---- What makes music -------------------------------------------------------------------------
  trumpet: (kit) => {
    const gold = kit.mat(GOLD, { roughness: 0.25 });
    const bell = turned(gold, [
      [0.03, 0],
      [0.045, 0.2],
      [0.1, 0.32],
      [0.22, 0.4],
      [0.21, 0.41],
    ]);
    const g = group(
      kit.rod(gold, at(0.5, 0.42), at(-0.32, 0.42), 0.03),
      moved(turn(bell, 0, 0, Math.PI / 2), -0.3, 0.42),
      tube(
        gold,
        [
          [0.36, 0.42, 0.05],
          [0.42, 0.34, 0.05],
          [0.36, 0.22, 0.05],
          [0, 0.2, 0.05],
          [-0.28, 0.22, 0.05],
          [-0.34, 0.32, 0.05],
          [-0.26, 0.42, 0.05],
        ],
        0.028,
      ),
      turn(kit.can(kit.mat(GOLD_DEEP), 0.05, 0.05, 0.53, 0.42, 0), 0, 0, Math.PI / 2),
      ...[-0.02, 0.1, 0.22].flatMap((x) => [
        kit.can(kit.mat(GOLD_DEEP, { roughness: 0.3 }), 0.042, 0.28, x, 0.34, 0.06),
        kit.can(gold, 0.014, 0.12, x, 0.52, 0.06),
        kit.can(kit.mat(WHITE), 0.036, 0.025, x, 0.585, 0.06),
      ]),
    );
    return turn(g, 0, 0.35, -0.18);
  },
  piano: (kit) => {
    const body = kit.mat('#7a4a2b', { roughness: 0.35 });
    const g = group(
      box(body, 0.96, 0.74, 0.26, [0, 0.52, -0.1], 0.04),
      box(kit.mat('#5f3820'), 1.02, 0.05, 0.34, [0, 0.9, -0.09], 0.02),
      box(body, 0.98, 0.09, 0.32, [0, 0.38, 0.14], 0.03),
      box(kit.mat(WHITE), 0.86, 0.035, 0.2, [0, 0.44, 0.18], 0.01),
      box(kit.mat('#fff7e4'), 0.28, 0.2, 0.02, [0, 0.67, 0.05], 0.01),
      box(body, 0.98, 0.1, 0.26, [0, 0.06, -0.1], 0.03),
      ...[-0.43, 0.43].map((x) => box(body, 0.08, 0.36, 0.08, [x, 0.18, 0.24], 0.025)),
    );
    for (let n = -6; n <= 6; n++)
      g.add(box(kit.mat('#c8c2ba'), 0.006, 0.037, 0.2, [n * 0.0645, 0.441, 0.18], 0.002));
    for (const n of [-6, -5, -3, -2, -1, 1, 2, 4, 5])
      g.add(box(kit.mat(DARK), 0.036, 0.035, 0.11, [n * 0.0645 + 0.002, 0.465, 0.14], 0.008));
    return turn(g, 0.32, 0.25);
  },
  xylophone: (kit) => {
    const g = group(
      ...[-1, 1].map((side) =>
        turn(box(kit.mat(WOOD), 1.06, 0.07, 0.07, [0, 0, side * 0.17], 0.02), 0, side * 0.12, 0),
      ),
    );
    ['#e0392f', '#ff8a1f', '#ffc91f', '#3fa64c', '#2f74dc', '#7d4fc4', '#ff6fa3'].forEach(
      (color, n) => {
        g.add(
          box(
            kit.mat(color, { roughness: 0.35 }),
            0.12,
            0.05,
            0.72 - n * 0.06,
            [(n - 3) * 0.145, 0.06, 0],
            0.022,
          ),
        );
      },
    );
    g.add(
      kit.rod(kit.mat('#d99a56'), at(-0.12, 0.17, 0.1), at(0.42, 0.24, 0.42), 0.022),
      kit.blob(kit.mat('#8a5fc7'), 0.065, 0.065, 0.065, -0.14, 0.165, 0.09),
    );
    return turn(g, 0.95, 0, 0.06);
  },

  // ---- Round things -----------------------------------------------------------------------------
  football: (kit) => {
    const g = group(kit.blob(kit.mat(WHITE, { roughness: 0.45 }), 0.5, 0.5, 0.5));
    // A black patch in every corner of an icosahedron.
    const f = (1 + Math.sqrt(5)) / 2;
    const corners = [-1, 1].flatMap((a) =>
      [-f, f].flatMap((b) => [
        [0, a, b],
        [a, b, 0],
        [b, 0, a],
      ]),
    ) as [number, number, number][];
    for (const corner of corners) {
      const out = at(...corner).normalize();
      const patch = kit.blob(kit.mat(DARK, { roughness: 0.45 }), 0.15, 0.15, 0.03);
      patch.position.copy(out).multiplyScalar(0.482);
      patch.lookAt(out.multiplyScalar(2));
      g.add(patch);
    }
    return moved(turn(g, 0.32, 0.4, 0.1), 0, 0.5);
  },
  globe: (kit) => {
    const land = kit.mat('#63b04e');
    const ground = group(kit.blob(kit.mat('#4aa3d8', { roughness: 0.4 }), 0.36, 0.36, 0.36));
    for (const [x, y, z, w, h] of [
      [-0.16, 0.14, 0.27, 0.14, 0.11],
      [-0.08, -0.1, 0.31, 0.09, 0.14],
      [0.2, 0.08, 0.26, 0.12, 0.17],
      [0.28, -0.16, 0.12, 0.08, 0.08],
      [0.02, 0.3, 0.17, 0.12, 0.05],
    ] as const) {
      const one = kit.blob(land, w, h, 0.04);
      one.position.set(x, y, z);
      one.lookAt(x * 3, y * 3, z * 3);
      ground.add(one);
    }
    return group(
      moved(turn(ground, 0, 0, -0.35), 0, 0.64),
      moved(turn(hoop(kit.mat(GOLD), 0.41, 0.026, undefined, Math.PI * 1.1), 0, 0, -1.9), 0, 0.64),
      kit.can(kit.mat(GOLD_DEEP), 0.035, 0.16, 0, 0.16, 0),
      turned(kit.mat(WOOD), [
        [0, 0],
        [0.27, 0],
        [0.25, 0.05],
        [0.08, 0.09],
        [0, 0.1],
      ]),
    );
  },
  wool: (kit) => {
    const yarn = kit.mat('#a07be0', { roughness: 1 });
    const pale = kit.mat('#b897ee', { roughness: 1 });
    const g = group(kit.blob(yarn, 0.42, 0.42, 0.42, 0, 0.42, 0));
    for (const [tilt, side] of [
      [0.5, 0],
      [-0.6, 0.5],
      [1.35, -0.4],
    ] as const)
      for (let n = -3; n <= 3; n++) {
        const ring = hoop(n % 2 ? pale : yarn, Math.sqrt(0.43 ** 2 - (n * 0.085) ** 2), 0.03);
        const one = group(moved(ring, 0, 0, n * 0.085));
        g.add(moved(turn(one, tilt, side + 0.9, 0), 0, 0.42));
      }
    g.add(
      tube(
        pale,
        [
          [0.2, 0.05, 0.25],
          [0.42, 0.03, 0.3],
          [0.55, 0.03, 0.16],
          [0.72, 0.05, 0.26],
        ],
        0.028,
      ),
    );
    return g;
  },

  // ---- Cold things ------------------------------------------------------------------------------
  snowman: (kit) => {
    const snow = kit.mat('#f7fbff', { roughness: 0.95 });
    const coal = kit.mat(DARK);
    const g = group(
      kit.blob(snow, 0.33, 0.31, 0.31, 0, 0.29, 0),
      kit.blob(snow, 0.24, 0.23, 0.23, 0, 0.72, 0),
      moved(eyes3(kit), 0, 0.77, 0.21),
      kit.rod(kit.mat(PAINT.orange), at(0, 0.71, 0.21), at(-0.04, 0.68, 0.42), 0.036, 0.006),
      kit.can(kit.mat('#5b4a7a'), 0.25, 0.035, 0, 0.92, 0),
      kit.can(kit.mat('#5b4a7a'), 0.16, 0.24, 0, 1.03, 0),
      kit.can(kit.mat('#ff9fc0'), 0.165, 0.06, 0, 0.97, 0),
      ...[0.42, 0.28].map((y) => kit.blob(coal, 0.032, 0.032, 0.02, 0, y, 0.3)),
    );
    for (const side of [-1, 1])
      g.add(
        kit.rod(kit.mat('#7a5232'), at(side * 0.28, 0.4), at(side * 0.56, 0.6), 0.022),
        kit.rod(kit.mat('#7a5232'), at(side * 0.46, 0.53), at(side * 0.5, 0.67), 0.016),
      );
    return g;
  },
  icecube: (kit) => {
    const ice = kit.mat('#c8ecfb', { roughness: 0.12 });
    const edge = kit.mat('#ffffff', { roughness: 0.12 });
    const cube = (size: number) =>
      group(
        box(ice, size, size, size, [0, 0, 0], size * 0.16),
        box(edge, size * 0.12, size * 0.5, 0.02, [-size * 0.28, size * 0.06, size * 0.5], 0.01),
        box(edge, size * 0.12, size * 0.14, 0.02, [-size * 0.28, -size * 0.3, size * 0.5], 0.01),
      );
    return group(
      moved(turn(cube(0.5), 0.42, 0.62, 0), -0.22, 0.32, 0),
      moved(turn(cube(0.44), 0.42, -0.4, 0.1), 0.3, 0.27, 0.1),
      moved(turn(cube(0.4), 0.42, 0.25, -0.16), 0.04, 0.72, 0),
    );
  },
  igloo: (kit) => {
    const snow = kit.mat('#eef7ff', { roughness: 0.95 });
    const line = kit.mat('#b7cfe6', { roughness: 0.95 });
    const dome = turned(
      snow,
      [
        [0.5, 0],
        [0.48, 0.18],
        [0.38, 0.36],
        [0.2, 0.48],
        [0, 0.52],
      ],
      true,
    );
    const g = group(
      dome,
      facing(kit.can(snow, 0.21, 0.5, 0, 0.13, 0.35)),
      facing(kit.can(kit.mat('#5d7699'), 0.15, 0.51, 0, 0.12, 0.352)),
      box(kit.mat('#dbeafb'), 1.3, 0.04, 1.1, [0, 0, 0.05], 0.02),
    );
    for (const [y, r] of [
      [0.17, 0.485],
      [0.32, 0.415],
    ] as const)
      g.add(turn(moved(hoop(line, r, 0.012), 0, y), Math.PI / 2));
    for (const [y, r, shift, high] of [
      [0.08, 0.5, 0, 0.13],
      [0.25, 0.455, 0.3, 0.12],
      [0.4, 0.34, 0, 0.1],
    ] as const)
      for (let n = 0; n < 9; n++) {
        const a = -1.5 + n * 0.375 + shift * 0.6;
        if (y < 0.2 && Math.abs(a) < 0.5) continue;
        g.add(
          turn(box(line, 0.016, high, 0.02, [Math.sin(a) * r, y, Math.cos(a) * r], 0.005), 0, a),
        );
      }
    return turn(g, 0.22, -0.4);
  },
  snowflake: (kit) => {
    const ice = kit.mat('#7fc8f2', { roughness: 0.2 });
    const g = group(kit.blob(kit.mat('#dff4ff'), 0.08, 0.08, 0.06, 0, 0, 0.02));
    for (let n = 0; n < 6; n++) {
      const arm = group(
        box(ice, 0.075, 0.5, 0.08, [0, 0.25, 0], 0.03),
        ...[-1, 1].flatMap((side) => [
          turn(box(ice, 0.055, 0.2, 0.07, [side * 0.075, 0.38, 0], 0.025), 0, 0, -side * 0.85),
          turn(box(ice, 0.05, 0.15, 0.07, [side * 0.06, 0.22, 0], 0.022), 0, 0, -side * 0.85),
        ]),
      );
      g.add(turn(arm, 0, 0, (n * Math.PI) / 3));
    }
    return moved(turn(g, 0, 0, 0.12), 0, 0.5);
  },

  // ---- To wear, and a leaf ----------------------------------------------------------------------
  jeans: (kit) => {
    const shape = new Shape();
    shape.moveTo(-0.3, 0.9);
    shape.lineTo(0.3, 0.9);
    shape.lineTo(0.38, 0);
    shape.lineTo(0.09, 0);
    shape.lineTo(0, 0.56);
    shape.lineTo(-0.09, 0);
    shape.lineTo(-0.38, 0);
    shape.closePath();
    const seam = kit.mat('#ffc46b');
    const deep = kit.mat(PAINT.blueDark, { roughness: 0.95 });
    return group(
      slab(kit.mat(PAINT.blue, { roughness: 0.95 }), shape, 0.2, 0.06),
      box(deep, 0.62, 0.1, 0.22, [0, 0.88, 0], 0.03),
      box(kit.mat(GOLD), 0.06, 0.06, 0.03, [0, 0.88, 0.115], 0.02),
      ...[-1, 1].flatMap((side) => [
        turn(box(deep, 0.24, 0.07, 0.2, [side * 0.23, 0.05, 0.01], 0.03), 0, 0, 0),
        tube(
          seam,
          [
            [side * 0.12, 0.81, 0.105],
            [side * 0.16, 0.7, 0.108],
            [side * 0.28, 0.66, 0.1],
          ],
          0.012,
        ),
      ]),
    );
  },
  leaf: (kit) => {
    const vein = kit.mat('#a7da7c');
    const g = group(
      slab(kit.mat(PAINT.green, { roughness: 0.6 }), leafShape(), 0.08, 0.03),
      kit.rod(vein, at(0, -0.72, 0), at(0, 0.44, 0.04), 0.022, 0.01),
    );
    for (const side of [-1, 1])
      for (const y of [-0.28, -0.04, 0.18])
        g.add(kit.rod(vein, at(0, y, 0.042), at(side * 0.24, y + 0.17, 0.035), 0.012, 0.006));
    return moved(turn(g, 0.1, 0, -0.5), 0, 0.7);
  },
};

function eyes3(kit: Kit): Object3D {
  return group(
    ...[-1, 1].map((side) => kit.blob(kit.mat(DARK), 0.032, 0.036, 0.02, side * 0.085, 0, 0)),
    ...[-2, -1, 0, 1, 2].map((n) =>
      kit.blob(kit.mat(DARK), 0.016, 0.016, 0.012, n * 0.045, -0.15 + n * n * 0.012, -0.005),
    ),
  );
}

/** A thing's mesh: about one unit wide or tall, standing at y = 0 and facing the front. */
export function thingMesh(kit: Kit, id: ThingId): Mesh {
  const mesh = kit.bake(`thing ${id}`, () => fitted(BUILD[id](kit, PAINTS[id] ?? NONE)));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
