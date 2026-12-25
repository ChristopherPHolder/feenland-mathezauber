/** The colours of the water from the surface down to the deepest floor, for every scene. */
const WATER = ['#5fc9dd', '#2f9fcf', '#1f74b4', '#1c4f94', '#1a336f', '#141f4c'] as const;

const channel = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16);
/** The colour of the water at a depth, as a share of the whole sea. */
export function waterAt(share: number): string {
  const place = Math.max(0, Math.min(1, share)) * (WATER.length - 1);
  const n = Math.min(WATER.length - 2, Math.floor(place));
  const k = place - n;
  const mix = [1, 3, 5].map((at) => {
    const value = channel(WATER[n]!, at) * (1 - k) + channel(WATER[n + 1]!, at) * k;
    return Math.round(value).toString(16).padStart(2, '0');
  });
  return `#${mix.join('')}`;
}
/** How much of the sun is left, 1 at the surface to 0. */
export const sunAt = (share: number): number => Math.max(0, 1 - share * 1.5);
