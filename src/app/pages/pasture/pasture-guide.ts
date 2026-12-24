/**
 * Counts the dragons a child has housed on this device, so the controls keep showing what to use
 * next until the first few are done. The hop is always on a whole group of controls, never on one
 * tile, one side or one answer in it.
 */
export const GUIDE_KEY = 'feenland.pasture-guided.v1';
export const GUIDED_DRAGONS = 3;
/** How long a child may wait before the next control hops again. */
export const IDLE_GUIDE = 7000;
