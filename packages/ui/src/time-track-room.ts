/**
 * The height `ui-time-track` takes at the top of a scene of this size, in pixels, with a little
 * air under it; 0 without a timer. A scene that places its own things (a 3D camera, a drawn
 * board) starts below it.
 */
export function timeTrackRoom(timed: boolean | undefined, width: number, height: number): number {
  if (!timed) return 0;
  return width < 440 || height < 330 ? 41 : 52;
}
