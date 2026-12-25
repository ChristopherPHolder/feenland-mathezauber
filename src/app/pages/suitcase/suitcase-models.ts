import { Group, type Mesh, SphereGeometry, Vector3 } from 'three';
import type { Kit } from '../../shared/three/toy-kit';
import {
  box,
  hoop,
  outline,
  put,
  slab,
  starShape,
  tube,
  turned,
} from '../../shared/three/toy-shapes';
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
import type { Kind, Thing, Tint } from './suitcase-things';

export { Kit } from '../../shared/three/toy-kit';
export { middleOf } from '../../shared/three/toy-things';

/** Far apart in hue and in lightness, so the look-alikes differ for colour-blind eyes too. */
const TINT_PAINT: Readonly<Record<Tint, Paint>> = {
  red: { main: '#e2483f', dark: '#a92f2c', pale: '#ffd9d2' },
  blue: { main: '#3f7fe0', dark: '#2757a8', pale: '#d6e6ff' },
  yellow: { main: '#ffc928', dark: '#d1900f', pale: '#fff4c4' },
  green: { main: '#3fa65a', dark: '#27733c', pale: '#d5f3d3' },
};
/** What a kind looks like when it has no twin on the shelf. */
const OWN_PAINT: Partial<Record<Kind, Paint>> = {
  shirt: { main: '#2fb5a8', dark: '#1d8077', pale: '#fff3d6' },
  book: { main: '#8a5fc7', dark: '#5f3d97', pale: '#ffe39a' },
  ball: { main: '#ff6f61', dark: '#c9483d', pale: '#fffaf0' },
  umbrella: { main: '#ff7fa8', dark: '#c94a78', pale: '#fff0f5' },
  boots: { main: '#f0a63a', dark: '#a86a18', pale: '#fff0d0' },
  scarf: { main: '#e2483f', dark: '#a92f2c', pale: '#fff0dc' },
  mittens: { main: '#5aa9d6', dark: '#33779f', pale: '#f2fbff' },
  hat: { main: '#8a5fc7', dark: '#5f3d97', pale: '#fdf0ff' },
  gift: { main: '#ff7fa8', dark: '#c94a78', pale: '#fff0b8' },
  socks: { main: '#6fc3a0', dark: '#3d8c6b', pale: '#fff6df' },
};

const { wood: WOOD, dark: DARK, gold: GOLD, goldDeep: GOLD_DEEP, white: WHITE } = TOY;

const mitten = (kit: Kit, paint: Paint) => {
  const main = kit.mat(paint.main, { roughness: 0.95 });
  return group(
    kit.blob(main, 0.2, 0.28, 0.13, 0, 0.5, 0),
    turn(kit.blob(main, 0.08, 0.15, 0.08, 0.2, 0.43, 0.01), 0, 0, -0.65),
    box(kit.mat(paint.pale, { roughness: 0.95 }), 0.36, 0.17, 0.26, [0, 0.2, 0], 0.08),
    slab(kit.mat(paint.pale), starShape(0.1), 0.04, 0.012, [0, 0.54, 0.125]),
  );
};

/**
 * Everything that can go in the suitcase, in the shape a five-year-old would draw it: one clear
 * silhouette facing the front, big details, no small print. Sizes are free: `thingMesh` scales
 * each to fit one unit.
 */
const BUILD: Readonly<Record<Kind, Build>> = {
  ...TOY_THINGS,
  toothbrush: (kit) => {
    const handle = kit.mat('#35a7e0', { roughness: 0.4 });
    const g = group(
      box(handle, 0.15, 0.95, 0.12, [0, 0.45, 0], 0.06),
      box(kit.mat('#ff7fa8', { roughness: 0.4 }), 0.165, 0.3, 0.13, [0, 0.24, 0], 0.06),
      box(handle, 0.17, 0.4, 0.09, [0, 1.02, 0], 0.045),
    );
    for (let row = 0; row < 4; row++)
      g.add(
        box(
          kit.mat(row % 2 ? '#9fe3ff' : WHITE),
          0.15,
          0.082,
          0.2,
          [0, 0.89 + row * 0.088, 0.12],
          0.02,
        ),
      );
    g.scale.set(1.35, 1, 1.35);
    return turn(group(g), 0, -0.75, -0.42);
  },
  teddy: (kit) => {
    const fur = kit.mat('#b87a45', { roughness: 0.95 });
    const pale = kit.mat('#f0cf9f', { roughness: 0.95 });
    const dark = kit.mat(DARK, { roughness: 0.3 });
    const g = group(
      kit.blob(fur, 0.27, 0.28, 0.23, 0, 0.32, 0),
      kit.blob(pale, 0.17, 0.19, 0.08, 0, 0.32, 0.17),
      kit.blob(fur, 0.28, 0.25, 0.23, 0, 0.75, 0.02),
      kit.blob(pale, 0.12, 0.09, 0.09, 0, 0.69, 0.22),
      kit.blob(dark, 0.045, 0.034, 0.03, 0, 0.73, 0.305),
    );
    for (const side of [-1, 1]) {
      g.add(
        kit.blob(fur, 0.1, 0.1, 0.06, side * 0.21, 0.95, 0),
        kit.blob(pale, 0.058, 0.058, 0.04, side * 0.21, 0.95, 0.04),
        kit.blob(dark, 0.034, 0.04, 0.03, side * 0.11, 0.8, 0.22),
        kit.blob(kit.mat(WHITE), 0.011, 0.011, 0.01, side * 0.11 + 0.012, 0.815, 0.248),
        turn(kit.blob(fur, 0.085, 0.17, 0.09, side * 0.3, 0.42, 0.08), -0.5, 0, side * 0.6),
        kit.blob(fur, 0.12, 0.12, 0.17, side * 0.2, 0.12, 0.17),
        kit.blob(pale, 0.07, 0.07, 0.03, side * 0.2, 0.13, 0.325),
      );
      g.add(
        turn(
          kit.blob(kit.mat('#e2483f'), 0.1, 0.06, 0.04, side * 0.08, 0.53, 0.2),
          0,
          0,
          side * 0.3,
        ),
      );
    }
    g.add(kit.blob(kit.mat('#a92f2c'), 0.036, 0.036, 0.03, 0, 0.53, 0.225));
    return g;
  },
  book: (kit, paint) => {
    const cover = kit.mat(paint.main);
    return turn(
      group(
        box(cover, 0.72, 0.94, 0.05, [0, 0.47, 0.11], 0.02),
        box(cover, 0.72, 0.94, 0.05, [0, 0.47, -0.11], 0.02),
        box(kit.mat(paint.dark), 0.07, 0.94, 0.27, [-0.34, 0.47, 0], 0.03),
        box(kit.mat('#fff6df'), 0.64, 0.86, 0.17, [0.02, 0.47, 0], 0.01),
        box(kit.mat(paint.pale), 0.5, 0.13, 0.03, [0.03, 0.75, 0.135], 0.014),
        slab(kit.mat(paint.pale), starShape(0.17), 0.04, 0.012, [0.03, 0.4, 0.135]),
      ),
      -0.06,
      0.42,
    );
  },
  sunhat: (kit) => {
    const straw = kit.mat('#f0cc7a', { roughness: 0.95 });
    const g = group(
      turned(straw, [
        [0.0, 0.33],
        [0.16, 0.32],
        [0.25, 0.25],
        [0.29, 0.06],
        [0.36, 0.02],
        [0.6, -0.05],
        [0.62, -0.03],
        [0.36, 0.06],
        [0.3, 0.1],
      ]),
      turned(kit.mat('#ff6f91'), [
        [0.275, 0.17],
        [0.297, 0.16],
        [0.305, 0.05],
        [0.29, 0.04],
      ]),
    );
    for (const turnBy of [-0.5, 0.5])
      g.add(
        turn(kit.blob(kit.mat('#ff6f91'), 0.1, 0.055, 0.03, turnBy * 0.17, 0.1, 0.3), 0, 0, turnBy),
      );
    return group(turn(g, 0.62));
  },
  sunglasses: (kit) => {
    const frame = kit.mat('#ff7a3d', { roughness: 0.35 });
    const lens = kit.mat('#33415f', { roughness: 0.12 });
    const g = new Group();
    for (const side of [-1, 1]) {
      g.add(
        moved(turn(kit.can(lens, 0.23, 0.05), Math.PI / 2), side * 0.28, 0.25),
        hoop(frame, 0.235, 0.05, [side * 0.28, 0.25, 0]),
        turn(
          box(
            kit.mat('#c9dcff', { roughness: 0.2 }),
            0.045,
            0.2,
            0.02,
            [side * 0.28 - 0.07, 0.29, 0.03],
            0.01,
          ),
          0,
          0,
          -0.6,
        ),
        kit.rod(
          frame,
          new Vector3(side * 0.53, 0.32, 0),
          new Vector3(side * 0.5, 0.3, -0.55),
          0.035,
        ),
      );
    }
    g.add(
      tube(
        frame,
        [
          [-0.07, 0.3, 0.02],
          [0, 0.35, 0.04],
          [0.07, 0.3, 0.02],
        ],
        0.035,
      ),
    );
    return turn(g, 0.12, 0.3);
  },
  bucket: (kit) => {
    const red = kit.mat('#ff5f57', { roughness: 0.45 });
    return group(
      turned(red, [
        [0, 0],
        [0.24, 0],
        [0.36, 0.56],
        [0.4, 0.57],
        [0.4, 0.62],
        [0.35, 0.62],
        [0.33, 0.55],
        [0, 0.5],
      ]),
      turn(moved(kit.can(kit.mat('#ffe0a0', { roughness: 1 }), 0.33, 0.05), 0, 0.55), 0),
      slab(kit.mat('#ffd94d'), starShape(0.15), 0.05, 0.016, [0, 0.3, 0.31]),
      tube(
        kit.mat(WHITE),
        [
          [-0.38, 0.58, 0],
          [-0.33, 0.85, 0.02],
          [0, 0.98, 0.03],
          [0.33, 0.85, 0.02],
          [0.38, 0.58, 0],
        ],
        0.03,
      ),
      turn(
        group(
          kit.rod(
            kit.mat('#3f9be0'),
            new Vector3(0.02, 0.45, 0.05),
            new Vector3(0.02, 1.0, 0.05),
            0.035,
          ),
          hoop(kit.mat('#3f9be0'), 0.07, 0.03, [0.02, 1.07, 0.05]),
        ),
        0,
        0,
        -0.36,
      ),
    );
  },
  ring: (kit) => {
    const g = new Group();
    for (let index = 0; index < 8; index++) {
      const part = hoop(
        kit.mat(index % 2 ? WHITE : '#ff5f57', { roughness: 0.35 }),
        0.34,
        0.16,
        undefined,
        Math.PI / 4 + 0.01,
      );
      part.rotation.z = (index * Math.PI) / 4;
      g.add(part);
    }
    return group(moved(turn(g, 0, 0.3), 0, 0.5));
  },
  umbrella: (kit, paint) => {
    const g = new Group();
    for (let index = 0; index < 8; index++) {
      const span = Math.PI / 4;
      const panel = put(
        new SphereGeometry(0.56, 6, 8, index * span, span, 0, 1.25),
        kit.mat(index % 2 ? paint.pale : paint.main),
      );
      panel.scale.y = 0.82;
      g.add(panel);
      const rib = index * span;
      g.add(
        kit.blob(
          kit.mat(paint.dark),
          0.028,
          0.028,
          0.028,
          Math.sin(rib) * 0.535,
          0.145,
          Math.cos(rib) * 0.535,
        ),
      );
    }
    g.add(
      kit.can(kit.mat(paint.dark), 0.022, 0.14, 0, 0.5, 0),
      tube(
        kit.mat(WOOD),
        [
          [0, 0.4, 0],
          [0, 0, 0],
          [0, -0.42, 0],
          [0.05, -0.52, 0],
          [0.13, -0.5, 0],
          [0.16, -0.4, 0],
        ],
        0.033,
      ),
    );
    return turn(g, 0.24, 0.3, -0.22);
  },
  camera: (kit) => {
    const body = kit.mat('#4a4f68', { roughness: 0.5 });
    const steel = kit.mat('#d9dfeb', { roughness: 0.35 });
    const facing = (mesh: Mesh) => turn(mesh, Math.PI / 2);
    return turn(
      group(
        box(body, 0.92, 0.56, 0.28, [0, 0.29, 0], 0.08),
        box(steel, 0.93, 0.13, 0.285, [0, 0.55, 0], 0.05),
        box(steel, 0.3, 0.14, 0.24, [0, 0.64, 0], 0.05),
        kit.can(kit.mat('#ff5f57'), 0.07, 0.08, 0.33, 0.64, 0),
        facing(kit.can(steel, 0.25, 0.12, 0, 0.29, 0.17)),
        facing(kit.can(kit.mat(DARK, { roughness: 0.3 }), 0.2, 0.14, 0, 0.29, 0.18)),
        kit.blob(kit.mat('#5a8fd6', { roughness: 0.12 }), 0.14, 0.14, 0.05, 0, 0.29, 0.25),
        kit.blob(kit.mat(WHITE), 0.036, 0.036, 0.012, -0.05, 0.35, 0.295),
        box(kit.mat('#fff0b8', { roughness: 0.2 }), 0.17, 0.09, 0.04, [-0.31, 0.44, 0.14], 0.02),
      ),
      0,
      0.32,
    );
  },
  sleepingbag: (kit) => {
    const bag = kit.mat('#4f9e6b', { roughness: 0.9 });
    const g = group(
      turn(kit.can(bag, 0.3, 0.84), 0, 0, Math.PI / 2),
      kit.blob(bag, 0.09, 0.295, 0.295, 0.42, 0, 0),
      kit.blob(bag, 0.09, 0.295, 0.295, -0.42, 0, 0),
    );
    for (const [radius, color] of [
      [0.22, '#ffd97a'],
      [0.13, '#4f9e6b'],
      [0.06, '#ffd97a'],
    ] as const) {
      const spiral = hoop(kit.mat(color), radius, 0.03, [0.5 - radius * 0.09, 0, 0]);
      spiral.rotation.y = Math.PI / 2;
      g.add(spiral);
    }
    for (const x of [-0.22, 0.22]) {
      const strap = hoop(kit.mat('#7a4a2b'), 0.3, 0.035, [x, 0, 0]);
      strap.rotation.y = Math.PI / 2;
      g.add(strap, box(kit.mat(GOLD), 0.1, 0.08, 0.05, [x, 0.02, 0.325], 0.02));
    }
    return turn(g, 0.1, -0.62);
  },
  compass: (kit) => {
    const facing = (mesh: Mesh) => turn(mesh, Math.PI / 2);
    const g = group(
      facing(kit.can(kit.mat(GOLD, { roughness: 0.35 }), 0.44, 0.14, 0, 0.44, 0)),
      hoop(kit.mat(GOLD_DEEP, { roughness: 0.35 }), 0.41, 0.05, [0, 0.44, 0.06]),
      facing(kit.can(kit.mat(WHITE), 0.37, 0.03, 0, 0.44, 0.07)),
      hoop(kit.mat(GOLD_DEEP), 0.08, 0.03, [0, 0.96, 0]),
      kit.can(kit.mat(GOLD_DEEP), 0.05, 0.08, 0, 0.88, 0),
    );
    for (let index = 0; index < 4; index++) {
      const a = (index * Math.PI) / 2;
      g.add(
        kit.blob(
          kit.mat(DARK),
          0.028,
          0.028,
          0.02,
          Math.cos(a) * 0.29,
          0.44 + Math.sin(a) * 0.29,
          0.085,
        ),
      );
    }
    const needle = group(
      slab(
        kit.mat('#e2483f'),
        outline([
          [-0.075, 0],
          [0.075, 0],
          [0, 0.27],
        ]),
        0.04,
        0.01,
      ),
      slab(
        kit.mat('#3f7fe0'),
        outline([
          [-0.075, 0],
          [0, -0.27],
          [0.075, 0],
        ]),
        0.04,
        0.01,
      ),
      kit.blob(kit.mat(GOLD), 0.045, 0.045, 0.03, 0, 0, 0.02),
    );
    g.add(moved(turn(needle, 0, 0, -0.5), 0, 0.44, 0.11));
    return turn(g, 0, 0.22);
  },
  map: (kit) => {
    const g = new Group();
    const colors = ['#fff1cf', '#ffe6b0', '#fff1cf'];
    colors.forEach((color, index) => {
      const panel = group(box(kit.mat(color), 0.36, 0.74, 0.03, [0, 0.37, 0], 0.01));
      if (index === 0)
        panel.add(
          kit.blob(kit.mat('#7cc46b'), 0.13, 0.17, 0.012, -0.03, 0.5, 0.012),
          kit.blob(kit.mat('#7cc46b'), 0.1, 0.09, 0.012, 0.04, 0.18, 0.012),
        );
      if (index === 1) panel.add(kit.blob(kit.mat('#6fc3ec'), 0.14, 0.25, 0.012, 0.02, 0.4, 0.012));
      if (index === 2) {
        panel.add(kit.blob(kit.mat('#7cc46b'), 0.14, 0.16, 0.012, 0.02, 0.24, 0.012));
        for (const angle of [-0.78, 0.78])
          panel.add(
            turn(box(kit.mat('#e2483f'), 0.055, 0.24, 0.03, [0, 0.55, 0.02], 0.012), 0, 0, angle),
          );
      }
      panel.position.set((index - 1) * 0.33, 0, 0);
      panel.rotation.y = index % 2 ? 0.42 : -0.42;
      g.add(panel);
    });
    for (const [x, y] of [
      [-0.32, 0.2],
      [-0.18, 0.3],
      [-0.05, 0.36],
      [0.09, 0.44],
      [0.2, 0.52],
    ])
      g.add(kit.blob(kit.mat('#e2483f'), 0.03, 0.022, 0.02, x, y, 0.1));
    return g;
  },
  mittens: (kit, paint) => {
    // Mirrored by building the thumb on the other side: turned round, stars front and back.
    const left = mitten(kit, paint);
    const right = group(turn(mitten(kit, paint), 0, Math.PI));
    right.add(slab(kit.mat(paint.pale), starShape(0.1), 0.04, 0.012, [0, 0.54, 0.125]));
    return group(
      moved(turn(right, 0, 0, 0.12), -0.235, 0, 0),
      moved(turn(left, 0, 0, -0.12), 0.235, 0, 0.03),
    );
  },
  sled: (kit) => {
    const wood = kit.mat('#d99a56');
    const red = kit.mat('#e2483f', { roughness: 0.4 });
    const g = new Group();
    for (const z of [-0.2, 0.2]) {
      g.add(
        tube(
          red,
          [
            [0.5, 0.03, z],
            [0, 0.03, z],
            [-0.38, 0.03, z],
            [-0.58, 0.14, z],
            [-0.56, 0.34, z],
            [-0.42, 0.36, z],
          ],
          0.035,
        ),
      );
      for (const x of [-0.25, 0.3])
        g.add(kit.rod(red, new Vector3(x, 0.03, z), new Vector3(x, 0.28, z), 0.03));
    }
    for (const z of [-0.2, -0.067, 0.067, 0.2])
      g.add(box(wood, 0.98, 0.055, 0.115, [0.02, 0.31, z], 0.025));
    g.add(
      tube(
        kit.mat('#7a4a2b'),
        [
          [-0.45, 0.35, -0.18],
          [-0.68, 0.5, 0],
          [-0.45, 0.35, 0.18],
        ],
        0.02,
      ),
    );
    return turn(g, 0.32, -0.55);
  },
  flask: (kit) => {
    const body = kit.mat('#2fa9a0', { roughness: 0.35 });
    return group(
      turned(body, [
        [0, 0],
        [0.2, 0],
        [0.23, 0.04],
        [0.23, 0.56],
        [0.14, 0.7],
        [0.13, 0.78],
      ]),
      kit.can(kit.mat('#f7f0df', { roughness: 0.4 }), 0.235, 0.16, 0, 0.32, 0),
      kit.blob(kit.mat('#35a7e0'), 0.055, 0.065, 0.02, 0, 0.32, 0.23),
      kit.can(kit.mat('#ffb52e', { roughness: 0.45 }), 0.15, 0.16, 0, 0.84, 0),
      hoop(kit.mat('#ffb52e', { roughness: 0.45 }), 0.085, 0.028, [0, 0.96, 0]),
    );
  },
  crown: (kit) => {
    const gold = kit.mat(GOLD, { roughness: 0.3 });
    const g = group(
      turned(gold, [
        [0.4, 0],
        [0.43, 0.02],
        [0.44, 0.26],
        [0.4, 0.27],
        [0.38, 0.02],
      ]),
      turn(
        moved(hoop(kit.mat(GOLD_DEEP, { roughness: 0.35 }), 0.425, 0.035), 0, 0.03),
        Math.PI / 2,
      ),
    );
    const gems = ['#e2483f', '#3f7fe0', '#3fa65a'];
    for (let index = 0; index < 8; index++) {
      const a = (index / 8) * Math.PI * 2;
      const x = Math.sin(a);
      const z = Math.cos(a);
      const spike = put(kit.cone, gold, [x * 0.42, 0.4, z * 0.42]);
      spike.scale.set(0.15, 0.34, 0.06);
      spike.rotation.y = a;
      g.add(
        spike,
        kit.blob(kit.mat(WHITE, { roughness: 0.25 }), 0.05, 0.05, 0.05, x * 0.42, 0.59, z * 0.42),
        kit.blob(
          kit.mat(gems[index % 3], { roughness: 0.2 }),
          0.05,
          0.05,
          0.05,
          x * 0.43,
          0.15,
          z * 0.43,
        ),
      );
    }
    return turn(g, 0.22);
  },
  wand: (kit) => {
    const g = group(
      kit.rod(kit.mat('#8a5fc7'), new Vector3(0, 0, 0), new Vector3(0, 0.72, 0), 0.045, 0.035),
      kit.blob(kit.mat(GOLD), 0.06, 0.06, 0.06, 0, 0, 0),
      slab(kit.mat(GOLD, { roughness: 0.3 }), starShape(0.27), 0.13, 0.045, [0, 0.86, 0]),
      slab(kit.mat('#fff3b0'), starShape(0.14), 0.05, 0.015, [0, 0.86, 0.06]),
      turn(kit.blob(kit.mat('#ff7fa8'), 0.04, 0.17, 0.02, 0.09, 0.53, 0.03), 0, 0, 0.6),
      turn(kit.blob(kit.mat('#6fc3ec'), 0.04, 0.15, 0.02, -0.09, 0.55, 0.03), 0, 0, -0.6),
    );
    return turn(g, 0, 0.2, -0.45);
  },
  rocket: (kit) => {
    const red = kit.mat('#e2483f', { roughness: 0.35 });
    const facing = (mesh: Mesh) => turn(mesh, Math.PI / 2);
    const g = group(
      turned(kit.mat(WHITE, { roughness: 0.35 }), [
        [0.14, 0.12],
        [0.22, 0.2],
        [0.255, 0.45],
        [0.22, 0.72],
      ]),
      turned(red, [
        [0.225, 0.71],
        [0.16, 0.88],
        [0.07, 1.02],
        [0, 1.06],
      ]),
      turned(kit.mat(DARK), [
        [0.12, 0.13],
        [0.17, 0.04],
        [0.1, 0.05],
      ]),
      facing(kit.can(kit.mat('#4a86d8'), 0.13, 0.04, 0, 0.55, 0.24)),
      kit.blob(kit.mat('#a9dcff', { roughness: 0.12 }), 0.095, 0.095, 0.04, 0, 0.55, 0.255),
      kit.can(red, 0.257, 0.05, 0, 0.33, 0),
    );
    const fin = outline([
      [0.17, 0.42],
      [0.44, 0.12],
      [0.44, -0.04],
      [0.17, 0.1],
    ]);
    for (const angle of [0.35, 0.35 + Math.PI, Math.PI / 2 + 0.35, -Math.PI / 2 + 0.35])
      g.add(turn(slab(red, fin, 0.07, 0.02), 0, angle));
    return turn(g, 0.06, 0, -0.1);
  },
  robot: (kit) => {
    const steel = kit.mat('#8fb4d9', { roughness: 0.35 });
    const dark = kit.mat('#5b7ba0', { roughness: 0.4 });
    const g = group(
      box(steel, 0.52, 0.42, 0.34, [0, 0.36, 0], 0.07),
      box(steel, 0.46, 0.34, 0.34, [0, 0.79, 0], 0.09),
      box(kit.mat('#2e3a5c'), 0.37, 0.2, 0.04, [0, 0.8, 0.165], 0.05),
      box(kit.mat('#ffd94d'), 0.3, 0.18, 0.04, [0, 0.38, 0.165], 0.03),
      kit.can(dark, 0.022, 0.12, 0, 1.0, 0),
      kit.blob(kit.mat('#ff5f57', { roughness: 0.25 }), 0.06, 0.06, 0.06, 0, 1.08, 0),
      kit.can(dark, 0.09, 0.08, 0, 0.595, 0),
    );
    for (const side of [-1, 1])
      g.add(
        kit.blob(
          kit.mat('#8ff2ff', { roughness: 0.2 }),
          0.05,
          0.055,
          0.025,
          side * 0.09,
          0.81,
          0.185,
        ),
        box(dark, 0.15, 0.17, 0.2, [side * 0.14, 0.085, 0.03], 0.04),
        box(dark, 0.11, 0.32, 0.14, [side * 0.33, 0.36, 0.02], 0.05),
        kit.blob(kit.mat('#ff5f57'), 0.07, 0.07, 0.07, side * 0.33, 0.18, 0.03),
        kit.blob(dark, 0.04, 0.07, 0.07, side * 0.25, 0.8, 0),
      );
    [-0.08, 0, 0.08].forEach((x, index) =>
      g.add(
        kit.blob(
          kit.mat(['#e2483f', '#3f7fe0', '#3fa65a'][index]),
          0.03,
          0.03,
          0.02,
          x,
          0.38,
          0.185,
        ),
      ),
    );
    return turn(g, 0, 0.2);
  },
  telescope: (kit) => {
    const facingUp = (radius: number, height: number, y: number, color: string) =>
      kit.can(kit.mat(color, { roughness: 0.4 }), radius, height, 0, y, 0);
    const pipe = group(
      facingUp(0.09, 0.3, -0.42, '#5b3b8f'),
      facingUp(0.125, 0.36, -0.14, '#7a56bd'),
      facingUp(0.165, 0.44, 0.24, '#5b3b8f'),
      facingUp(0.11, 0.05, -0.56, GOLD),
      facingUp(0.14, 0.05, -0.3, GOLD),
      facingUp(0.18, 0.05, 0.03, GOLD),
      facingUp(0.185, 0.07, 0.46, GOLD),
      kit.blob(kit.mat('#a9dcff', { roughness: 0.1 }), 0.15, 0.04, 0.15, 0, 0.485, 0),
    );
    const g = group(moved(turn(pipe, 0.35, 0, -0.95), 0, 0.72));
    for (const [x, z] of [
      [-0.27, 0.14],
      [0.27, 0.14],
      [0, -0.26],
    ])
      g.add(kit.rod(kit.mat(WOOD), new Vector3(0, 0.66, 0), new Vector3(x, 0, z), 0.04, 0.03));
    return g;
  },
  clock: (kit) => {
    const facing = (mesh: Mesh) => turn(mesh, Math.PI / 2);
    const red = kit.mat('#ff5f57', { roughness: 0.35 });
    const dark = kit.mat(DARK);
    const g = group(
      facing(kit.can(red, 0.4, 0.26, 0, 0.44, 0)),
      hoop(red, 0.375, 0.055, [0, 0.44, 0.12]),
      facing(kit.can(kit.mat(WHITE), 0.35, 0.03, 0, 0.44, 0.13)),
      kit.rod(dark, new Vector3(0, 0.44, 0.16), new Vector3(0, 0.68, 0.16), 0.024),
      kit.rod(dark, new Vector3(0, 0.44, 0.165), new Vector3(0.16, 0.36, 0.165), 0.03),
      kit.blob(red, 0.04, 0.04, 0.03, 0, 0.44, 0.17),
      tube(
        kit.mat(GOLD),
        [
          [-0.12, 0.95, 0],
          [0, 1.03, 0],
          [0.12, 0.95, 0],
        ],
        0.028,
      ),
    );
    for (let index = 0; index < 4; index++) {
      const a = (index * Math.PI) / 2;
      g.add(
        kit.blob(dark, 0.024, 0.024, 0.014, Math.cos(a) * 0.29, 0.44 + Math.sin(a) * 0.29, 0.148),
      );
    }
    for (const side of [-1, 1]) {
      const bell = put(kit.hemisphere, kit.mat(GOLD, { roughness: 0.3 }), [side * 0.23, 0.8, 0]);
      bell.scale.set(0.17, 0.14, 0.15);
      bell.rotation.z = -side * 0.5;
      g.add(
        bell,
        kit.rod(dark, new Vector3(side * 0.22, 0.15, 0), new Vector3(side * 0.3, 0, 0.02), 0.045),
      );
    }
    return turn(g, 0, 0.16);
  },
  duck: (kit) => {
    const yellow = kit.mat('#ffd23f', { roughness: 0.35 });
    const beak = kit.mat('#ff8a2b', { roughness: 0.4 });
    const g = group(
      kit.blob(yellow, 0.42, 0.27, 0.31, 0, 0.27, 0),
      turn(kit.blob(yellow, 0.15, 0.1, 0.12, 0.38, 0.42, 0), 0, 0, 0.6),
      kit.blob(yellow, 0.245, 0.235, 0.235, -0.18, 0.68, 0),
      kit.blob(beak, 0.13, 0.04, 0.11, -0.43, 0.655, 0.01),
      kit.blob(beak, 0.1, 0.035, 0.085, -0.41, 0.615, 0.01),
      turn(
        kit.blob(kit.mat('#f7b52a', { roughness: 0.4 }), 0.2, 0.13, 0.07, 0.08, 0.33, 0.28),
        0,
        0,
        0.25,
      ),
      kit.blob(yellow, 0.05, 0.08, 0.05, -0.15, 0.92, 0),
    );
    for (const z of [-0.17, 0.17])
      g.add(
        kit.blob(kit.mat(DARK, { roughness: 0.2 }), 0.035, 0.045, 0.03, -0.29, 0.73, z),
        kit.blob(kit.mat(WHITE), 0.012, 0.012, 0.01, -0.3, 0.748, z * 1.17),
      );
    return turn(g, 0, 0.55);
  },
  key: (kit) => {
    const gold = kit.mat(GOLD, { roughness: 0.28 });
    const g = group(
      hoop(gold, 0.19, 0.07, [0, 0.8, 0]),
      kit.can(gold, 0.055, 0.62, 0, 0.32, 0),
      kit.can(kit.mat(GOLD_DEEP), 0.085, 0.07, 0, 0.55, 0),
      box(gold, 0.2, 0.09, 0.09, [0.11, 0.08, 0], 0.025),
      box(gold, 0.15, 0.09, 0.09, [0.09, 0.24, 0], 0.025),
      kit.blob(kit.mat('#ff7fa8', { roughness: 0.2 }), 0.08, 0.08, 0.05, 0, 0.8, 0),
    );
    return turn(g, 0, 0.25, -0.5);
  },
  gift: (kit, paint) => {
    const paper = kit.mat(paint.main);
    const ribbon = kit.mat(paint.pale, { roughness: 0.5 });
    const g = group(
      box(paper, 0.72, 0.52, 0.6, [0, 0.27, 0], 0.03),
      box(kit.mat(paint.dark), 0.78, 0.14, 0.66, [0, 0.58, 0], 0.03),
      box(ribbon, 0.13, 0.525, 0.61, [0, 0.27, 0.006], 0.01),
      box(ribbon, 0.13, 0.15, 0.675, [0, 0.582, 0], 0.01),
      box(ribbon, 0.73, 0.525, 0.12, [0.006, 0.27, 0], 0.01),
      box(ribbon, 0.795, 0.15, 0.12, [0, 0.582, 0], 0.01),
      kit.blob(ribbon, 0.07, 0.07, 0.07, 0, 0.7, 0),
    );
    for (const side of [-1, 1]) {
      const bow = hoop(ribbon, 0.12, 0.045, [side * 0.14, 0.78, 0]);
      bow.scale.set(1.15, 0.75, 1.3);
      bow.rotation.z = side * 0.5;
      g.add(bow);
    }
    return turn(g, 0.06, 0.38);
  },
};

/** A thing's mesh: about one unit wide or tall, standing at y = 0 and facing the front. */
export function thingMesh(kit: Kit, one: Pick<Thing, 'id' | 'kind' | 'tint'>): Mesh {
  const paint = one.tint ? TINT_PAINT[one.tint] : (OWN_PAINT[one.kind] ?? TINT_PAINT.red);
  const mesh = kit.bake(`thing-${one.id}`, () => fitted(BUILD[one.kind](kit, paint)));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
