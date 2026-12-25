import { ball, type Bit, box, line } from '../../shared/bits/bits';
import { INK, KATS } from './dig-looks';

/**
 * A meerkat that stands on its hind legs, as a list of simple shapes: its feet at 0, 0 and its ears
 * two units above. The head and the arms are lists of their own, round the joint they turn at.
 */
export interface Limb {
  readonly x: number;
  readonly y: number;
  readonly bits: readonly Bit[];
}
export interface Kat {
  readonly body: readonly Bit[];
  readonly head: Limb;
  readonly arms: readonly [Limb, Limb];
  /** Open eyes, and eyes pressed shut for the storm and for laughing. */
  readonly eyes: readonly { readonly x: number; readonly y: number }[];
}
const BELLY = '#f7e2c0';

export function katOf(index: number): Kat {
  const { fur, dark, wear } = KATS[index % KATS.length]!;
  const wears: Readonly<Record<typeof wear, { body: readonly Bit[]; head: readonly Bit[] }>> = {
    hat: {
      body: [],
      head: [
        box('#c9b06a', 0, -0.5, 0.98, 0.12, { r: 0.06, deep: 0.5, z: -0.2 }),
        box('#dcc583', 0, -0.68, 0.58, 0.34, { r: 0.14, deep: 0.4, z: -0.15 }),
        box('#8a5c34', 0, -0.57, 0.6, 0.08, { r: 0.02, deep: 0.42, z: -0.15 }),
      ],
    },
    scarf: {
      body: [
        box('#e0454f', 0, -1.27, 0.56, 0.17, { r: 0.08, z: 0.1, deep: 0.26 }),
        box('#e0454f', 0.2, -1.05, 0.16, 0.42, { r: 0.06, z: 0.24, deep: 0.1, turn: -12 }),
        box('#ffd25e', 0.24, -0.88, 0.17, 0.07, { r: 0.02, z: 0.3, deep: 0.06, turn: -12 }),
      ],
      head: [],
    },
    goggles: {
      body: [],
      head: [
        box('#5a4030', 0, -0.42, 0.68, 0.1, { r: 0.03, z: 0.12, deep: 0.24 }),
        ball('#ffd25e', -0.15, -0.42, 0.27, 0.27, { z: 0.34, deep: 0.08 }),
        ball('#ffd25e', 0.15, -0.42, 0.27, 0.27, { z: 0.34, deep: 0.08 }),
        ball('#8fd3ef', -0.15, -0.42, 0.18, 0.18, { z: 0.4, deep: 0.06 }),
        ball('#8fd3ef', 0.15, -0.42, 0.18, 0.18, { z: 0.4, deep: 0.06 }),
      ],
    },
  };
  const arm = (side: 1 | -1): Limb => ({
    x: side * 0.25,
    y: -1.12,
    bits: [
      line(fur, [0, 0], [side * 0.09, 0.42], 0.15, { z: 0.2, deep: 0.1 }),
      ball(dark, side * 0.1, 0.46, 0.17, 0.15, { z: 0.24, deep: 0.08 }),
    ],
  });
  return {
    body: [
      line(fur, [0.12, -0.2], [0.62, -0.1], 0.13, { z: -0.24 }),
      line(dark, [0.62, -0.1], [0.86, -0.34], 0.1, { z: -0.24 }),
      ball(fur, 0, -0.62, 0.72, 1.2, { deep: 0.3 }),
      ball(fur, 0, -1.08, 0.52, 0.62, { deep: 0.24 }),
      ball(BELLY, 0, -0.64, 0.46, 0.92, { z: 0.1, deep: 0.26 }),
      ball(fur, -0.24, -0.26, 0.34, 0.46, { z: 0.1, deep: 0.22 }),
      ball(fur, 0.24, -0.26, 0.34, 0.46, { z: 0.1, deep: 0.22 }),
      ball(dark, -0.25, -0.06, 0.34, 0.15, { z: 0.22, deep: 0.16 }),
      ball(dark, 0.25, -0.06, 0.34, 0.15, { z: 0.22, deep: 0.16 }),
      ...wears[wear].body,
    ],
    head: {
      x: 0,
      y: -1.32,
      bits: [
        ball(dark, -0.32, -0.36, 0.17, 0.22, { deep: 0.1 }),
        ball(dark, 0.32, -0.36, 0.17, 0.22, { deep: 0.1 }),
        ball(fur, 0, -0.27, 0.66, 0.58, { deep: 0.3 }),
        ball(BELLY, 0, -0.14, 0.34, 0.27, { z: 0.22, deep: 0.17 }),
        ball(dark, -0.15, -0.29, 0.22, 0.2, { z: 0.22, deep: 0.1, turn: -24 }),
        ball(dark, 0.15, -0.29, 0.22, 0.2, { z: 0.22, deep: 0.1, turn: 24 }),
        ball(INK, 0, -0.19, 0.12, 0.09, { z: 0.38, deep: 0.05 }),
        ...wears[wear].head,
      ],
    },
    arms: [arm(-1), arm(1)],
    eyes: [
      { x: -0.14, y: -0.29 },
      { x: 0.14, y: -0.29 },
    ],
  };
}
