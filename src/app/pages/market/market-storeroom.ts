import {
  BackSide,
  CircleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  TorusGeometry,
  type Texture,
} from 'three';
import { Kit } from '../../shared/three/toy-kit';
import type { GoodId } from './market-levels';
import { buildGood } from './market-models';

/** A round room in the hollow tree: its middle and radius. */
interface Hollow {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}
const SHOP: Hollow = { x: 0, z: 1.2, radius: 4.6 };
const STORE: Hollow = { x: 9.6, z: 1.2, radius: 5.6 };
/** Where the shop's own wall ends: a beam stands there, and past it one looks into the store. */
const BEAM = { x: 3.98, z: 3.6 } as const;
/** Along the shop's right wall, by turn from its back: what stands on the high shelf. */
const HIGH_SHELF: readonly (readonly [number, GoodId])[] = [
  [0.98, 'teddy'],
  [1.13, 'honey'],
  [1.28, 'ball'],
  [1.43, 'cupcake'],
  [1.58, 'dragon'],
  [1.73, 'honey'],
];
const BARRELS = [
  [SHOP, 1.02, 0.62, 1.1],
  [SHOP, 1.42, 0.62, 1.15],
  [STORE, -0.75, 0.8, 1.15],
  [STORE, -0.2, 0.8, 1.1],
] as const;
const SACKS = [
  [SHOP, 1.22, 0.75, 1],
  [SHOP, 1.66, 0.72, 1.05],
  [STORE, -1.05, 1, 1.1],
  [STORE, -0.48, 1.1, 1.2],
] as const;

/**
 * The rest of Olli's shop: a high shelf, barrels and sacks along the right wall, and past a beam
 * his storeroom, the next hollow of the tree. A wide screen looks there behind the controls.
 */
export function buildStoreroom(kit: Kit, bark: Texture): Group {
  const room = new Group();
  const wall = new Mesh(
    new CylinderGeometry(STORE.radius, STORE.radius, 9, 40, 1, true, Math.PI * 0.4, Math.PI * 1.2),
    new MeshStandardMaterial({ map: bark, side: BackSide, roughness: 0.95, color: '#c9b3a0' }),
  );
  wall.position.set(STORE.x, 3.2, STORE.z);
  const floor = new Mesh(new CircleGeometry(STORE.radius + 4, 36), kit.mat('#84552e'));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(STORE.x, -0.02, STORE.z + 2);
  room.add(
    wall,
    floor,
    kit.bake('storeroom', () => stock(kit)),
  );
  // The goods bring their own baked colours, so they stay out of the bake above.
  for (const [turn, id] of HIGH_SHELF) {
    const good = buildGood(kit, id);
    good.scale.setScalar(0.9);
    room.add(onWall(SHOP, turn, 3.77, 0.3, good));
  }
  return room;
}

/** Puts something on a hollow's wall, `turn` radians right of its back, facing into the room. */
function onWall(hollow: Hollow, turn: number, y: number, inset: number, what: Object3D) {
  const reach = hollow.radius - inset;
  what.position.set(hollow.x + Math.sin(turn) * reach, y, hollow.z - Math.cos(turn) * reach);
  what.rotation.y = -turn;
  return what;
}

function stock(kit: Kit): Object3D {
  const group = new Group();
  const beam = new Mesh(kit.cylinder, kit.mat('#5d3a22'));
  beam.scale.set(0.26, 9, 0.26);
  beam.position.set(BEAM.x, 3.4, BEAM.z);
  group.add(beam);

  for (const [turn] of HIGH_SHELF) {
    group.add(onWall(SHOP, turn, 3.72, 0.24, new Mesh(plank(kit), kit.mat('#c08a58'))));
  }

  // Barrels with two iron bands each, and sacks of flour tied at the neck.
  const band = kit.shape('band', () => new TorusGeometry(0.45, 0.027, 6, 24).rotateX(Math.PI / 2));
  const cask = kit.shape('barrel', () => new CylinderGeometry(0.44, 0.44, 1.05, 18));
  for (const [hollow, turn, inset, size] of BARRELS) {
    const barrel = new Group();
    const body = new Mesh(cask, kit.mat('#a0683a'));
    body.position.y = 0.53;
    const lid = new Mesh(kit.disc, kit.mat('#c9955f'));
    lid.rotation.x = -Math.PI / 2;
    lid.scale.setScalar(0.41);
    lid.position.y = 1.06;
    barrel.add(body, lid);
    for (const y of [0.25, 0.82]) {
      const iron = new Mesh(band, kit.mat('#8d8f99'));
      iron.position.y = y;
      barrel.add(iron);
    }
    barrel.scale.setScalar(size);
    group.add(onWall(hollow, turn, 0, inset, barrel));
  }
  const linen = kit.mat('#e2cfa9');
  for (const [hollow, turn, inset, size] of SACKS) {
    const sack = new Group();
    sack.add(
      kit.blob(linen, 0.42, 0.46, 0.36, 0, 0.42, 0),
      kit.blob(linen, 0.2, 0.17, 0.17, 0, 0.92, 0),
      kit.can(kit.mat('#c4586a'), 0.17, 0.07, 0, 0.82, 0),
    );
    sack.scale.setScalar(size);
    group.add(onWall(hollow, turn, 0, inset, sack));
  }
  return group;
}

function plank(kit: Kit) {
  return kit.shape('plank', () => {
    const board = new CylinderGeometry(1, 1, 1, 4, 1).rotateY(Math.PI / 4);
    return board.scale(0.5, 0.08, 0.3);
  });
}
