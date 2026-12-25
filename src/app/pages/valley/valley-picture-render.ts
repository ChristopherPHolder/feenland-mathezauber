import type { CreatureId, ThingId } from '../../core/valley/lands';
import { LandId, landOf } from '../../core/valley/lands';
import { framed, PortraitStudio } from '../../shared/three/portrait-studio';
import { Kit } from '../../shared/three/toy-kit';
import { buildFriend } from './valley-friends';
import { buildThing } from './valley-things';

/** A picture of everything a land has: its things, its creatures and their golden twins. */
export function renderLand(land: LandId, size = 192): Record<string, string> {
  const studio = new PortraitStudio(size);
  studio.camera.position.set(0, 0.9, 4);
  studio.camera.lookAt(0, 0, 0);
  const kit = new Kit();
  const pictures: Record<string, string> = {};
  const { things, creatures } = landOf(land);
  for (const { id } of things)
    pictures[id] = studio.shoot(framed(buildThing(kit, id as ThingId), 1.9));
  for (const { id } of creatures)
    for (const golden of [false, true])
      pictures[golden ? `${id}-gold` : id] = studio.shoot(
        framed(buildFriend(kit, id as CreatureId, golden), 1.95),
      );
  studio.close();
  kit.dispose();
  return pictures;
}
