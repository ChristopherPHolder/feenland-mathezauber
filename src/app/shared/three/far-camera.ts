import type { PerspectiveCamera } from 'three';

/** A camera that looks down at a table from far away, given in pixels of the picture. */
export interface FarView {
  readonly width: number;
  readonly height: number;
  /** Pixels per unit in the middle of the world, and where that middle shows. */
  readonly scale: number;
  readonly cx: number;
  readonly cy: number;
}

/**
 * Aims a camera so that the world shows exactly where a game's own `project` says: from
 * `distance` units away, looking down by `pitch`. The flat scene and the buttons over the picture
 * can then use the same few lines of arithmetic as the 3D world.
 */
export function aimFarCamera(
  camera: PerspectiveCamera,
  { width, height, scale, cx, cy }: FarView,
  { pitch, distance }: { readonly pitch: number; readonly distance: number },
) {
  camera.fov = (2 * Math.atan(height / 2 / (scale * distance)) * 180) / Math.PI;
  camera.aspect = width / height;
  camera.near = 5;
  camera.far = distance * 2 + 60;
  camera.position.set(0, Math.sin(pitch) * distance, Math.cos(pitch) * distance);
  camera.rotation.set(-pitch, 0, 0);
  camera.setViewOffset(width, height, width / 2 - cx, height / 2 - cy, width, height);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
