/**
 * Counts the gaps a child has mended on this device, so the controls keep showing what to use
 * next until the first few are done. The hop is always on a whole control (the cut mark and its
 * nudge buttons, then Chomp), never on a place on the ruler.
 */
export const GUIDE_KEY = 'feenland.bridge-guided.v1';
/** Gaps mended before the "use this next" hop only comes back when the child waits. */
export const GUIDED_GAPS = 3;
/** How long a child may wait before the next control hops again. */
export const IDLE_GUIDE = 6000;
