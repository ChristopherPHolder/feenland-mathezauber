/**
 * Counts the tiles a child has laid on this device, so the controls keep showing where to tap
 * next until the first few are down. The hop is always on the whole row, never on one tile.
 */
export const GUIDE_KEY = 'feenland.turtle-guided.v1';
export const GUIDED_TILES = 4;
/** How long a child may wait before the next control hops again. */
export const IDLE_GUIDE = 8000;
