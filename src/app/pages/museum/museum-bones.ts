import { ball, type Bit, box, curve, line, shape } from '../../shared/bits/bits';

/**
 * The big skeleton in the hall: a long-necked dinosaur in fourteen parts, one for every level. It
 * stands on (0, 0), looks to the right and is about ten units wide and seven high.
 */
const IVORY = '#fff3d6';
const SHADE = '#e6d0a2';
const DARK = '#3b2f55';
const bone = (
  from: readonly [number, number],
  to: readonly [number, number],
  thick: number,
  z = 0.3,
  color = IVORY,
): readonly Bit[] => [
  line(color, from, to, thick, { z, deep: thick }),
  ...[from, to].map(([x, y]) => ball(color, x, y, thick * 1.75, thick * 1.75, { z, deep: thick })),
];
/** Vertebrae in a row, smaller and smaller. */
const spine = (
  from: readonly [number, number],
  to: readonly [number, number],
  count: number,
  big: number,
  small: number,
  bow = 0,
): readonly Bit[] =>
  Array.from({ length: count }, (_, n) => {
    const s = count > 1 ? n / (count - 1) : 0;
    const size = big + (small - big) * s;
    const x = from[0] + (to[0] - from[0]) * s;
    const y = from[1] + (to[1] - from[1]) * s + bow * 4 * s * (1 - s);
    return [
      line(SHADE, [x, y], [x - size * 0.15, y - size * 0.85], size * 0.4, { z: 0.35, deep: size * 0.4 }), // prettier-ignore
      ball(IVORY, x, y, size, size * 0.9, { z: 0.3, deep: size * 0.5 }),
    ];
  }).flat();
const rib = (x: number, long: number, bow: number): readonly Bit[] => [
  line(IVORY, [x, -3.75], [x + bow, -3.75 + long * 0.55], 0.17, { z: 0.6, deep: 0.17 }),
  line(IVORY, [x + bow, -3.75 + long * 0.55], [x + bow * 0.2, -3.75 + long], 0.17, { z: 0.6, deep: 0.17 }), // prettier-ignore
];
/** An upper bone, a lower one and a foot. */
const leg = (x: number, z: number, color: string): readonly Bit[] => [
  ...bone([x, -3.2], [x + 0.16, -1.75], 0.3, z, color),
  ...bone([x + 0.16, -1.6], [x, -0.4], 0.24, z, color),
  box(color, x + 0.18, -0.16, 0.78, 0.32, { r: 0.14, z, deep: 0.5 }),
];

export const BONES: readonly (readonly Bit[])[] = [
  // The foot of a front leg and so on: the parts in the order in which they are found
  leg(1.15, 0.75, IVORY),
  spine([-1.35, -3.75], [1.4, -3.9], 6, 0.6, 0.62, -0.12),
  leg(-0.95, 0.75, IVORY),
  [...rib(-0.65, 1.35, 0.2), ...rib(-0.25, 1.6, 0.22)],
  spine([1.85, -4.15], [2.75, -5.15], 4, 0.56, 0.46, 0.1),
  leg(1.6, 0, SHADE),
  [...rib(0.15, 1.7, 0.22), ...rib(0.55, 1.6, 0.22), ...rib(0.95, 1.3, 0.2)],
  spine([-1.8, -3.6], [-2.9, -2.95], 4, 0.54, 0.44, 0.08),
  leg(-0.5, 0, SHADE),
  [
    shape(IVORY, curve([[-1.6, -3.75], [-0.75, -3.95], [-0.45, -3.5], [-0.75, -2.95], [-1.25, -3.05]], 4), { z: 0.7, deep: 0.25 }), // prettier-ignore
    ball(DARK, -0.98, -3.42, 0.32, 0.32, { z: 0.95, deep: 0.05 }),
  ],
  spine([2.98, -5.55], [3.35, -6.35], 3, 0.44, 0.38),
  spine([-3.25, -2.65], [-4.15, -1.95], 4, 0.4, 0.3, 0.05),
  spine([-4.4, -1.75], [-5.1, -1.4], 4, 0.26, 0.14, 0.03),
  [
    // The skull, with a smile
    shape(IVORY, curve([[2.95, -6.6], [3.15, -7.1], [3.75, -7.15], [4.35, -6.75], [4.85, -6.6], [4.85, -6.25], [3.9, -6.2], [3.1, -6.25]], 4), { z: 0.25, deep: 0.5 }), // prettier-ignore
    shape(SHADE, curve([[3.15, -6.2], [4.75, -6.12], [4.6, -5.9], [3.5, -5.85]], 4), { z: 0.28, deep: 0.42 }), // prettier-ignore
    ball(DARK, 3.6, -6.72, 0.34, 0.36, { z: 0.72, deep: 0.06 }),
    ball(DARK, 4.55, -6.55, 0.14, 0.12, { z: 0.72, deep: 0.05 }),
  ],
];
