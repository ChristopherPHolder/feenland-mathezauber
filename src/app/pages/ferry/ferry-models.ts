import {
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
  TorusGeometry,
  Vector3,
} from 'three';
import { Kit } from '../../shared/three/toy-kit';
import { hullOf } from './ferry-frame';
import { colsOf, ROW_DEEP, rowsOf, seatDeep } from './ferry-layout';
import type { PassengerId } from './ferry-passengers';

/** How high a ferry's deck lies over the water, in seats. */
export const DECK = 0.42;

/** One penguin, 1.15 tall, feet at 0, facing the child, who looks down on it. */
function penguinParts(kit: Kit, coat: string): Group {
  const body = new Group();
  const round = new SphereGeometry(1, 14, 10);
  const blob = (color: string, r: readonly [number, number, number], at: readonly number[]) => {
    const mesh = new Mesh(round, kit.mat(color));
    mesh.scale.set(...r);
    mesh.position.set(at[0]!, at[1]!, at[2]!);
    body.add(mesh);
    return mesh;
  };
  const dot = (color: string, r: readonly [number, number, number], at: readonly number[]) => {
    const mesh = new Mesh(kit.smallBall, kit.mat(color));
    mesh.scale.set(...r);
    mesh.position.set(at[0]!, at[1]!, at[2]!);
    body.add(mesh);
    return mesh;
  };
  blob(coat, [0.36, 0.45, 0.33], [0, 0.44, 0]);
  blob(coat, [0.29, 0.29, 0.28], [0, 0.92, 0.01]);
  blob('#ffffff', [0.28, 0.35, 0.16], [0, 0.42, 0.2]);
  for (const side of [-1, 1]) {
    dot('#ffffff', [0.15, 0.17, 0.09], [side * 0.105, 0.94, 0.225]);
    dot('#1d2540', [0.042, 0.055, 0.03], [side * 0.105, 0.965, 0.31]);
    const wing = dot(coat, [0.075, 0.25, 0.14], [side * 0.37, 0.5, 0.02]);
    wing.rotation.z = side * 0.35;
    dot('#f59a2e', [0.13, 0.045, 0.17], [side * 0.14, 0.03, 0.12]);
  }
  const beak = new Mesh(new ConeGeometry(0.075, 0.17, 8), kit.mat('#f59a2e'));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.875, 0.34);
  body.add(beak);
  return body;
}
/** Leaning back a little, so the child looks into its face and not on its head. */
const lean = (group: Group): Group => {
  const root = new Group();
  group.rotation.x = -0.3;
  root.add(group);
  return root;
};
export const makePenguin = (kit: Kit, coat = '#33406b'): Mesh =>
  kit.bake(`penguin${coat}`, () => lean(penguinParts(kit, coat)));

function scarfParts(kit: Kit): Group {
  const group = new Group();
  const white = kit.mat('#ffffff');
  const ring = new Mesh(new TorusGeometry(0.255, 0.066, 7, 18), white);
  ring.rotation.x = Math.PI / 2 - 0.1;
  ring.position.set(0, 0.7, 0.02);
  const tail = new Mesh(kit.smallBall, white);
  tail.scale.set(0.075, 0.17, 0.045);
  tail.position.set(0.15, 0.55, 0.32);
  tail.rotation.set(-0.2, 0, 0.2);
  group.add(ring, tail);
  return group;
}

/** All penguins of a crowd in two draws: the birds, and their scarves in their own colours. */
export class Flock {
  readonly birds: InstancedMesh;
  readonly scarves: InstancedMesh;

  constructor(kit: Kit, most: number, scarfOf: (index: number) => string) {
    this.birds = new InstancedMesh(makePenguin(kit).geometry, kit.painted, most);
    const scarf = kit.bake('scarf', () => lean(scarfParts(kit)));
    this.scarves = new InstancedMesh(scarf.geometry, kit.painted, most);
    const tint = new Color();
    for (let n = 0; n < most; n++) this.scarves.setColorAt(n, tint.set(scarfOf(n)));
    for (const mesh of [this.birds, this.scarves]) {
      mesh.castShadow = true;
      mesh.frustumCulled = false;
    }
  }
}

/** Somebody special: a penguin with what it is known by. */
export function makePassenger(kit: Kit, who: PassengerId, scarf: string): Mesh {
  return kit.bake(`passenger-${who}`, () => {
    const body = penguinParts(
      kit,
      who === 'grandma' ? '#5b6787' : who === 'chick' ? '#a7b1c4' : '#33406b',
    );
    const own = scarfParts(kit);
    own.traverse((part) => {
      if (part instanceof Mesh) part.material = kit.mat(scarf);
    });
    body.add(own);
    const add = (part: Object3D, x = 0, y = 0, z = 0, tilt = 0) => {
      part.position.set(x, y, z);
      part.rotation.z += tilt;
      body.add(part);
      return part;
    };
    const cone = (color: string, r: number, h: number, sides = 14) =>
      new Mesh(new ConeGeometry(r, h, sides), kit.mat(color));
    const can = (color: string, r: number, h: number, low = r) =>
      new Mesh(new CylinderGeometry(r, low, h, 18), kit.mat(color));
    const ball = (color: string, r: number, y = r, z = r) => {
      const mesh = new Mesh(kit.smallBall, kit.mat(color));
      mesh.scale.set(r, y, z);
      return mesh;
    };
    const ring = (color: string, r: number, thick: number) =>
      new Mesh(new TorusGeometry(r, thick, 7, 18), kit.mat(color));
    switch (who) {
      case 'captain':
        add(can('#ffffff', 0.34, 0.16, 0.26), 0, 1.22);
        add(can('#22336b', 0.275, 0.09), 0, 1.12);
        add(ball('#1c2750', 0.24, 0.035, 0.17), 0, 1.09, 0.2);
        add(ball('#ffd23f', 0.055), 0, 1.15, 0.28);
        break;
      case 'cook':
        add(can('#ffffff', 0.23, 0.2), 0, 1.22);
        for (const [x, z] of [
          [-0.14, 0.06],
          [0.14, 0.06],
          [0, -0.12],
        ] as const)
          add(ball('#ffffff', 0.19, 0.16), x, 1.38, z);
        break;
      case 'artist':
        add(ball('#c23a6a', 0.34, 0.1, 0.32), -0.05, 1.18, 0, 0.18);
        add(ball('#c23a6a', 0.05), -0.05, 1.3);
        add(ball('#d9a86c', 0.2, 0.15, 0.04), 0.44, 0.45, 0.24);
        add(ball('#e8556d', 0.045), 0.36, 0.5, 0.29);
        add(ball('#4f8fe6', 0.045), 0.46, 0.53, 0.29);
        add(ball('#ffd23f', 0.045), 0.53, 0.45, 0.29);
        break;
      case 'diver': {
        add(ball('#2a8fb0', 0.27, 0.13, 0.09), 0, 0.97, 0.29);
        add(ball('#c9f2ff', 0.105, 0.09, 0.05), -0.12, 0.97, 0.36);
        add(ball('#c9f2ff', 0.105, 0.09, 0.05), 0.12, 0.97, 0.36);
        add(can('#f2a93b', 0.04, 0.5), 0.33, 1.14, 0.08);
        break;
      }
      case 'sleeper': {
        add(can('#e4dbff', 0.29, 0.1), 0, 1.1);
        const cap = add(cone('#8a6be0', 0.27, 0.5), 0.1, 1.32, 0, -0.5);
        cap.rotation.x = -0.1;
        add(ball('#ffffff', 0.09), 0.26, 1.52);
        break;
      }
      case 'gardener':
        add(can('#e8c46a', 0.42, 0.045), 0, 1.13);
        add(can('#e8c46a', 0.22, 0.2, 0.26), 0, 1.24);
        add(can('#4c8a3f', 0.265, 0.06), 0, 1.17);
        add(can('#4c8a3f', 0.02, 0.6), 0.44, 0.55, 0.16);
        for (let n = 0; n < 6; n++) {
          const angle = (n / 6) * Math.PI * 2;
          add(
            ball('#f07fb0', 0.07),
            0.44 + Math.cos(angle) * 0.09,
            0.9 + Math.sin(angle) * 0.09,
            0.16,
          );
        }
        add(ball('#ffd23f', 0.06), 0.44, 0.9, 0.2);
        break;
      case 'wizard':
        add(can('#5a4fc0', 0.44, 0.045), 0, 1.12);
        add(cone('#4a3fa8', 0.28, 0.62), 0.03, 1.42, 0, -0.1);
        add(ball('#ffd23f', 0.055), 0.03, 1.32, 0.22);
        add(ball('#ffd23f', 0.04), -0.1, 1.24, 0.24);
        add(ball('#ffd23f', 0.075), 0.06, 1.75);
        break;
      case 'queen':
        add(can('#ffd23f', 0.25, 0.13, 0.22), 0, 1.2);
        for (let n = 0; n < 6; n++) {
          const angle = (n / 6) * Math.PI * 2 + 0.52;
          add(cone('#ffd23f', 0.075, 0.2, 6), Math.cos(angle) * 0.2, 1.34, Math.sin(angle) * 0.2);
          add(ball('#e8556d', 0.035), Math.cos(angle) * 0.2, 1.45, Math.sin(angle) * 0.2);
        }
        break;
      case 'pirate':
        add(ball('#2a2438', 0.42, 0.13, 0.2), 0, 1.18, 0.04);
        add(ball('#2a2438', 0.25, 0.17, 0.2), 0, 1.24);
        add(ball('#ffffff', 0.065, 0.06, 0.03), 0, 1.24, 0.21);
        add(ball('#2a2438', 0.1, 0.1, 0.04), 0.115, 0.965, 0.32);
        break;
      case 'astronaut': {
        const collar = add(ring('#eef4fb', 0.33, 0.07), 0, 0.7, 0.02);
        collar.rotation.x = Math.PI / 2;
        const rim = add(ring('#eef4fb', 0.38, 0.055), 0, 0.96, 0.1);
        rim.rotation.x = -0.15;
        add(can('#eef4fb', 0.03, 0.22), 0.24, 1.32);
        add(ball('#e8556d', 0.06), 0.24, 1.45);
        break;
      }
      case 'dancer': {
        const skirt = add(ring('#f7a8cc', 0.42, 0.1), 0, 0.3, 0);
        skirt.rotation.x = Math.PI / 2;
        skirt.scale.z = 0.45;
        for (const side of [-1, 1])
          add(ball('#e8556d', 0.15, 0.1, 0.06), side * 0.14, 1.22, 0.05, side * 0.4);
        add(ball('#c23a6a', 0.06), 0, 1.22, 0.07);
        break;
      }
      case 'skier':
        add(ball('#e8556d', 0.3, 0.26, 0.29), 0, 1.09, -0.02);
        add(can('#ffffff', 0.3, 0.09), 0, 1.09);
        add(ball('#ffffff', 0.1), 0, 1.38);
        for (const side of [-1, 1]) add(ball('#4f8fe6', 0.07, 0.03, 0.5), side * 0.15, 0, 0.15);
        add(can('#5b6787', 0.02, 0.75), 0.45, 0.42, 0.12);
        break;
      case 'detective':
        add(ball('#a87b4a', 0.3, 0.17, 0.3), 0, 1.13);
        add(ball('#8c6236', 0.24, 0.035, 0.2), 0, 1.09, 0.22);
        add(ball('#8c6236', 0.24, 0.035, 0.2), 0, 1.09, -0.22);
        add(ring('#7a5630', 0.13, 0.03), 0.44, 0.55, 0.28);
        add(ball('#d9f3ff', 0.11, 0.11, 0.015), 0.44, 0.55, 0.28);
        add(can('#7a5630', 0.03, 0.2), 0.37, 0.36, 0.28, -0.35);
        break;
      case 'grandma':
        add(ball('#dfe5ee', 0.31, 0.2, 0.3), 0, 1.07, -0.05);
        add(ball('#dfe5ee', 0.15), 0, 1.3, -0.05);
        for (const side of [-1, 1]) add(ring('#a34a78', 0.105, 0.02), side * 0.115, 0.965, 0.34);
        break;
      case 'firefighter': {
        add(ball('#d8342b', 0.32, 0.25, 0.32), 0, 1.13, -0.02);
        add(ball('#b32620', 0.43, 0.05, 0.43), 0, 1.1, -0.03, 0).rotation.x = -0.12;
        add(ball('#b32620', 0.05, 0.27, 0.32), 0, 1.15, -0.02);
        add(ball('#ffd23f', 0.11, 0.12, 0.05), 0, 1.23, 0.27);
        add(can('#ffd23f', 0.05, 0.22, 0.085), 0.5, 0.86, 0.2, -0.3);
        add(can('#d8342b', 0.04, 0.5), 0.45, 0.52, 0.18, 0.12);
        break;
      }
      case 'knight':
        add(ball('#c3cedd', 0.33, 0.24, 0.32), 0, 1.12, -0.04);
        add(can('#9fadc2', 0.325, 0.08), 0, 1.09, -0.01);
        for (const side of [-1, 1]) add(ball('#c3cedd', 0.07, 0.2, 0.2), side * 0.28, 0.93, 0.05);
        add(ball('#e8556d', 0.07, 0.2, 0.2), 0, 1.43, -0.08);
        add(ball('#ffffff', 0.25, 0.29, 0.05), 0.46, 0.45, 0.24);
        add(ball('#4f8fe6', 0.21, 0.25, 0.06), 0.46, 0.45, 0.25);
        add(ball('#ffd23f', 0.035, 0.17, 0.07), 0.46, 0.45, 0.26);
        add(ball('#ffd23f', 0.13, 0.035, 0.07), 0.46, 0.49, 0.26);
        break;
      case 'drummer': {
        add(can('#c23a6a', 0.25, 0.32), 0, 1.29);
        add(can('#ffd23f', 0.262, 0.06), 0, 1.15);
        add(can('#ffd23f', 0.262, 0.04), 0, 1.44);
        add(ball('#ffffff', 0.07, 0.17, 0.07), 0, 1.58, 0.1);
        add(can('#e2574c', 0.27, 0.26), 0, 0.38, 0.42);
        add(can('#fff7e6', 0.28, 0.04), 0, 0.52, 0.42);
        add(can('#ffd23f', 0.28, 0.04), 0, 0.26, 0.42);
        for (const side of [-1, 1])
          add(can('#a87b4a', 0.028, 0.42), side * 0.28, 0.68, 0.46, side * -0.95);
        break;
      }
      case 'postie':
        add(can('#ffc531', 0.27, 0.17, 0.29), 0, 1.2);
        add(can('#26304d', 0.295, 0.06), 0, 1.11);
        add(ball('#26304d', 0.24, 0.035, 0.18), 0, 1.09, 0.2);
        add(ball('#ffffff', 0.27, 0.19, 0.03), 0.42, 0.46, 0.3);
        add(ball('#8b98ad', 0.2, 0.018, 0.035), 0.34, 0.51, 0.31, -0.6);
        add(ball('#8b98ad', 0.2, 0.018, 0.035), 0.5, 0.51, 0.31, 0.6);
        add(ball('#e8556d', 0.05), 0.42, 0.44, 0.33);
        break;
      case 'beekeeper': {
        add(can('#f3dfa4', 0.46, 0.045), 0, 1.13);
        add(can('#f3dfa4', 0.22, 0.2, 0.25), 0, 1.24);
        add(can('#a87b4a', 0.262, 0.06), 0, 1.17);
        for (let n = 0; n < 9; n++) {
          const angle = (n / 9) * Math.PI * 2 + 0.17;
          add(can('#fff7e0', 0.014, 0.42), Math.cos(angle) * 0.39, 0.92, Math.sin(angle) * 0.39);
        }
        const hem = add(ring('#fff7e0', 0.39, 0.03), 0, 0.72);
        hem.rotation.x = Math.PI / 2;
        add(ball('#ffd23f', 0.12, 0.09, 0.09), 0.5, 1.36, 0.12);
        add(ball('#26304d', 0.025, 0.095, 0.095), 0.5, 1.36, 0.12);
        add(ball('#d9f3ff', 0.06, 0.11, 0.03), 0.48, 1.48, 0.1, 0.3);
        break;
      }
      case 'chick':
        for (const side of [-1, 0, 1])
          add(ball('#c6cedb', 0.03, 0.12, 0.03), side * 0.07, 1.25, 0, side * -0.4);
        for (const side of [-1, 1]) add(ball('#f7a8cc', 0.05, 0.035, 0.03), side * 0.2, 0.86, 0.25);
        add(can('#fff3d8', 0.46, 0.34, 0.32), 0, 0.2);
        for (let n = 0; n < 10; n++) {
          const angle = (n / 10) * Math.PI * 2;
          add(cone('#fff3d8', 0.14, 0.2, 5), Math.cos(angle) * 0.41, 0.45, Math.sin(angle) * 0.41);
        }
        break;
    }
    return lean(body);
  });
}

/** A crate of fish: it stands on a seat, so nobody sits there. */
function fishCrate(kit: Kit, x: number, y: number, z: number): Group {
  const crate = new Group();
  const wood = kit.mat('#b9824c');
  const dark = kit.mat('#7d532c');
  const box = (material: MeshStandardMaterial, size: readonly number[], at: readonly number[]) => {
    const mesh = new Mesh(new BoxGeometry(size[0], size[1], size[2]), material);
    mesh.position.set(at[0]!, at[1]!, at[2]!);
    crate.add(mesh);
  };
  box(wood, [0.74, 0.5, 0.74], [0, 0.25, 0]);
  for (const side of [-1, 1]) {
    box(dark, [0.09, 0.54, 0.8], [side * 0.35, 0.27, 0]);
    box(dark, [0.8, 0.07, 0.78], [0, 0.25 + side * 0.17, 0.01]);
  }
  box(kit.mat('#dff1fb'), [0.6, 0.05, 0.6], [0, 0.52, 0]);
  // Two fish look out at the top.
  for (const side of [-1, 1]) {
    const color = kit.mat(side < 0 ? '#f28a5b' : '#4f8fe6');
    crate.add(
      kit.blob(color, 0.25, 0.12, 0.11, -0.03, 0.62, side * 0.15),
      kit.blob(color, 0.05, 0.14, 0.12, 0.25, 0.64, side * 0.15),
      kit.blob(kit.mat('#26202c'), 0.03, 0.03, 0.03, -0.17, 0.67, side * 0.15 + 0.07),
    );
  }
  crate.position.set(x, y, z);
  return crate;
}

/** A ferry with its seats, 1 apart: the bow points right, the deck lies `DECK` over the water. */
export function makeFerry(kit: Kit, seats: number, open: boolean, cargo = 0): Mesh {
  return kit.bake(`ferry${seats}${open ? 'o' : ''}${cargo ? `c${cargo}` : ''}`, () => {
    const { hull, trim } = hullOf(open ? 0 : seats);
    const cols = colsOf(seats);
    const rows = rowsOf(seats);
    const group = new Group();
    const outline = (grow: number): Shape => {
      const left = -cols / 2 - 0.5 - grow;
      const right = cols / 2 + 0.15;
      const half = (rows / 2) * ROW_DEEP + 0.16 + grow;
      const shape = new Shape();
      shape.moveTo(left + 0.25, -half);
      shape.lineTo(right, -half);
      shape.quadraticCurveTo(right + 0.7 + grow, -half * 0.55, right + 0.85 + grow, 0);
      shape.quadraticCurveTo(right + 0.7 + grow, half * 0.55, right, half);
      shape.lineTo(left + 0.25, half);
      shape.quadraticCurveTo(left, half, left, half - 0.25);
      shape.lineTo(left, -half + 0.25);
      shape.quadraticCurveTo(left, -half, left + 0.25, -half);
      return shape;
    };
    const slab = (color: string, grow: number, from: number, to: number) => {
      const mesh = new Mesh(
        new ExtrudeGeometry(outline(grow), {
          depth: to - from,
          bevelEnabled: false,
          curveSegments: 8,
        }),
        kit.mat(color),
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = from;
      group.add(mesh);
    };
    // The gunwale shows the ferry's paint from above, with a light line round it.
    slab(hull, 0, -0.3, DECK - 0.2);
    slab(trim, 0.13, DECK - 0.24, DECK - 0.14);
    slab(hull, 0.09, DECK - 0.16, DECK + 0.02);
    slab('#fbe3b8', -0.07, DECK - 0.1, DECK + 0.028);
    // Long planks for an open deck, nothing there to count; a round cushion for every seat.
    if (open)
      for (const z of [-0.5, 0, 0.5]) {
        const joint = new Mesh(kit.cylinder, kit.mat('#dfba83'));
        joint.scale.set(cols / 2 + 0.2, 0.02, 0.028);
        joint.position.set(-0.05, DECK + 0.022, z * rows * ROW_DEEP * 0.6);
        group.add(joint);
      }
    else
      for (let seat = 0; seat < seats; seat++) {
        const { x, z } = seatDeep(seats, seat);
        if (seat >= seats - cargo) {
          group.add(fishCrate(kit, x, DECK + 0.03, z));
          continue;
        }
        group.add(kit.can(kit.mat('#c98f4e'), 0.41, 0.035, x, DECK + 0.022, z));
        group.add(kit.can(kit.mat('#8a5a34'), 0.3, 0.035, x, DECK + 0.034, z));
      }
    // The funnel at the stern, low enough to hide nobody.
    const stern = -cols / 2 - 0.3;
    const back = (-rows / 2) * ROW_DEEP + 0.02;
    group.add(kit.can(kit.mat('#ffffff'), 0.15, 0.62, stern, DECK + 0.28, back));
    group.add(kit.can(kit.mat(hull), 0.158, 0.16, stern, DECK + 0.44, back));
    // Its flag at the stern.
    group.add(kit.can(kit.mat('#7d5636'), 0.028, 0.95, stern, DECK + 0.44, -back));
    const flag = new Shape();
    flag.moveTo(0, 0);
    flag.lineTo(-0.52, 0.14);
    flag.lineTo(0, 0.3);
    flag.closePath();
    const cloth = new Mesh(
      new ExtrudeGeometry(flag, { depth: 0.03, bevelEnabled: false }),
      kit.mat(hull),
    );
    cloth.position.set(stern, DECK + 0.6, -back);
    group.add(cloth);
    // A lamp at the bow.
    const bow = cols / 2 + 0.55;
    group.add(kit.can(kit.mat('#7d5636'), 0.03, 0.5, bow, DECK + 0.2, 0));
    group.add(kit.blob(kit.mat('#ffe08a'), 0.1, 0.11, 0.1, bow, DECK + 0.5, 0));
    return group;
  });
}

/** An igloo with its door towards the child. */
export function makeIgloo(kit: Kit): Mesh {
  return kit.bake('igloo', () => {
    const group = new Group();
    const dome = new Mesh(kit.hemisphere, kit.mat('#f7fcff'));
    dome.scale.set(1, 0.9, 1);
    group.add(dome);
    for (const [y, r] of [
      [0.3, 0.95],
      [0.58, 0.78],
    ] as const) {
      const seam = new Mesh(new TorusGeometry(r, 0.022, 5, 26), kit.mat('#a9d2ea'));
      seam.rotation.x = Math.PI / 2;
      seam.position.y = y;
      group.add(seam);
    }
    const porch = new Mesh(kit.hemisphere, kit.mat('#eaf5fc'));
    porch.scale.set(0.42, 0.52, 0.5);
    porch.position.z = 0.85;
    group.add(porch);
    group.add(kit.blob(kit.mat('#ffc64d'), 0.27, 0.36, 0.08, 0, 0.06, 1.33));
    return group;
  });
}
/** A small fir with snow on it. */
export function makeFir(kit: Kit): Mesh {
  return kit.bake('fir', () => {
    const group = new Group();
    group.add(kit.can(kit.mat('#7a5236'), 0.09, 0.3, 0, 0.1, 0));
    [0, 1, 2].forEach((n) => {
      for (const [color, lift, grow] of [
        ['#3f8a78', 0, 0],
        ['#f3fafe', 0.09, -0.06],
      ] as const) {
        const tier = new Mesh(kit.cone, kit.mat(color));
        tier.scale.set(0.46 - n * 0.11 + grow, 0.46, 0.46 - n * 0.11 + grow);
        tier.position.y = 0.42 + n * 0.28 + lift;
        group.add(tier);
      }
    });
    return group;
  });
}
/** A drift of snow. */
export const makeDrift = (kit: Kit): Mesh =>
  kit.bake('drift', () => {
    const group = new Group();
    group.add(kit.blob(kit.mat('#ffffff'), 1, 0.4, 0.6, 0, 0, 0));
    group.add(kit.blob(kit.mat('#eaf4fb'), 0.6, 0.28, 0.5, 0.85, 0, 0.15));
    return group;
  });

/** A slab of ice: snow on top, blue at the sides. `edge` is its outline as x and z. */
export function makeIce(edge: readonly Vector3[], thick: number, snow?: Texture): Mesh {
  const shape = new Shape();
  edge.forEach(({ x, z }, n) => (n ? shape.lineTo(x, -z) : shape.moveTo(x, -z)));
  shape.closePath();
  const mesh = new Mesh(new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }), [
    new MeshStandardMaterial({
      color: snow ? '#ffffff' : '#f4faff',
      map: snow ?? null,
      roughness: 0.9,
    }),
    new MeshStandardMaterial({ color: '#8fd0ee', roughness: 0.4 }),
  ]);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -thick;
  mesh.receiveShadow = true;
  return mesh;
}

/** The sea: blue-green with small light waves. */
export function seaTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const pen = canvas.getContext('2d')!;
  const deep = pen.createLinearGradient(0, 0, 0, 512);
  deep.addColorStop(0, '#6cc6e6');
  deep.addColorStop(0.5, '#4eb0dc');
  deep.addColorStop(1, '#3d9fd2');
  pen.fillStyle = deep;
  pen.fillRect(0, 0, 512, 512);
  pen.strokeStyle = '#d8f3ff';
  pen.lineCap = 'round';
  for (let n = 0; n < 70; n++) {
    const x = (n * 197.3) % 500;
    const y = (n * 131.7) % 505;
    pen.globalAlpha = 0.16 + (n % 4) * 0.07;
    pen.lineWidth = 2;
    pen.beginPath();
    pen.moveTo(x, y);
    pen.quadraticCurveTo(x + 7, y - 4, x + 14, y);
    pen.quadraticCurveTo(x + 21, y + 4, x + 28, y);
    pen.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/**
 * The bottom of the harbour: a hilly sandbank of one by one, in the plane's own space, so that
 * islands come up while the water falls. Hollows are darker, as wet sand is.
 */
export function sandGeometry(): BufferGeometry {
  const sand = new PlaneGeometry(1, 1, 56, 56);
  const at = sand.getAttribute('position');
  const colors: number[] = [];
  const dry = new Color('#f3dca6');
  const wet = new Color('#d2ac6e');
  const mix = new Color();
  for (let n = 0; n < at.count; n++) {
    const x = at.getX(n) * 26;
    const y = at.getY(n) * 26;
    const hill =
      Math.sin(x * 0.9 + Math.sin(y * 0.6) * 1.3) * 0.5 +
      Math.sin(y * 1.25 - x * 0.35) * 0.35 +
      Math.sin((x + y) * 2.7) * 0.15;
    at.setZ(n, hill * 0.13);
    mix.lerpColors(wet, dry, Math.min(1, Math.max(0, hill * 0.6 + 0.55)));
    colors.push(mix.r, mix.g, mix.b);
  }
  sand.setAttribute('color', new Float32BufferAttribute(colors, 3));
  sand.computeVertexNormals();
  return sand;
}

/** A crab, about two wide: it comes out when the water is gone. */
export function makeCrab(kit: Kit): Mesh {
  return kit.bake('crab', () => {
    const crab = new Group();
    const shell = kit.mat('#e2553d');
    const dark = kit.mat('#b53a28');
    crab.add(kit.blob(shell, 0.8, 0.5, 0.58, 0, 0.55, 0));
    for (const side of [-1, 1]) {
      for (let n = 0; n < 3; n++)
        crab.add(
          kit.rod(
            dark,
            new Vector3(side * 0.55, 0.45, (n - 1) * 0.3),
            new Vector3(side * 1.1, 0.02, (n - 1) * 0.42),
            0.07,
          ),
        );
      crab.add(
        kit.rod(shell, new Vector3(side * 0.6, 0.6, 0.3), new Vector3(side * 1.1, 0.95, 0.5), 0.1),
        kit.blob(shell, 0.3, 0.24, 0.18, side * 1.18, 1.15, 0.52),
        kit.rod(
          dark,
          new Vector3(side * 0.24, 0.9, 0.35),
          new Vector3(side * 0.26, 1.2, 0.42),
          0.05,
        ),
        kit.blob(kit.mat('#fffaf0'), 0.17, 0.17, 0.17, side * 0.26, 1.28, 0.44),
        kit.blob(kit.mat('#26202c'), 0.08, 0.08, 0.08, side * 0.26, 1.29, 0.59),
      );
    }
    return crab;
  });
}
