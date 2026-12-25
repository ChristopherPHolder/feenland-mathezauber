import type { PerspectiveCamera } from 'three';

/** How far the canvas reaches past its box on each side, in pixels. */
export interface Spread {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

export const NO_SPREAD: Spread = { top: 0, right: 0, bottom: 0, left: 0 };

/**
 * Widens a camera that frames a box of `width` by `height` pixels to the canvas around that box,
 * draws, and gives the camera back as it was. Everything in the box is drawn exactly where the
 * camera alone puts it; the scene only goes on past the edges.
 */
export function drawSpread(
  camera: PerspectiveCamera,
  width: number,
  height: number,
  { top, right, bottom, left }: Spread,
  draw: () => void,
) {
  if (!top && !right && !bottom && !left) {
    draw();
    return;
  }
  const own = camera.view?.enabled ? { ...camera.view } : null;
  const view = own ?? {
    fullWidth: width,
    fullHeight: height,
    offsetX: 0,
    offsetY: 0,
    width,
    height,
  };
  // Units of the camera's own view in one pixel of the box.
  const x = view.width / width;
  const y = view.height / height;
  const { aspect } = camera;
  camera.setViewOffset(
    view.fullWidth,
    view.fullHeight,
    view.offsetX - left * x,
    view.offsetY - top * y,
    view.width + (left + right) * x,
    view.height + (top + bottom) * y,
  );
  // `setViewOffset` takes the shape of the full view for the camera's.
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  draw();
  if (own)
    camera.setViewOffset(
      own.fullWidth,
      own.fullHeight,
      own.offsetX,
      own.offsetY,
      own.width,
      own.height,
    );
  else camera.clearViewOffset();
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}
