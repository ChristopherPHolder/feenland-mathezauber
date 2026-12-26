import type { Shot } from './globe-art';
import { spotAt } from './globe-geo';
import { ANIMAL_HOME, type Animal, type Landmark, LANDMARK_AT } from './globe-places';

/** The photo every level leaves in the album, by the number in its id: somebody or something from what it is about. */
export const ALBUM = [
  'lion',
  'polarbear',
  'zebra',
  'kangaroo',
  'whale',
  'panda',
  'llama',
  'walrus',
  'taj',
  'liberty',
  'ibex',
  'eiffel',
  'gate',
  'pyramids',
  // From here on in the order the levels came.
  'penguin',
  'lemur',
  'wall',
  'kili',
  'colosseum',
  'machu',
] as const satisfies readonly (Animal | Landmark)[];

export function albumShot(stage: number): Shot {
  const subject = ALBUM[stage - 1]!;
  const place =
    subject in LANDMARK_AT ? LANDMARK_AT[subject as Landmark] : ANIMAL_HOME[subject as Animal].at;
  return { place, spot: spotAt(place), subject, flag: null };
}
