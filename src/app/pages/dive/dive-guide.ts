/**
 * Counts the dives a child has done on this device, so the controls keep showing where to
 * tap next until the first few are done. The hop is always on the whole desk, never on one answer.
 */
export const GUIDE_KEY = 'feenland.dive-guided.v1';
export const GUIDED_DIVES = 3;
/** How long a child may wait before the desk hops again. */
export const IDLE_GUIDE = 7000;
