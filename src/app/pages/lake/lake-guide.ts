/**
 * Counts the lanterns a child has set on this device, so the controls keep showing what to use next
 * until the first few are up. The halo is always on all numbers or on the whole lake, never on one
 * number or one pad.
 */
export const GUIDE_KEY = 'feenland.lake-guided.v1';
export const GUIDED_LANTERNS = 4;
/** How long a child may wait before the halo comes back. */
export const IDLE_GUIDE = 9000;
