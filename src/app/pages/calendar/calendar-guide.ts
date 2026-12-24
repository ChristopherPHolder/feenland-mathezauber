/**
 * Counts the doors a child has found on this device, so the first ones show where to tap. The
 * ring is always around the whole wheel, house or page, or all the cards, never around one door.
 */
export const GUIDE_KEY = 'feenland.calendar-guided.v1';
/** Doors found before the ring only comes back when the child waits. */
export const GUIDED_DOORS = 2;
/** How long a child may wait before the ring comes back. */
export const IDLE_GUIDE = 10000;
