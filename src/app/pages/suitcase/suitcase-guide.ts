/**
 * Counts the cases a child has packed on this device, so the shelf keeps hopping until the
 * first few are done. The hop is always on the whole shelf, never on the right thing.
 */
export const GUIDE_KEY = 'feenland.suitcase-guided.v1';
/** Cases packed before the hop only comes back when the child waits. */
export const GUIDED_TURNS = 3;
/** How long a child may wait before the shelf hops again. */
export const IDLE_GUIDE = 7000;
