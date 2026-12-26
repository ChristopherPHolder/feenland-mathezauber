import { renderPictureSheet } from '../../shared/three/picture-sheet';
import { KINDS } from './wild-kinds';
import { kindMesh } from './wild-models';
import { SHEET_COLUMNS } from './wild-picture';

/** Draws the picture sheet of the plants and animals; only `scripts/wild-kinds.cjs` calls it. */
export const renderKindSheet = (): string =>
  renderPictureSheet(
    KINDS.map((id) => (kit) => kindMesh(kit, id)),
    SHEET_COLUMNS,
  );
