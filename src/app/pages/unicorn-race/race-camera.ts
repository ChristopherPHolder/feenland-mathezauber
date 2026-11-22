/** How high a sight line has to pass over a rival: over its back and the base of its neck. */
export const CLEAR_HEIGHT = 2;
/** Where on Lumi the camera looks while she runs, in metres off the track. */
export const SIGHT_HEIGHT = 1.15;
/** The least the camera rises over a pony in the way, and the most. */
export const MIN_LIFT = 1.2;
export const MAX_LIFT = 2.6;

/**
 * How far a camera `eye` metres up must rise so that its sight line to Lumi passes over a rival
 * standing `share` of the way there (0 at the camera, 1 at Lumi). A rival right beside Lumi needs
 * a higher camera than one close to the lens; 0 means nothing is in the way.
 */
export function liftOver(share: number, eye: number): number {
  if (share <= 0) return 0;
  const needed = (CLEAR_HEIGHT - SIGHT_HEIGHT * share) / Math.max(0.05, 1 - share);
  return Math.min(MAX_LIFT, Math.max(MIN_LIFT, needed - eye));
}
