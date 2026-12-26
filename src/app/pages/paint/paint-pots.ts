import { type Bit, ball, box, line } from '../../shared/bits/bits';

/** The pots of paint of the collection, one for every level. */
export const POTS = [
  '#ffc21a',
  '#5fb648',
  '#d8345f',
  '#36b3e0',
  '#f07c1e',
  '#c62828',
  '#9a7be0',
  '#2f3f8f',
  '#8a93a3',
  '#ff8fc0',
  '#7a4a2a',
  '#1fb5a8',
  '#f4f6fa',
  '#e3ad3f',
  '#ffb089',
  '#2c6b3c',
  '#5e2a80',
  '#b9e34a',
  '#25232f',
  '#bdf0df',
] as const;
/** The truck as it comes from the shop. */
export const PLAIN = POTS[0];
export const potOf = (level: number): string => POTS[level - 1] ?? PLAIN;

/** An open pot that has dripped a little: four units high, standing on y = 0. */
export function potBits(level: number): readonly Bit[] {
  const color = potOf(level);
  return [
    line('#8b93a8', [-1.3, -2.6], [-0.7, -3.7], 0.12),
    line('#8b93a8', [-0.7, -3.7], [0.7, -3.7], 0.12),
    line('#8b93a8', [0.7, -3.7], [1.3, -2.6], 0.12),
    box('#e9ecf2', 0, -1.4, 2.7, 2.7, { r: 0.3, deep: 0.4 }),
    box('#c9cfdb', 0, -0.25, 2.7, 0.35, { r: 0.12, z: 0.1 }),
    box(color, 0, -1.15, 1.7, 1, { r: 0.2, z: 0.2 }),
    ball('#c9cfdb', 0, -2.75, 2.9, 0.95, { z: 0.15 }),
    ball(color, 0, -2.75, 2.5, 0.7, { z: 0.3 }),
    box(color, -0.75, -2.2, 0.36, 1.1, { r: 0.18, z: 0.32 }),
    box(color, 0.55, -2.35, 0.32, 0.75, { r: 0.16, z: 0.32 }),
  ];
}
