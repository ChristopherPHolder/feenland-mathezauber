import { renderPictureSheet } from '../../shared/three/picture-sheet';
import { thingMesh } from './picky-models';
import { SHEET_COLUMNS } from '../../shared/toys/toy-list';
import { THINGS } from './picky-things';

/** Everything that can be on the table, as pictures. Only `scripts/picky-things.cjs` calls it. */
export const renderThingSheet = (): string =>
  renderPictureSheet(
    THINGS.map((id) => (kit) => thingMesh(kit, id)),
    SHEET_COLUMNS,
  );
