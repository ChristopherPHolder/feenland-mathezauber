import { LocaleService } from '../../core/locale';
import { BrickId, Taps, valueOf, Wall } from './number-wall';
import { wallText } from './wall-text';

/** What a screen reader says about a brick, in the 3D castle and in the flat scene. */
export function brickLabel(
  i: LocaleService,
  wall: Wall,
  brick: BrickId,
  taps: Taps,
  { gap, entry }: { gap: boolean; entry: string },
): string {
  const spot = { r: wall.rows.length - brick.row, c: brick.col + 1 };
  if (gap)
    return (
      wallText(i, 'wallBrickEmpty', spot) +
      (entry ? ' · ' + wallText(i, 'wallEntry', { n: entry }) : '')
    );
  const n = valueOf(wall, brick);
  if (taps === 'bottom' && brick.row === 0)
    return wallText(i, 'wallBrickLoose', { n, c: spot.c, total: wall.rows[0]!.length });
  return wallText(i, taps === 'all' ? 'wallBrickPlace' : 'wallBrickValue', { n, ...spot });
}
