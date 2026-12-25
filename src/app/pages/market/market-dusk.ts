/** How dark it is for a sun that far down: nothing for a while, then quickly. */
export function duskOf(sunset: number): number {
  const t = Math.min(1, Math.max(0, (sunset - 0.3) / 0.7));
  return t * t * (3 - 2 * t);
}
