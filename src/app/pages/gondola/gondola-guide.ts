/**
 * Counts the cabins a child has delivered on this device, so the controls keep showing what to tap
 * next until the first few cabins are done. Without device storage it counts for this visit.
 */
export const GUIDE_KEY = 'feenland.gondola-guided.v1';
/** Cabins delivered before the "tap here next" bounce only comes back when the child waits. */
export const GUIDED_CABINS = 3;
