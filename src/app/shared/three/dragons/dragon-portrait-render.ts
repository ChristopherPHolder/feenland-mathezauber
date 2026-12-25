import type { Dragon } from '../../../core/dragons/dragons';
import { Outfit, Treasure } from '../../../core/dragons/treasures';
import { framed, PortraitStudio } from '../portrait-studio';
import { DragonModel } from './dragon-model';
import { buildTreasure } from './dragon-treasures';

/** A picture of each dragon in its form and outfit, for the dragon book and the home screen. */
export function renderPortraits(
  dragons: readonly Dragon[],
  stageOf: (dragon: Dragon) => number = () => 0,
  outfitOf: (dragon: Dragon) => Outfit = () => ({}),
  size = 256,
): Record<string, string> {
  const studio = new PortraitStudio(size);
  studio.camera.position.set(0.9, 1.35, 4);
  studio.camera.lookAt(0, 0.85, 0);
  const pictures: Record<string, string> = {};
  for (const dragon of dragons) {
    const stage = stageOf(dragon);
    const outfit = outfitOf(dragon);
    const model = new DragonModel(dragon, stage, outfit);
    model.root.rotation.y = -0.35;
    // Taller forms are framed further out, so their heads and wings stay in the picture, and so
    // does a dragon with a hat on.
    model.root.scale.setScalar(([1, 0.88, 0.74][stage] ?? 1) * (outfit.head ? 0.88 : 1));
    model.root.position.y = [0, 0.04, 0.12][stage] ?? 0;
    model.update(0.2, false, true);
    pictures[dragon.id] = studio.shoot(model.root);
  }
  studio.close();
  return pictures;
}

/** A picture of each treasure on its own, filling its frame. */
export function renderTreasures(
  treasures: readonly Treasure[],
  size = 160,
): Record<string, string> {
  const studio = new PortraitStudio(size);
  studio.camera.position.set(0, 1.1, 4);
  studio.camera.lookAt(0, 0, 0);
  const pictures: Record<string, string> = {};
  for (const { id } of treasures) {
    const model = buildTreasure(id);
    model.rotation.y = -0.3;
    pictures[id] = studio.shoot(framed(model));
  }
  studio.close();
  return pictures;
}
