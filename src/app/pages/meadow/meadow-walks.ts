import { clamp01, smooth } from '../../shared/three/motion';
import type { Visitor } from './meadow-stages';

/**
 * How each creature gets along the path. The page moves everyone at an even speed; here a hopper
 * sits still between its hops and catches up in the air, and a hedgehog runs, stops and sniffs.
 * Plain numbers only: the 3D meadow turns them into poses.
 */
export interface Step {
  /** How far ahead of (or behind) its even place the creature is, in strides. */
  readonly lunge: number;
  /** Height off the ground, from 0 to 1. */
  readonly lift: number;
  /** Stretched long in the air (above 0) or squashed on the ground (below 0). */
  readonly stretch: number;
  /** Nose up (above 0) or down. */
  readonly pitch: number;
}

/** World units one cycle of the walk covers: a hop, a double hop, a run with its sniff. */
export const STRIDES = { frog: 1.3, rabbit: 2.3, hedgehog: 3 } as const;
export type Strider = keyof typeof STRIDES;

export const strides = (kind: Visitor): kind is Strider => kind in STRIDES;

const swell = (t: number) => (t > 0 && t < 1 ? Math.sin(t * Math.PI) : 0);

/** One hop: crouch, fly, land. `t` runs from 0 to 1. */
function hop(t: number, crouch: number, land: number) {
  const air = clamp01((t - crouch) / (land - crouch));
  return {
    done: smooth(air),
    lift: swell(air),
    stretch:
      0.16 * swell(air) -
      0.2 * swell(t / crouch) -
      0.24 * swell((t - land) / Math.max(0.01, 1 - land)),
    pitch: 0.34 * Math.sin(air * Math.PI * 2),
  };
}

/** Where a creature is in its walk after `cycles` strides. */
export function step(kind: Strider, cycles: number): Step {
  const t = cycles - Math.floor(cycles);
  switch (kind) {
    case 'frog': {
      const { done, ...rest } = hop(t, 0.24, 0.74);
      return { ...rest, lunge: done - t };
    }
    case 'rabbit': {
      // Hop-hop, then it sits up for a moment.
      const pair = 0.8;
      const second = t >= pair / 2;
      const { done, ...rest } =
        t < pair
          ? hop((t - (second ? pair / 2 : 0)) / (pair / 2), 0.14, 0.86)
          : { done: 1, lift: 0, stretch: 0.06 * swell((t - pair) / (1 - pair)), pitch: 0 };
      const covered = t < pair ? (done + (second ? 1 : 0)) / 2 : 1;
      return { ...rest, lunge: covered - t };
    }
    case 'hedgehog': {
      const run = 0.66;
      const covered = clamp01(t / run);
      // It stops, and its nose goes up twice.
      const sniff = t > run ? Math.abs(Math.sin(((t - run) / (1 - run)) * Math.PI * 2)) : 0;
      return { lunge: covered - t, lift: 0, stretch: 0, pitch: sniff * 0.2 };
    }
  }
}
