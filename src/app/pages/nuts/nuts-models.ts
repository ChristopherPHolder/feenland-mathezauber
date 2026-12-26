import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  type MeshBasicMaterial,
  SphereGeometry,
} from 'three';
import type { Bit } from '../../shared/bits/bits';
import { solids } from '../../shared/bits/bits-solid';
import type { Kit } from '../../shared/three/toy-kit';
import type { PartId } from './nuts-machine';
import type { NutKind } from './nuts-stages';
import { SKY } from './nuts-looks';
import {
  basketBack,
  basketFront,
  labelBits,
  leafBits,
  nutBits,
  oakBits,
  partBits,
  pegBits,
  ropeBits,
  slotBits,
  squirrelBits,
  standBits,
} from './nuts-things';

/** Baked into one mesh that throws a shadow and catches those of others. */
function made(kit: Kit, key: string, bits: () => readonly Bit[], shade = true): Mesh {
  const mesh = kit.bake(key, () => {
    const root = solids(kit, bits());
    // Small round things need no fine ball.
    const lump = kit.shape('lump', () => new SphereGeometry(1, 14, 9));
    root.traverse((one) => {
      if (one instanceof Mesh && one.geometry === kit.ball && one.scale.x < 0.4)
        one.geometry = lump;
    });
    return root;
  });
  mesh.castShadow = mesh.receiveShadow = shade;
  return mesh;
}
export const makePart = (kit: Kit, id: PartId, fixed: boolean, awake = false): Mesh =>
  made(kit, `part ${id} ${fixed} ${awake}`, () => partBits(id, fixed, awake));
/** From the first corner, which is at zero. */
export const makeRope = (kit: Kit, x: number, y: number): Mesh =>
  made(kit, `rope ${x} ${y}`, () => ropeBits([0, 0], [x, y]), false);
export const makeSlot = (kit: Kit): Mesh => made(kit, 'slot', () => slotBits, false);
export const makePeg = (kit: Kit): Mesh => made(kit, 'peg', () => pegBits);
export const makeNut = (kit: Kit, kind: NutKind, gold: boolean): Mesh =>
  made(kit, gold ? 'nut gold' : `nut ${kind}`, () => nutBits(kind, gold));
export const makeOak = (kit: Kit, rows: number, drop: number, ground: number): Mesh =>
  made(kit, `oak ${rows}`, () => oakBits(rows, drop, ground));
export const makeStand = (kit: Kit): Mesh => {
  const mesh = made(kit, 'stand', () => standBits);
  // It lies flat on the moss: a shadow would make it float.
  mesh.castShadow = false;
  return mesh;
};
export const makeLeaf = (kit: Kit, color: string): Mesh =>
  made(kit, `leaf ${color}`, () => leafBits(color), false);
export const makeDrawing = (kit: Kit, key: string, bits: () => readonly Bit[]): Mesh =>
  made(kit, key, bits, false);

/** A basket and what it is for: a kind of nut, a number, or nothing. */
export function makeBasket(kit: Kit, what: NutKind | number | null): Group {
  const root = new Group();
  root.add(
    made(kit, 'basket back', () => basketBack),
    made(kit, 'basket front', () => basketFront),
  );
  root.children[1]!.position.z = 0.4;
  if (what === null) return root;
  const label = made(kit, 'label', () => labelBits, false);
  label.position.z = 0.4;
  root.add(label);
  if (typeof what === 'string') {
    const nut = made(kit, `nut ${what}`, () => nutBits(what), false);
    nut.scale.setScalar(0.8);
    nut.position.set(0, 0.185, 0.72);
    root.add(nut);
  } else {
    const number = makeNumber(kit, what);
    number.position.set(0, 0.185, 0.76);
    number.scale.setScalar(0.42);
    root.add(number);
  }
  return root;
}
/** A number, one unit high. */
export function makeNumber(kit: Kit, n: number, round = false): Mesh {
  const style = round
    ? ({ width: 128, height: 128, fill: '#ffffff', border: '#33241a', radius: 0.5 } as const)
    : ({ width: 128, height: 128 } as const);
  return new Mesh(
    kit.plane,
    kit.label(`${n} ${round}`, `${n}`, { ...style, weight: 600, ink: '#33241a' }),
  );
}

/** The squirrel, glad or sad. Its feet at zero. */
export class SquirrelModel {
  readonly root = new Group();
  private readonly happy: Mesh;
  private readonly sorry: Mesh;
  readonly basket: Group;
  constructor(kit: Kit) {
    this.happy = made(kit, 'squirrel', () => squirrelBits());
    this.sorry = made(kit, 'squirrel sad', () => squirrelBits(true));
    for (const one of [this.happy, this.sorry]) one.position.z = -0.2;
    this.basket = makeBasket(kit, null);
    // The squirrel itself is behind the rim, not the dark inside.
    this.basket.children[0]!.visible = false;
    this.root.add(this.happy, this.sorry, this.basket);
    this.looks(false);
  }
  looks(sad: boolean) {
    this.happy.visible = !sad;
    this.sorry.visible = sad;
  }
}

/** The sky: one unit high, light by itself. */
export function makeSky(kit: Kit, material: MeshBasicMaterial): Mesh {
  const geometry = kit.shape('sky', () => {
    const sheet = new BufferGeometry();
    sheet.setAttribute(
      'position',
      new Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3),
    );
    const [low, high] = [kit.mat(SKY.low).color, kit.mat(SKY.high).color];
    sheet.setAttribute(
      'color',
      new Float32BufferAttribute(
        [low, low, high, high].flatMap(({ r, g, b }) => [r, g, b]),
        3,
      ),
    );
    sheet.setIndex([0, 1, 2, 0, 2, 3]);
    return sheet;
  });
  return new Mesh(geometry, material);
}
