import { clamp01 } from '../../shared/three/motion';
import type { Loom } from './weaver-layout';

/*
 * The ball of yarn that rolls along under the loom while the time runs out: its thread gets longer
 * behind it and the ball smaller, until nothing is left of it. The 3D world and the flat scene both
 * draw this plan.
 */

export const YARN_TONE = '#ef5f86';

export interface RollingYarn {
  /** Where the thread begins, beside the basket, and how far the ball has come. */
  readonly from: number;
  readonly x: number;
  /** What is left of the ball. */
  readonly radius: number;
}
export function yarnAt({ inner, narrow }: Loom, gone: number): RollingYarn {
  const share = clamp01(gone);
  const wide = inner / 2;
  const from = -wide + (narrow ? 1.35 : 1.75);
  const to = wide - 0.3;
  return {
    from,
    x: from + 0.3 + (to - from - 0.3) * share,
    // Wool is wound in layers, so a ball gets small slowly first and quickly in the end.
    radius: (narrow ? 0.46 : 0.4) * Math.sqrt(1 - share),
  };
}
/** The thread lies in the grass in loose waves; this high over the ground at x. */
export const slack = (x: number): number =>
  0.09 + 0.055 * Math.sin(x * 3.4) + 0.03 * Math.sin(x * 7.7);
