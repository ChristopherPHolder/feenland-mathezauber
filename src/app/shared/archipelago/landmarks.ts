import { Box3, Group, type Mesh, type Object3D } from 'three';
import type { Kit } from '../three/toy-kit';
import { GOLD, INK } from './figures';
import { Parts } from './parts';
import { addPlant } from './plants';
import { CALENDAR_LANDS } from './scenes/calendar-lands';
import { CASTLE_LANDS } from './scenes/castle-lands';
import { CLOUD_LANDS } from './scenes/cloud-lands';
import { DEEP_LANDS } from './scenes/deep-lands';
import { ICE_LANDS } from './scenes/ice-lands';
import { LEAF_LANDS } from './scenes/leaf-lands';
import { NIGHT_LANDS } from './scenes/night-lands';
import { PASTURE_LANDS } from './scenes/pasture-lands';
import { DARK_WOOD, type MoverKind, type Scene, WOOD } from './scenes/scene';
import { TURTLE_LANDS } from './scenes/turtle-lands';
import { VILLAGE_LANDS } from './scenes/village-lands';
import { WASH_LANDS } from './scenes/wash-lands';
import { AWAKE_LANDS } from './scenes/awake-lands';
import { PLANETS_LANDS } from './scenes/planets-lands';
import { GLOBE_LANDS } from './scenes/globe-lands';
import { ROBOTS_LANDS } from './scenes/robots-lands';
import { DIG_LANDS } from './scenes/dig-lands';
import { NUTS_LANDS } from './scenes/nuts-lands';
import { BALL_LANDS } from './scenes/ball-lands';
import { PICKY_LANDS } from './scenes/picky-lands';
import { POPUP_LANDS } from './scenes/popup-lands';
import { XRAY_LANDS } from './scenes/xray-lands';
import { WILD_LANDS } from './scenes/wild-lands';
import { HOTEL_LANDS } from './scenes/hotel-lands';
import { PAINT_LANDS } from './scenes/paint-lands';
import { MAZE_LANDS } from './scenes/maze-lands';
import { AGENT_LANDS } from './scenes/agent-lands';
import { FARM_LANDS } from './scenes/farm-lands';
import { COG_LANDS } from './scenes/cog-lands';
import { TUB_LANDS } from './scenes/tub-lands';
import { RAY_LANDS } from './scenes/ray-lands';
import { MUSEUM_LANDS } from './scenes/museum-lands';
import { VOLT_LANDS } from './scenes/volt-lands';
import { SNOW_LANDS } from './scenes/snow-lands';
import { WATER_LANDS } from './scenes/water-lands';
import { hashOf } from './island';
import { seeded } from '../../core/random';

/** A part of a landmark that keeps moving. */
export interface Mover {
  readonly object: Object3D;
  readonly kind: MoverKind;
  readonly speed: number;
  readonly amount: number;
}

/** A round patch of ground that is taken, measured from the landmark's own origin. */
export interface Clearing {
  readonly x: number;
  readonly z: number;
  readonly r: number;
}

export interface Landmark {
  readonly root: Group;
  readonly movers: readonly Mover[];
  /** The ground its figures and buildings stand on, so nothing else grows through them. */
  readonly footprint: readonly Clearing[];
}

/** Every game's own world, by the game's id. */
const SCENES: Readonly<Record<string, Scene>> = {
  ...CALENDAR_LANDS,
  ...CASTLE_LANDS,
  ...NIGHT_LANDS,
  ...ICE_LANDS,
  ...CLOUD_LANDS,
  ...DEEP_LANDS,
  ...LEAF_LANDS,
  ...PASTURE_LANDS,
  ...TURTLE_LANDS,
  ...VILLAGE_LANDS,
  ...WASH_LANDS,
  ...AWAKE_LANDS,
  ...PLANETS_LANDS,
  ...GLOBE_LANDS,
  ...ROBOTS_LANDS,
  ...DIG_LANDS,
  ...SNOW_LANDS,
  ...NUTS_LANDS,
  ...BALL_LANDS,
  ...PICKY_LANDS,
  ...POPUP_LANDS,
  ...XRAY_LANDS,
  ...WILD_LANDS,
  ...VOLT_LANDS,
  ...HOTEL_LANDS,
  ...PAINT_LANDS,
  ...MAZE_LANDS,
  ...FARM_LANDS,
  ...AGENT_LANDS,
  ...COG_LANDS,
  ...TUB_LANDS,
  ...RAY_LANDS,
  ...MUSEUM_LANDS,
  ...WATER_LANDS,
};

/** A treasure chest on the last islet, or the golden cup once every star is won. */
const treasure: Scene = (p, move) => {
  p.box('#9c6234', [0, 0.55, 0], [2.4, 1.1, 1.35]);
  for (const x of [-1, 0, 1]) p.box(GOLD, [x, 0.56, 0], [0.18, 1.16, 1.42]);
  for (let coin = 0; coin < 22; coin++) {
    const a = coin * 2.4;
    const r = 0.95 * Math.sqrt(coin / 22);
    p.ball(
      coin % 4 ? GOLD : ['#ff6f91', '#67d5f5', '#8fe07c'][coin % 3]!,
      [Math.cos(a) * r, 1.32 - r * 0.16, Math.sin(a) * r * 0.5],
      [0.18, 0.12, 0.18],
    );
  }
  p.can('#b06f3c', [0, 1.75, -0.62], 0.66, 2.4, [0, 0, Math.PI / 2]);
  for (const x of [-1, 0, 1]) p.can(GOLD, [x, 1.75, -0.62], 0.7, 0.18, [0, 0, Math.PI / 2]);
  const lock = move('sway', 1.8, 0.09);
  lock.ring('#c5ccda', [0, 1.02, 0.85], 0.27, 0.075, undefined, 0.5);
  lock
    .box('#ffd95e', [0, 0.72, 0.85], [0.82, 0.68, 0.26])
    .ball(INK, [0, 0.78, 1], [0.1, 0.1, 0.05])
    .box(INK, [0, 0.62, 1], [0.08, 0.2, 0.05]);
};
const cup: Scene = (p, move) => {
  p.box('#f2e4c6', [0, 0.25, 0], [1.6, 0.5, 1.2]).box('#fff6e2', [0, 0.6, 0], [1.2, 0.24, 0.9]);
  const gold = move('bob', 1.6, 0.05);
  gold.can('#ffbf2e', [0, 0.85, 0], 0.4, 0.2).can(GOLD, [0, 1.15, 0], 0.14, 0.5);
  gold
    .dome(GOLD, [0, 2.1, 0], [0.78, 0.85, 0.78], [Math.PI, 0, 0])
    .ring('#ffe48a', [0, 2.1, 0], 0.76, 0.08, [Math.PI / 2, 0, 0]);
  for (const side of [-1, 1]) gold.ring('#ffbf2e', [side * 0.82, 1.75, 0], 0.3, 0.08);
  gold.star('#fff6cf', [0, 1.72, 0.72], 0.3);
  gold.star(GOLD, [0, 2.85, 0], 0.4);
};

/** A game that has no landmark yet gets a friendly signpost with a star. */
const signpost: Scene = (p, move) => {
  p.rod(DARK_WOOD, [0, 0, 0], [0, 2, 0], 0.12).box(WOOD, [0.2, 1.6, 0.1], [1.7, 0.55, 0.16]);
  move('bob', 1.8, 0.1).star(GOLD, [0, 2.7, 0], 0.6);
};

/** Where a group's parts touch or nearly touch the ground, as circles along each part. */
function footprintOf(group: Group): Clearing[] {
  group.updateMatrixWorld(true);
  const box = new Box3();
  return group.children.flatMap((part) => {
    box.setFromObject(part);
    // Painted ground is there to be stood on, and what floats high up is out of the way.
    if (box.max.y < 0.16 || box.min.y > 1.9) return [];
    const wide = (box.max.x - box.min.x) / 2;
    const deep = (box.max.z - box.min.z) / 2;
    const r = Math.max(0.12, Math.min(wide, deep));
    const steps = Math.min(9, Math.ceil(Math.max(wide, deep) / r));
    const x = (box.max.x + box.min.x) / 2;
    const z = (box.max.z + box.min.z) / 2;
    return Array.from({ length: steps }, (_, index) => {
      const along = steps > 1 ? (index / (steps - 1)) * 2 - 1 : 0;
      return wide > deep
        ? { x: x + along * (wide - r), z, r }
        : { x, z: z + along * (deep - r), r };
    });
  });
}

function build(kit: Kit, key: string, make: Scene): Landmark {
  const root = new Group();
  const movers: Mover[] = [];
  const moving: Parts[] = [];
  const still = new Parts(kit);
  const random = seeded(hashOf(key));
  make(
    still,
    (kind, speed, amount) => {
      const parts = new Parts(kit);
      moving.push(parts);
      movers.push({ object: parts.group, kind, speed, amount });
      return parts;
    },
    (plant, x, z, size = 1) => addPlant(still, plant, x, 0, z, size, random),
  );
  const footprint = [still, ...moving].flatMap(({ group }) => footprintOf(group));
  const bake = (name: string, group: Group): Mesh => {
    const mesh = kit.bake(name, () => group);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };
  root.add(bake(`${key}-still`, still.group));
  const baked = moving.map((parts, index) => {
    const mesh = bake(`${key}-${index}`, parts.group);
    root.add(mesh);
    return { ...movers[index]!, object: mesh };
  });
  return { root, movers: baked, footprint };
}

export const buildLandmark = (kit: Kit, id: string): Landmark =>
  build(kit, `landmark-${id}`, SCENES[id] ?? signpost);
export const buildTreasure = (kit: Kit, won: boolean): Landmark =>
  build(kit, won ? 'map-cup' : 'map-treasure', won ? cup : treasure);

/** The games with a landmark of their own. */
export const LANDMARKS = Object.keys(SCENES);

/** Moves a landmark's living parts to where they are at scene time `t`. */
export function animateLandmark(landmark: Landmark, t: number, calm: boolean) {
  for (const { object, kind, speed, amount } of landmark.movers) {
    const wave = calm ? 0 : Math.sin(t * speed);
    if (kind === 'bob') object.position.y = Math.abs(wave) * amount;
    else if (kind === 'sway') object.rotation.z = wave * amount * 0.6;
    else if (kind === 'ride') object.position.set(wave * amount, wave * amount * 0.15, 0);
    else if (kind === 'spin') object.rotation.y = calm ? 0 : t * speed;
    else object.scale.setScalar(1 + wave * amount * 0.35);
  }
}
