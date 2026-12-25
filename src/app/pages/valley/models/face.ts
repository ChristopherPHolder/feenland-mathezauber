import type { Parts } from '../../../shared/archipelago/parts';

/** Draws a creature in its two main colours; its golden twin gets golden ones. */
export type DrawCreature = (p: Parts, fur: string, light: string) => void;

export interface CreatureModel {
  readonly fur: string;
  readonly light: string;
  readonly draw: DrawCreature;
}

export type DrawThing = (p: Parts) => void;

const INK = '#1e1a2c';
const BLUSH = '#f59a98';

/** Two big shiny eyes and rosy cheeks, looking at the camera. */
export function face(
  p: Parts,
  y: number,
  z: number,
  { spread = 0.13, size = 0.065, cheeks = true, x = 0 } = {},
) {
  for (const side of [-1, 1]) {
    p.ball(INK, [x + side * spread, y, z], [size, size * 1.2, size * 0.7]);
    p.ball(
      '#ffffff',
      [x + side * spread + size * 0.28, y + size * 0.45, z + size * 0.55],
      size * 0.34,
    );
    if (cheeks)
      p.ball(
        BLUSH,
        [x + side * (spread + size * 1.15), y - size * 1.6, z - size * 0.35],
        [size * 0.85, size * 0.6, size * 0.4],
      );
  }
}

/** A small smile: a row of dots on a curve. */
export function smile(p: Parts, y: number, z: number, wide = 0.08, color = INK, x = 0) {
  for (let i = -2; i <= 2; i++)
    p.ball(color, [x + (i / 2) * wide, y + (i * i * wide) / 9, z - Math.abs(i) * 0.006], 0.017);
}
