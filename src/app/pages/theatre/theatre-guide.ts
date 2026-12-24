/**
 * Counts the stories a child has solved on this device, so the first ones show where to tap. The
 * ring is always around the whole row of cards or the whole pad, never around one choice.
 */
export const GUIDE_KEY = 'feenland.theatre-guided.v1';
/** Stories solved before the ring only comes back when the child waits. */
export const GUIDED_STORIES = 2;
/** How long a child may wait before the cards hop again. */
export const IDLE_GUIDE = 9000;
