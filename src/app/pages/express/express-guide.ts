/**
 * Counts the trains a child has sent off on this device, so the first ones show where to tap.
 * The ring is always around everybody on the platform, the whole train or the Go button, never
 * around one carriage.
 */
export const GUIDE_KEY = 'feenland.express-guided.v1';
/** Trains sent off before the ring only comes back when the child waits. */
export const GUIDED_TRAINS = 2;
/** How long a child may wait before the ring comes back. */
export const IDLE_GUIDE = 14000;
