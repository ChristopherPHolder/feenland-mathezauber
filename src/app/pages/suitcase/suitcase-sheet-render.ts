import { renderPictureSheet } from '../../shared/three/picture-sheet';
import { thingMesh } from './suitcase-models';
import { SHEET, SHEET_COLUMNS } from './suitcase-things';

/** The things on the shelf as pictures. Only `scripts/suitcase-things.cjs` calls it. */
export const renderThingSheet = (): string =>
  renderPictureSheet(
    SHEET.map((one) => (kit) => thingMesh(kit, one)),
    SHEET_COLUMNS,
  );
