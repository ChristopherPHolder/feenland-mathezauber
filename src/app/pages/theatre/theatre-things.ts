import {
  type BufferGeometry,
  ConeGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  type Object3D,
  Shape,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import type { Kit } from '../../shared/three/toy-kit';
import { shade, TRAY_LOOKS } from './theatre-art';
import type { ThingKind } from './theatre-plays';
import type { TraySpot } from './theatre-script';

/*
 * What the stories count, as little wooden toys about 0.4 units across, around their middle and
 * facing the audience, and what they lie in. Each is baked to one mesh per colour.
 */

const at = (x: number, y: number, z: number) => new Vector3(x, y, z);

export function turned(
  outline: readonly (readonly [number, number])[],
  sides = 28,
): BufferGeometry {
  return new LatheGeometry(
    outline.map(([radius, y]) => new Vector2(radius, y)),
    sides,
    Math.PI,
  );
}

function starShape(outer: number, inner: number): Shape {
  const shape = new Shape();
  for (let index = 0; index < 10; index++) {
    const r = index % 2 ? inner : outer;
    const a = Math.PI / 2 + (index * Math.PI) / 5;
    if (index) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  return shape;
}

/** A leaf blade between two points. */
function leaf(kit: Kit, color: string, x: number, y: number, z: number, turn: number, size = 1) {
  const blade = kit.blob(kit.mat(color), 0.075 * size, 0.032 * size, 0.02, x, y, z);
  blade.rotation.z = turn;
  return blade;
}

const BUILD: Readonly<Record<ThingKind, (kit: Kit, tint: string | null) => Object3D>> = {
  apple: (kit) => {
    const group = new Group();
    group.add(
      new Mesh(
        turned([
          [0, -0.13],
          [0.05, -0.155],
          [0.11, -0.15],
          [0.165, -0.08],
          [0.185, 0.01],
          [0.17, 0.085],
          [0.115, 0.13],
          [0.05, 0.12],
          [0, 0.085],
        ]),
        kit.mat('#dc3636'),
      ),
      kit.rod(kit.mat('#6b4423'), at(0, 0.08, 0), at(0.025, 0.2, 0), 0.014),
      leaf(kit, '#5aa84a', 0.085, 0.175, 0.01, 0.35),
      kit.blob(kit.mat('#f58d7c'), 0.035, 0.055, 0.02, -0.075, 0.045, 0.15),
    );
    return group;
  },
  acorn: (kit) => {
    const group = new Group();
    group.add(
      new Mesh(
        turned([
          [0, -0.2],
          [0.03, -0.17],
          [0.1, -0.12],
          [0.135, -0.03],
          [0.13, 0.03],
        ]),
        kit.mat('#d99a48'),
      ),
      new Mesh(
        turned([
          [0.12, 0.0],
          [0.165, 0.01],
          [0.165, 0.05],
          [0.13, 0.11],
          [0.06, 0.145],
          [0, 0.15],
        ]),
        kit.mat('#7b5228'),
      ),
      kit.rod(kit.mat('#7b5228'), at(0, 0.14, 0), at(0.015, 0.21, 0), 0.018),
      kit.blob(kit.mat('#f0c581'), 0.022, 0.05, 0.02, -0.05, -0.06, 0.115),
    );
    return group;
  },
  mushroom: (kit) => {
    const group = new Group();
    group.add(
      new Mesh(
        turned([
          [0, -0.19],
          [0.085, -0.19],
          [0.09, -0.15],
          [0.06, -0.05],
          [0.06, 0.02],
        ]),
        kit.mat('#fdf0da'),
      ),
      new Mesh(
        turned([
          [0.05, -0.02],
          [0.17, -0.02],
          [0.195, 0.01],
          [0.17, 0.09],
          [0.1, 0.155],
          [0, 0.175],
        ]),
        kit.mat('#d8403a'),
      ),
    );
    for (const [x, y, z, r] of [
      [-0.08, 0.085, 0.135, 0.032],
      [0.045, 0.12, 0.115, 0.028],
      [0.115, 0.045, 0.135, 0.024],
      [-0.01, 0.045, 0.178, 0.022],
    ])
      group.add(kit.blob(kit.mat('#fffaf0'), r, r, 0.014, x, y, z));
    return group;
  },
  carrot: (kit) => {
    const group = new Group();
    group.add(
      new Mesh(
        turned([
          [0, -0.22],
          [0.03, -0.18],
          [0.075, -0.06],
          [0.1, 0.05],
          [0.085, 0.09],
          [0, 0.1],
        ]),
        kit.mat('#f28228'),
      ),
    );
    for (const y of [-0.08, 0, 0.055]) {
      const ring = new Mesh(new TorusGeometry(0.076 + y * 0.28, 0.006, 5, 20), kit.mat('#c9641a'));
      ring.position.y = y;
      ring.rotation.x = Math.PI / 2;
      group.add(ring);
    }
    for (const [x, tilt] of [
      [-0.05, 0.42],
      [0, 0],
      [0.05, -0.42],
    ])
      group.add(
        kit.rod(
          kit.mat('#4f9d45'),
          at(x * 0.4, 0.09, 0),
          at(x * 1.7, 0.22 - Math.abs(tilt) * 0.06, 0.01),
          0.018,
          0.032,
        ),
      );
    return group;
  },
  cookie: (kit) => {
    const group = new Group();
    const plate = new Mesh(
      turned([
        [0, -0.035],
        [0.15, -0.035],
        [0.18, -0.012],
        [0.175, 0.018],
        [0.13, 0.04],
        [0, 0.045],
      ]),
      kit.mat('#dfa65e'),
    );
    plate.rotation.x = Math.PI / 2;
    group.add(plate);
    const chip = kit.mat('#5f3417');
    for (const [x, y, r] of [
      [-0.07, 0.06, 0.03],
      [0.055, 0.075, 0.026],
      [0.02, -0.01, 0.03],
      [-0.075, -0.06, 0.026],
      [0.085, -0.055, 0.03],
      [0.005, -0.105, 0.022],
    ])
      group.add(kit.blob(chip, r, r, 0.018, x, y, 0.045));
    group.rotation.x = -0.12;
    const root = new Group();
    root.add(group);
    return root;
  },
  lantern: (kit, tint) => {
    const group = new Group();
    const body = new Group();
    const paper = tint ?? '#ffb63f';
    body.add(
      new Mesh(
        turned([
          [0.075, -0.13],
          [0.14, -0.08],
          [0.165, 0],
          [0.14, 0.08],
          [0.075, 0.13],
        ]),
        kit.mat(paper),
      ),
    );
    for (let rib = 0; rib < 8; rib++) {
      const a = (rib / 8) * Math.PI * 2;
      body.add(
        kit.blob(
          kit.mat('#ffe39a'),
          0.022,
          0.12,
          0.022,
          Math.sin(a) * 0.145,
          0,
          Math.cos(a) * 0.145,
        ),
      );
    }
    group.add(
      body,
      kit.can(kit.mat('#a53a35'), 0.085, 0.035, 0, 0.145, 0),
      kit.can(kit.mat('#a53a35'), 0.085, 0.035, 0, -0.145, 0),
      kit.rod(kit.mat('#f3e6b8'), at(0, 0.16, 0), at(0, 0.225, 0), 0.01),
      kit.rod(kit.mat('#e9584f'), at(0, -0.16, 0), at(0, -0.215, 0), 0.012, 0.022),
    );
    return group;
  },
  egg: (kit) => {
    const group = new Group();
    group.add(
      new Mesh(
        turned([
          [0, -0.16],
          [0.07, -0.145],
          [0.125, -0.085],
          [0.14, -0.015],
          [0.12, 0.07],
          [0.07, 0.145],
          [0, 0.175],
        ]),
        kit.mat('#fff3df'),
      ),
    );
    for (const [x, y, z] of [
      [-0.055, -0.03, 0.12],
      [0.05, 0.035, 0.115],
      [0.045, -0.085, 0.11],
      [-0.03, 0.09, 0.095],
    ])
      group.add(kit.blob(kit.mat('#cfa66e'), 0.018, 0.016, 0.01, x, y, z));
    return group;
  },
  duckling: (kit) => {
    const group = new Group();
    const down = kit.mat('#ffd23f');
    group.add(
      kit.blob(down, 0.17, 0.12, 0.13, -0.02, -0.07, 0),
      kit.blob(down, 0.05, 0.05, 0.05, -0.18, -0.01, 0),
      kit.blob(kit.mat('#ffdc5c'), 0.105, 0.1, 0.1, 0.08, 0.075, 0.02),
      kit.blob(kit.mat('#f0b41f'), 0.09, 0.055, 0.03, -0.045, -0.06, 0.125),
      kit.blob(kit.mat('#2a1b14'), 0.019, 0.022, 0.014, 0.105, 0.1, 0.112),
      kit.blob(kit.mat('#f29a86'), 0.022, 0.015, 0.01, 0.07, 0.055, 0.115),
    );
    const beak = new Mesh(new ConeGeometry(0.038, 0.09, 10), kit.mat('#f08a2b'));
    beak.rotation.z = -Math.PI / 2;
    beak.scale.z = 1.3;
    beak.position.set(0.205, 0.07, 0.03);
    group.add(beak, leaf(kit, '#ffe37a', 0.07, 0.19, 0.02, 1.2, 0.6));
    return group;
  },
  ladybird: (kit) => {
    const group = new Group();
    const ink = kit.mat('#2a1b14');
    group.add(
      kit.blob(ink, 0.095, 0.075, 0.07, 0, 0.12, 0),
      kit.blob(kit.mat('#e23630'), 0.17, 0.155, 0.115, 0, -0.03, 0),
      kit.blob(ink, 0.008, 0.15, 0.03, 0, -0.03, 0.09),
    );
    for (const side of [-1, 1]) {
      group.add(
        kit.rod(ink, at(side * 0.03, 0.17, 0), at(side * 0.085, 0.235, 0.02), 0.008),
        kit.blob(ink, 0.017, 0.017, 0.017, side * 0.088, 0.24, 0.02),
        kit.blob(kit.mat('#ffffff'), 0.026, 0.028, 0.012, side * 0.04, 0.135, 0.062),
        kit.blob(ink, 0.013, 0.015, 0.01, side * 0.038, 0.135, 0.073),
        kit.blob(ink, 0.031, 0.031, 0.018, side * 0.085, 0.025, 0.09),
        kit.blob(ink, 0.028, 0.028, 0.018, side * 0.07, -0.085, 0.092),
      );
    }
    return group;
  },
  flower: (kit, tint) => {
    const group = new Group();
    const petal = kit.mat(tint ?? '#ea6ba6');
    for (let index = 0; index < 6; index++) {
      const a = (index / 6) * Math.PI * 2;
      const blade = kit.blob(petal, 0.082, 0.062, 0.03, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0);
      blade.rotation.z = a;
      blade.rotation.y = -0.2;
      group.add(blade);
    }
    group.add(
      kit.blob(kit.mat(tint === '#ffc928' ? '#b9671b' : '#ffd54a'), 0.066, 0.066, 0.05, 0, 0, 0.02),
    );
    return group;
  },
  ball: (kit, tint) => {
    const group = new Group();
    const color = tint ?? '#e8455f';
    group.add(
      new Mesh(
        turned([
          [0, -0.17],
          [0.065, -0.157],
          [0.12, -0.12],
          [0.151, -0.078],
        ]),
        kit.mat(color),
      ),
      new Mesh(
        turned([
          [0.151, -0.078],
          [0.17, 0],
          [0.151, 0.078],
        ]),
        kit.mat('#fff6df'),
      ),
      new Mesh(
        turned([
          [0.151, 0.078],
          [0.12, 0.12],
          [0.065, 0.157],
          [0, 0.17],
        ]),
        kit.mat(color),
      ),
    );
    group.add(new Mesh(starGeometry(kit, 0.075, 0.036, 0.012), kit.mat(color)));
    group.children.at(-1)!.position.z = 0.158;
    group.rotation.set(0.12, 0, -0.14);
    const root = new Group();
    root.add(group);
    return root;
  },
  star: (kit, tint) => {
    const group = new Group();
    const color = tint ?? '#ffcb3d';
    const star = new Mesh(starGeometry(kit, 0.19, 0.095, 0.06), kit.mat(color));
    star.position.z = -0.03;
    const shine = new Mesh(starGeometry(kit, 0.115, 0.057, 0.02), kit.mat(shade(color, 0.45)));
    shine.position.z = 0.045;
    group.add(star, shine);
    return group;
  },
};

function starGeometry(kit: Kit, outer: number, inner: number, depth: number) {
  return kit.shape(
    `star-${outer}`,
    () =>
      new ExtrudeGeometry(starShape(outer, inner), {
        depth,
        bevelEnabled: true,
        bevelSize: outer * 0.08,
        bevelThickness: 0.012,
        bevelSegments: 2,
      }),
  );
}

export function makeThing(kit: Kit, kind: ThingKind, tint: string | null = null): Mesh {
  const mesh = kit.bake(`thing-${kind}-${tint ?? ''}`, () => BUILD[kind](kit, tint));
  mesh.castShadow = true;
  return mesh;
}

/** A woven basket heaped with one kind of thing: too many to count. */
export function makeBasket(kit: Kit, kind: ThingKind): Mesh {
  const mesh = kit.bake(`basket-${kind}`, () => {
    const group = new Group();
    const cane = ['#cf9a55', '#b98242'];
    for (let row = 0; row < 7; row++) {
      const y = 0.06 + row * 0.125;
      const r = 0.62 + row * 0.035;
      const hoop = new Mesh(new TorusGeometry(r, 0.075, 7, 40), kit.mat(cane[row % 2]));
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = y;
      group.add(hoop);
      // The weave: canes that pass in front of every second hoop.
      for (let stake = 0; stake < 18; stake++) {
        if ((stake + row) % 2) continue;
        const a = (stake / 18) * Math.PI * 2;
        group.add(
          kit.blob(
            kit.mat('#e2b26d'),
            0.05,
            0.075,
            0.03,
            Math.sin(a) * (r + 0.07),
            y,
            Math.cos(a) * (r + 0.07),
          ),
        );
      }
    }
    const rim = new Mesh(new TorusGeometry(0.87, 0.09, 9, 40), kit.mat('#a9712f'));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.92;
    const lining = new Mesh(
      turned([
        [0.02, 0.05],
        [0.6, 0.05],
        [0.84, 0.9],
      ]),
      kit.mat('#7f5123'),
    );
    group.add(rim, lining);
    // The heap: rings of things, smaller towards the top.
    let turn = 0;
    for (const [count, radius, y, size] of [
      [11, 0.66, 1.0, 1.35],
      [7, 0.4, 1.2, 1.35],
      [3, 0.16, 1.38, 1.35],
      [1, 0, 1.56, 1.35],
    ])
      for (let index = 0; index < count; index++) {
        const a = (index / count) * Math.PI * 2 + turn;
        const thing = BUILD[kind](kit, null);
        const holder = new Group();
        holder.add(thing);
        holder.position.set(Math.sin(a) * radius, y, Math.cos(a) * radius);
        holder.rotation.set(-0.2, Math.sin(a) * 0.6, Math.sin(index * 5.1) * 0.5);
        holder.scale.setScalar(size);
        group.add(holder);
        turn += 0.13;
      }
    return group;
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** What a lot of things is packed in: a nest, a plate or a vase. */
export function makeDish(kit: Kit, kind: TraySpot['kind']): Mesh {
  const mesh = kit.bake(`dish-${kind}`, () => {
    const { fill, edge } = TRAY_LOOKS[kind];
    const group = new Group();
    if (kind === 'nest') {
      group.add(
        new Mesh(
          turned([
            [0, 0.02],
            [0.3, 0.02],
            [0.46, 0.14],
            [0.5, 0.3],
            [0.42, 0.24],
            [0.24, 0.12],
            [0, 0.1],
          ]),
          kit.mat(edge),
        ),
      );
      for (let twig = 0; twig < 54; twig++) {
        const a = twig * 2.399;
        const ring = 0.4 + (twig % 5) * 0.03;
        const y = 0.06 + (twig % 9) * 0.03;
        const r = ring + y * 0.25;
        const from = at(Math.sin(a) * r, y, Math.cos(a) * r);
        const to = at(
          Math.sin(a + 0.75) * r,
          y + ((twig % 3) - 1) * 0.05 + 0.02,
          Math.cos(a + 0.75) * r,
        );
        group.add(kit.rod(kit.mat([fill, '#d3a55f', '#9a7034'][twig % 3]), from, to, 0.017, 0.011));
      }
    } else if (kind === 'vase') {
      group.add(
        new Mesh(
          turned([
            [0, 0],
            [0.24, 0],
            [0.33, 0.1],
            [0.36, 0.22],
            [0.28, 0.36],
            [0.26, 0.42],
            [0.31, 0.46],
          ]),
          kit.mat(fill),
        ),
      );
      for (const [y, r] of [
        [0.12, 0.335],
        [0.3, 0.325],
      ]) {
        const band = new Mesh(new TorusGeometry(r, 0.022, 7, 32), kit.mat('#fff6df'));
        band.rotation.x = Math.PI / 2;
        band.position.y = y;
        group.add(band);
      }
      for (let stem = -2; stem <= 2; stem++)
        group.add(
          kit.rod(kit.mat('#5aa84a'), at(stem * 0.05, 0.3, 0), at(stem * 0.15, 0.98, 0), 0.018),
        );
    } else {
      group.add(
        kit.can(kit.mat(edge), 0.2, 0.1, 0, 0.05, 0),
        new Mesh(
          turned([
            [0, 0.1],
            [0.28, 0.1],
            [0.5, 0.17],
            [0.52, 0.19],
            [0.5, 0.21],
            [0.28, 0.14],
            [0, 0.13],
          ]),
          kit.mat(fill),
        ),
      );
      const band = new Mesh(new TorusGeometry(0.505, 0.02, 7, 36), kit.mat(edge));
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.19;
      group.add(band);
    }
    return group;
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
