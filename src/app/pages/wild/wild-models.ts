import type { Mesh } from 'three';
import type { Kit } from '../../shared/three/toy-kit';
import { type Build, fitted } from '../../shared/three/toy-things';
import type { KindId } from './wild-kinds';
import * as land from './wild-land-models';
import * as more from './wild-more-models';
import * as water from './wild-water-models';

const BUILD: Readonly<Record<KindId, Build>> = {
  ...land,
  ...water,
  ...more,
  frog: (kit) => land.frog(kit),
};
const NONE = { main: '', dark: '', pale: '' };

/** One of a kind: about one unit wide or tall, standing at y = 0 and facing the front. */
export function kindMesh(kit: Kit, id: KindId): Mesh {
  const mesh = kit.bake(`kind ${id}`, () => fitted(BUILD[id](kit, NONE)));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
