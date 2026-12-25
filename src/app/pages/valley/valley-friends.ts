import { Color, Group, Mesh, MeshStandardMaterial, Object3D } from 'three';
import type { CreatureId } from '../../core/valley/lands';
import { ANIMAL_LOOKS, AnimalKind, ANIMALS } from '../../shared/animals/animals';
import { SoftParts } from '../../shared/archipelago/soft-parts';
import { Critter } from '../../shared/three/animals/critter';
import type { Kit } from '../../shared/three/toy-kit';
import { CAVE_CREATURES } from './models/cave';
import type { CreatureModel } from './models/face';
import { LAGOON_CREATURES } from './models/lagoon';
import { SKY_CREATURES } from './models/sky';
import { SNOW_CREATURES } from './models/snow';

/*
 * The creatures who move into the valley, as little toy figures: each one is baked into a single
 * mesh that hops, turns and squashes as a whole, so a full land stays cheap to draw.
 */

/** How big a figure stands in the valley. */
const SIZE = 0.62;
const GOLD = '#ffc93c';
const PALE_GOLD = '#fff3bd';
const GOLD_FUR = new Color(GOLD);
const GOLD_LIGHT = new Color(PALE_GOLD);

/** The creatures with a model of their own; the others are the animals games share. */
const OWN: Readonly<Partial<Record<CreatureId, CreatureModel>>> = {
  ...LAGOON_CREATURES,
  ...SNOW_CREATURES,
  ...CAVE_CREATURES,
  ...SKY_CREATURES,
};
type Shared = Exclude<
  CreatureId,
  | keyof typeof LAGOON_CREATURES
  | keyof typeof SNOW_CREATURES
  | keyof typeof CAVE_CREATURES
  | keyof typeof SKY_CREATURES
>;
const isShared = (id: CreatureId): id is Shared & AnimalKind =>
  !OWN[id] && (ANIMALS as readonly string[]).includes(id);

/** The golden twin: fur and tummy turn to gold, the face stays the same. */
function gild(root: Object3D, fur: string, light: string) {
  const from = new Color(fur);
  const pale = new Color(light);
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const { color } = object.material as MeshStandardMaterial;
    if (color.equals(from)) color.copy(GOLD_FUR);
    else if (color.equals(pale)) color.copy(GOLD_LIGHT);
  });
}

function figure(kit: Kit, id: CreatureId, golden: boolean): Object3D {
  if (isShared(id)) {
    const { root } = new Critter(id);
    if (golden) gild(root, ANIMAL_LOOKS[id].fur, ANIMAL_LOOKS[id].light);
    return root;
  }
  const { fur, light, draw } = OWN[id]!;
  const parts = new SoftParts(kit);
  draw(parts, golden ? GOLD : fur, golden ? PALE_GOLD : light);
  return parts.group;
}

/** A creature's figure with its feet at the origin, looking at the camera. */
export function buildFriend(kit: Kit, id: CreatureId, golden: boolean): Mesh {
  const mesh = kit.bake(`friend:${id}${golden ? '-gold' : ''}`, () => {
    const holder = new Group();
    holder.scale.setScalar(SIZE);
    holder.add(figure(kit, id, golden));
    return holder;
  });
  mesh.castShadow = true;
  return mesh;
}
