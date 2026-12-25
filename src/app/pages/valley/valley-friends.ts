import { Color, Group, Mesh, MeshStandardMaterial, Object3D } from 'three';
import type { CreatureId } from '../../core/valley/lands';
import { ANIMAL_LOOKS, AnimalKind } from '../../shared/animals/animals';
import { Critter } from '../../shared/three/animals/critter';
import type { Kit } from '../../shared/three/toy-kit';

/*
 * The creatures who move into the valley, as little toy figures: each one is baked into a single
 * mesh that hops, turns and squashes as a whole, so a full land stays cheap to draw.
 */

/** How big a figure stands in the valley. */
const SIZE = 0.62;
const GOLD_FUR = new Color('#ffc93c');
const GOLD_LIGHT = new Color('#fff3bd');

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

function figure(id: CreatureId, golden: boolean): Object3D {
  const kind = id satisfies AnimalKind;
  const { root } = new Critter(kind);
  if (golden) gild(root, ANIMAL_LOOKS[kind].fur, ANIMAL_LOOKS[kind].light);
  return root;
}

/** A creature's figure with its feet at the origin, looking at the camera. */
export function buildFriend(kit: Kit, id: CreatureId, golden: boolean): Mesh {
  const mesh = kit.bake(`friend:${id}${golden ? '-gold' : ''}`, () => {
    const holder = new Group();
    holder.scale.setScalar(SIZE);
    holder.add(figure(id, golden));
    return holder;
  });
  mesh.castShadow = true;
  return mesh;
}
