import type { Layout, Spot } from './farm-layout';

/** How the day goes by: the lanterns and the colours of the flat farm. The 3D world has the same. */

/** Lanterns on the corners and the sides of every farm, in the order in which they come on. */
export function lanternsOf({ yards }: Pick<Layout, 'yards'>): readonly Spot[] {
  const all = yards.map(({ x, z, w, d }) => {
    const [side, deep] = [w / 2, d / 2];
    const spots: Spot[] = [
      { x: x - side, z: z - deep },
      { x: x + side, z: z + deep },
      { x: x + side, z },
      { x: x - side, z },
      { x: x + side, z: z - deep },
      { x: x - side, z: z + deep },
      // The gate is open between these two.
      { x: x - 0.62, z: z - deep },
      { x: x + 0.62, z: z - deep },
    ];
    return spots;
  });
  // With two farms they take turns.
  return all[0]!.flatMap((_, n) => all.map((spots) => spots[n]!));
}

/** So sleepy is the nth of these animals: they sit down one after the other in the evening. */
export const sleepyAt = (gone: number, n: number, many: number): number => {
  const from = 0.4 + (n / Math.max(1, many)) * 0.45;
  return Math.min(1, Math.max(0, (gone - from) / 0.12));
};

/** The veil over the flat farm: golden first, then violet. */
export function veilAt(gone: number): { readonly fill: string; readonly opacity: number } {
  const late = Math.max(0, gone - 0.5) * 2;
  const mix = (from: number, to: number) => Math.round(from + (to - from) * late);
  return {
    fill: `rgb(${mix(255, 74)} ${mix(160, 70)} ${mix(50, 170)})`,
    opacity: Math.min(gone, 0.5) * 0.52 + late * 0.14,
  };
}
