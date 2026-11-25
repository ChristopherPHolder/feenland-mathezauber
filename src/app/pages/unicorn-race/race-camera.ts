import { PerspectiveCamera, Vector3 } from 'three';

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

const centre = new Vector3();

/** Extra distance along the camera's local Z axis to fit a galloping pony and its name tag. */
export function ponyPullback(camera: PerspectiveCamera, x: number, z: number): number {
  centre.set(x, 1.45, z).applyMatrix4(camera.matrixWorldInverse);
  // Enclose the animated pony in a sphere. A sphere clears a frustum plane when
  // its centre is at least one radius inside it, measured normal to that plane.
  const radius = 2.35;
  const vertical = Math.tan((camera.fov * Math.PI) / 360);
  const horizontal = vertical * camera.aspect;
  const depthX = (Math.abs(centre.x) + radius * Math.hypot(1, horizontal)) / horizontal;
  const depthY = (Math.abs(centre.y) + radius * Math.hypot(1, vertical)) / vertical;
  return Math.max(0, centre.z + Math.max(depthX, depthY));
}
