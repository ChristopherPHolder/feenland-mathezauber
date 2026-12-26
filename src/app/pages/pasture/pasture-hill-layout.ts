import { PITCH, project, worldX, worldZ, type Layout, type Rect } from './pasture-layout';
import type { Meadow } from './pasture-scores';

/** A place for one meadow on the hillside, in the world: its middle. */
export interface Slot {
  readonly x: number;
  readonly z: number;
}
export interface HillLayout extends Layout {
  readonly slots: readonly Slot[];
}
/** How much of its slot a meadow fills. */
const FILL = { wide: 0.78, deep: 0.66, tile: 0.2 };

/** All the plots in rows on one hill, as big as the box allows. */
export function hillLayout(boxWidth: number, boxHeight: number, count: number): HillLayout {
  const width = boxWidth || 366;
  const height = boxHeight || 480;
  const crest = Math.max(34, height * 0.13);
  const sin = Math.sin(PITCH);
  const best = [3, 4, 5, 7, 10]
    .map((cols) => {
      const rows = Math.ceil(count / cols);
      const scale = Math.min(
        (width - 10) / (cols * 1.02),
        (height - crest - 6) / ((rows + 0.18) * sin),
      );
      return { cols, rows, scale };
    })
    .reduce((a, b) => (b.scale > a.scale ? b : a));
  const { cols, rows, scale } = best;
  const grid = { cols, rows };
  const slots = Array.from({ length: count }, (_, n) => {
    const row = Math.floor(n / cols);
    // The last row stands in the middle when it is not full.
    const inRow = Math.min(cols, count - row * cols);
    // Every other row a little aside, so it is a hillside and not a table.
    const aside = (cols - inRow) / 2 + (row % 2 ? 0.04 : -0.04);
    return {
      x: worldX(grid, (n % cols) + 0.5 + aside),
      z: worldZ(grid, row + 0.5 + (((n % cols) * 7) % 3) * 0.04 - 0.04),
    };
  });
  return {
    width,
    height,
    grid,
    wide: false,
    scale,
    cx: width / 2,
    cy: crest + 2 + (height - crest) / 2 + scale * 0.08,
    crest,
    bubble: { x: 0, y: 0, width: 0, height: 0 },
    dragon: { x: -999, y: -999, size: 0 },
    slots,
  };
}
/** How big a tile of this meadow is, in slots. */
export const tileSize = ({ cols, rows }: Pick<Meadow, 'cols' | 'rows'>): number =>
  Math.min(FILL.wide / cols, FILL.deep / rows, FILL.tile);

/** The box of a slot on the screen, for the button over it. */
export function slotBox(at: HillLayout, { x, z }: Slot): Rect {
  const a = project(at, x - 0.45, 0, z - 0.45);
  const b = project(at, x + 0.45, 0, z + 0.45);
  return { x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y };
}
