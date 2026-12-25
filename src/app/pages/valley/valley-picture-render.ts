import { Group } from 'three';
import { CreatureId, LandId, landOf, ThingId } from '../../core/valley/lands';
import { framed, PortraitStudio } from '../../shared/three/portrait-studio';
import { SoftParts } from '../../shared/archipelago/soft-parts';
import { Kit } from '../../shared/three/toy-kit';
import { buildFriend } from './valley-friends';
import type { Spot } from './valley-layout';
import { SCENERY } from './valley-scenery';
import { buildThing } from './valley-things';

type Pictures = Record<string, string>;
/** Lets the page breathe between two pictures. */
const breathe = () => new Promise((resolve) => setTimeout(resolve, 0));

function openStudio(size: number) {
  const studio = new PortraitStudio(size);
  studio.camera.position.set(0, 0.9, 4);
  studio.camera.lookAt(0, 0, 0);
  return studio;
}

/** A picture of everything a land has: its things, its creatures and their golden twins. */
export async function renderLand(land: LandId, size = 192): Promise<Pictures> {
  const studio = openStudio(size);
  const kit = new Kit();
  const pictures: Pictures = {};
  const { things, creatures } = landOf(land);
  for (const { id } of things) {
    pictures[id] = studio.shoot(framed(buildThing(kit, id as ThingId), 1.9));
    await breathe();
  }
  for (const { id } of creatures) {
    for (const golden of [false, true])
      pictures[golden ? `${id}-gold` : id] = studio.shoot(
        framed(buildFriend(kit, id as CreatureId, golden), 1.85),
      );
    await breathe();
  }
  studio.close();
  kit.dispose();
  return pictures;
}

/** What stands on the little picture of a land: at the back, in front on the left, on the right. */
const SIGHTS: Record<LandId, readonly [ThingId, ThingId, ThingId]> = {
  meadow: ['tree', 'flowers', 'mushroom'],
  lagoon: ['palm', 'sandcastle', 'parasol'],
  snow: ['fir', 'igloo', 'snowman'],
  cave: ['gemtree', 'glowshroom', 'crystals'],
  sky: ['rainbow', 'cloudflowers', 'starlamp'],
};
const PLACES: readonly Spot[] = [
  [0.05, 0, -0.5],
  [-0.72, 0, 0.42],
  [0.72, 0, 0.42],
];

/** Each land as a little island with its best-known things on it. */
export async function renderIslands(lands: readonly LandId[], size = 192): Promise<Pictures> {
  const studio = openStudio(size);
  studio.camera.position.set(0, 1.7, 3.7);
  studio.camera.lookAt(0, 0, 0);
  const kit = new Kit();
  const pictures: Pictures = {};
  for (const land of lands) {
    const p = new SoftParts(kit);
    const { ground, rim } = SCENERY[land];
    p.ball(ground[1], [0, -0.24, 0], [1.62, 0.3, 1.16]);
    p.ball(rim, [0, -0.12, 0], [1.56, 0.17, 1.1]);
    p.ball(ground[0], [0, -0.05, 0], [1.46, 0.13, 1.02]);
    const island = new Group();
    island.add(p.group);
    SIGHTS[land].forEach((id, index) => {
      const thing = buildThing(kit, id);
      const [x, y, z] = PLACES[index]!;
      thing.position.set(x, y, z);
      thing.scale.setScalar(index ? 0.78 : 1);
      island.add(thing);
    });
    pictures[land] = studio.shoot(framed(island, 2.05));
    await breathe();
  }
  studio.close();
  kit.dispose();
  return pictures;
}
