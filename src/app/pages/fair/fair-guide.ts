/**
 * Counts the guests a child has served on this device, so the controls keep showing what to use
 * next until the first few are done. The hop is always on a whole group of controls, never on one
 * answer in it.
 */
export const GUIDE_KEY = 'feenland.fair-guided.v1';
export const GUIDED_GUESTS = 3;
/** How long a child may wait before the next control hops again. */
export const IDLE_GUIDE = 7000;
