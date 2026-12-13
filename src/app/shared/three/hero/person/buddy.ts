import type { AvatarDragon, AvatarSpec } from '@feenland/ui';
import { mixColour } from '@feenland/ui';
import type { Mesh } from 'three';
import type { Dragon } from '../../../../core/dragons/dragons';
import { DragonModel } from '../../dragons/dragon-model';

/** Each dragon family's accent: horns, claws and the tail tip, as in the hatchery. */
const ACCENTS: Readonly<Record<AvatarDragon, string>> = {
  fire: '#ffd43f',
  water: '#1d6fb3',
  leaf: '#2f7d3a',
  star: '#ffd43f',
  cloud: '#d6e6f8',
  rainbow: '#7a51b0',
};

/** The rider's dragon as a hatchery dragon: their family, painted in their colour. */
export function riderDragon(spec: AvatarSpec): Dragon {
  const body = spec.dragonColour;
  return {
    id: `rider-${spec.dragon}`,
    element: spec.dragon,
    starlight: false,
    body,
    belly: mixColour(body, '#fff8e8', 0.72),
    wing: mixColour(body, '#fffefb', 0.38),
    accent: ACCENTS[spec.dragon] ?? ACCENTS.fire,
    shell: mixColour(body, '#fffefb', 0.8),
    spots: body,
  };
}

/**
 * The rider's dragon as a hatchling: their companion, who sits beside them in the creator and
 * flies at their shoulder in the games. About 0.9 tall at scale 1; scale it to taste.
 */
export function buildBuddy(spec: AvatarSpec): DragonModel {
  const buddy = new DragonModel(riderDragon(spec), 0);
  buddy.root.traverse((object) => {
    if ((object as Mesh).isMesh) (object as Mesh).castShadow = true;
  });
  return buddy;
}
