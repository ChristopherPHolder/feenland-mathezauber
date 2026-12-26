import { clamp01, smooth } from '../../shared/three/motion';
import { RIM } from './robots-figure';
import { centerOf, type RobotLayout, trackInset } from './robots-layout';
import type { Belly } from './robots-solver';

// The time of a robot runs out like a night: the sun comes up in the window, and a stripe of its
// light creeps down the wall until it lies on the sleeping face. All places are pixels.

export interface Spot {
  readonly x: number;
  readonly y: number;
}
/** A window is this much higher than wide. */
export const TALL = 1.14;
/** Half of the widest head, with its ears, in squares. */
const HEAD_HALF = 1.4;
/** What an arm takes beside the body, in squares. */
const ARM = 0.7;

/** The middle of the face. */
export function faceOf(at: RobotLayout, belly: Belly): Spot {
  return { x: centerOf(at, belly).x, y: at.top - (RIM + 0.98 * at.head) * at.cell };
}
/** The window beside the head, above the tools; `size` is its width. */
export function windowOf(at: RobotLayout, belly: Belly): Spot & { readonly size: number } {
  const free = at.width / 2 - HEAD_HALF * at.head * at.cell;
  const from = trackInset(at.height) + 8;
  const room = Math.max(40, at.top - RIM * at.cell - from - 4);
  const size = Math.max(32, Math.min(free - 14, 156, room / TALL));
  // A sideways phone has no height above the shoulders, but room beside the whole robot.
  const beside = at.width / 2 - (belly.width / 2 + RIM + ARM) * at.cell;
  const wide = Math.min(beside - 14, 130, (at.height * 0.46) / TALL);
  if (size < 72 && wide > size)
    return { x: Math.max(wide / 2 + 8, beside * 0.56), y: from + (wide * TALL) / 2, size: wide };
  return {
    x: Math.max(size / 2 + 8, Math.min(free * 0.52, free - size / 2 - 6)),
    y: from + (size * TALL) / 2 + Math.max(0, room - size * TALL) * 0.3,
    size,
  };
}

export interface Stripe {
  readonly from: Spot;
  readonly to: Spot;
  /** Its width where it ends. */
  readonly wide: number;
  readonly strength: number;
}
/** The stripe of light when this much time has gone: from high up on the wall down to the face. */
export function stripeOf(at: RobotLayout, belly: Belly, gone: number): Stripe {
  const { x, y, size } = windowOf(at, belly);
  const face = faceOf(at, belly);
  const head = at.head * at.cell;
  const top = trackInset(at.height) - head * 0.15;
  return {
    from: { x, y: Math.min(y + size * 0.05, Math.max(face.y, y - size * 0.25)) },
    // It ends behind the head: on the wall while it is high up, on the far cheek at the end.
    to: {
      x: face.x + head * (3.2 - 2.1 * smooth(clamp01((gone - 0.55) / 0.45))),
      y: top + (face.y - top) * clamp01(gone),
    },
    wide: head * 0.92,
    strength: smooth(clamp01(gone / 0.06)) * 0.48,
  };
}
/** How far the sun has come up in the window: 0 below the roofs, 1 all of it. */
export const sunOf = (gone: number): number => clamp01((gone - 0.04) / 0.96);
/** How bright the morning is in the room; the lamp is not needed any more. */
export const dayOf = (gone: number): number => smooth(clamp01(gone));
/** How much the alarm clock shakes before it rings: not at first, then more and more. */
export const shakesOf = (gone: number): number => clamp01((gone - 0.3) / 0.7) ** 1.4;
