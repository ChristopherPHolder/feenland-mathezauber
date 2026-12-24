/**
 * Counts the letters a child has delivered on this device, so the first ones show where to tap.
 * The ring is always around the whole pile, all the houses, the whole plan or the Fly button,
 * never around one choice.
 */
export const GUIDE_KEY = 'feenland.post-guided.v1';
/** Letters delivered before the ring only comes back when the child waits. */
export const GUIDED_LETTERS = 2;
/** How long a child may wait before the ring comes back. */
export const IDLE_GUIDE = 10000;
