import type { Plant } from '../climates';
import type { Parts } from '../parts';

export type MoverKind = 'spin' | 'sway' | 'bob' | 'ride' | 'pulse';

/**
 * Builds one game's world on its island. The origin is a little behind the island's middle, on
 * its meadow; there is room for x from -3.7 to 3.7 and z from -2.6 to 2.8. The hero stands at
 * the front left (about -2.5, 2.2), and on the world map the name lies over everything in front
 * of z = 1.8, so what tells the game apart stands behind that.
 */
export type Scene = (
  p: Parts,
  /** A part that keeps moving. */
  move: (kind: MoverKind, speed: number, amount: number) => Parts,
  /** Stands a plant or a prop at (x, z). */
  put: (plant: Plant, x: number, z: number, size?: number) => void,
) => void;

export const WOOD = '#a86f3f';
export const DARK_WOOD = '#7d4f2b';
export const CREAM = '#fff1d8';
export const PINK = '#f0699b';
export const RAINBOW = ['#ff7f9f', '#ffb35c', '#ffe066', '#7ed987', '#6fc3f5', '#b58cf0'] as const;

/** Points round an ellipse, for a closed band. */
export function loop(rx: number, rz: number, z = 0, points = 12): [number, number][] {
  return Array.from({ length: points }, (_, index) => {
    const angle = (index / points) * Math.PI * 2;
    return [Math.cos(angle) * rx, z + Math.sin(angle) * rz];
  });
}
