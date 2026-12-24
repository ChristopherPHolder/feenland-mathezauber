/**
 * Counts the ribbons a child has finished on this device, so the controls keep showing what to
 * use next until the first few are done. The hop is always on a whole control (the basket, the
 * frame's buttons, the stamp), never on one bead of it.
 */
export const GUIDE_KEY = 'feenland.weaver-guided.v1';
export const GUIDED_RIBBONS = 3;
/** How long a child may wait before the next control hops again. */
export const IDLE_GUIDE = 7000;
