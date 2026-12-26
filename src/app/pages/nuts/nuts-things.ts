import { ball, type Bit, box, type Corner, line, shape } from '../../shared/bits/bits';
import type { PartId } from './nuts-machine';
import type { NutKind } from './nuts-stages';
import { BASKET, FUR, INK, LEAVES, LIGHT, MUSHROOM, NUT, OAK, OWL, PART } from './nuts-looks';

// Everything in the old oak as simple shapes, one unit a cell, for the 3D world and the flat scene.

/**
 * Lying flat; whoever draws it leans it to its side. The middle is the pin it turns on. `awake` is
 * for the owl.
 */
export function partBits(id: PartId, fixed = false, awake = false): readonly Bit[] {
  const screws = fixed
    ? [-0.27, 0.27].map((x) => ball(PART.screw, x, 0.01, 0.075, 0.075, { z: 0.36, deep: 0.03 }))
    : [];
  switch (id) {
    case 'board':
      return [
        box(PART.board, 0, 0, 0.82, 0.15, { r: 0.07, z: 0, deep: 0.36 }),
        box(PART.boardLight, 0, -0.045, 0.74, 0.05, { r: 0.025, z: 0.03, deep: 0.35 }),
        ball(OAK.barkDark, 0, 0.01, 0.1, 0.1, { z: 0.36, deep: 0.04 }),
        ...screws,
      ];
    case 'switch':
      // The mast shows from far away which side it leans to.
      return [
        box(PART.switch, 0, 0.12, 0.09, 0.4, { r: 0.04, z: -0.02, deep: 0.1 }),
        ball(LEAVES[3], 0, 0.33, 0.19, 0.19, { z: 0.02, deep: 0.1 }),
        box(PART.switch, 0, 0, 0.82, 0.15, { r: 0.07, z: 0, deep: 0.36 }),
        box(PART.switchLight, 0, -0.045, 0.74, 0.05, { r: 0.025, z: 0.03, deep: 0.35 }),
        ball('#ffffff', 0, 0.01, 0.13, 0.13, { z: 0.36, deep: 0.05 }),
        ...screws,
      ];
    case 'twin':
      // Raspberry red with a flag, so that nobody takes it for the other switch.
      return [
        box(PART.twin, 0, 0.12, 0.09, 0.44, { r: 0.04, z: -0.02, deep: 0.1 }),
        shape(
          PART.twinLight,
          [
            [-0.05, 0.18],
            [0.27, 0.3],
            [-0.05, 0.42],
          ],
          { z: 0.02, deep: 0.08 },
        ),
        box(PART.twin, 0, 0, 0.82, 0.15, { r: 0.07, z: 0, deep: 0.36 }),
        box(PART.twinLight, 0, -0.045, 0.74, 0.05, { r: 0.025, z: 0.03, deep: 0.35 }),
        ball('#ffffff', 0, 0.01, 0.13, 0.13, { z: 0.36, deep: 0.05 }),
        ...screws,
      ];
    case 'mushroom':
      return [
        box(MUSHROOM.stem, 0, 0.27, 0.24, 0.32, { r: 0.1, z: 0, deep: 0.24 }),
        ball(MUSHROOM.gills, 0, 0.17, 0.7, 0.16, { z: 0.02, deep: 0.28 }),
        ball(MUSHROOM.cap, 0, 0.08, 0.84, 0.32, { z: 0.04, deep: 0.32 }),
        ball(MUSHROOM.capLight, -0.12, 0, 0.36, 0.1, { z: 0.24, deep: 0.1 }),
        ...[
          [-0.26, 0.1, 0.12],
          [0, 0.13, 0.15],
          [0.25, 0.07, 0.12],
          [0.1, -0.01, 0.09],
        ].map(([x, y, size]) =>
          ball(MUSHROOM.dot, x!, y!, size!, size! * 0.8, { z: 0.3, deep: 0.07 }),
        ),
      ];
    case 'owl':
      return [
        line(OAK.barkDark, [-0.42, 0.36], [0.42, 0.36], 0.1, { z: 0, deep: 0.2 }),
        ball(OWL.coat, 0, 0.04, 0.64, 0.74, { z: 0, deep: 0.26 }),
        ...[-1, 1].flatMap((side) => [
          shape(
            OWL.wing,
            [
              [side * 0.08, -0.27],
              [side * 0.29, -0.43],
              [side * 0.27, -0.12],
            ],
            { z: 0.02, deep: 0.1 },
          ),
          ball(OWL.wing, side * 0.28, 0.1, 0.18, 0.46, { z: 0.04, deep: 0.2, turn: side * -10 }),
          ball(OWL.face, side * 0.14, -0.11, 0.27, 0.27, { z: 0.16, deep: 0.1 }),
          ...(awake
            ? [
                ball(INK, side * 0.13, -0.11, 0.15, 0.17, { z: 0.24, deep: 0.06 }),
                ball('#ffffff', side * 0.13 - 0.03, -0.15, 0.05, 0.05, { z: 0.29, deep: 0.03 }),
              ]
            : [
                line(INK, [side * 0.05, -0.1], [side * 0.14, -0.07], 0.03, { z: 0.27, deep: 0.03 }),
                line(INK, [side * 0.14, -0.07], [side * 0.23, -0.1], 0.03, { z: 0.27, deep: 0.03 }),
              ]),
        ]),
        ball(OWL.belly, 0, 0.18, 0.34, 0.34, { z: 0.12, deep: 0.14 }),
        shape(
          OWL.beak,
          [
            [-0.05, -0.05],
            [0.05, -0.05],
            [0, 0.06],
          ],
          { z: 0.28, deep: 0.06 },
        ),
        ...(awake ? [ball('#a03a52', 0, 0.09, 0.09, 0.08, { z: 0.26, deep: 0.05 })] : []),
      ];
    case 'cross':
      return [
        ...[-1, 1].flatMap((side) => [
          box(PART.cross, 0, 0.05, 0.84, 0.13, { r: 0.06, z: 0, deep: 0.3, turn: side * 38 }),
          box(PART.crossLight, 0, 0.015, 0.7, 0.045, {
            r: 0.02,
            z: 0.03,
            deep: 0.29,
            turn: side * 38,
          }),
        ]),
        ball(PART.cross, 0, 0.05, 0.2, 0.2, { z: 0.28, deep: 0.08 }),
        ...(fixed ? [ball(PART.screw, 0, 0.05, 0.09, 0.09, { z: 0.35, deep: 0.04 })] : []),
      ];
  }
}
/** The rope from one twin to the other: what one of them does, the other does too. */
export function ropeBits(from: Corner, to: Corner): readonly Bit[] {
  const at = (k: number): Corner => {
    const s = k / 8;
    const sag = Math.sin(s * Math.PI) * 0.2;
    return [from[0] + (to[0] - from[0]) * s, from[1] + (to[1] - from[1]) * s + 0.1 + sag];
  };
  return Array.from({ length: 8 }, (_, k) => [
    line(PART.rope, at(k), at(k + 1), 0.12, { z: -0.16, deep: 0.08 }),
    line(PART.ropeLight, at(k + 0.25), at(k + 0.7), 0.05, { z: -0.1, deep: 0.05 }),
  ]).flat();
}
/** A place on the branch where a nut can still go. */
export const slotBits: readonly Bit[] = [
  ball('#fff8e8', 0, 0, 0.3, 0.3, { z: 0, deep: 0.03 }),
  ball(OAK.insideEdge, 0, 0, 0.2, 0.2, { z: 0.03, deep: 0.03 }),
];
/** An empty place: a peg to put something on. */
export const pegBits: readonly Bit[] = [
  ball(OAK.insideEdge, 0, 0, 0.34, 0.34, { z: -0.02, deep: 0.03 }),
  ball(PART.peg, 0, 0, 0.19, 0.19, { z: 0, deep: 0.16 }),
];

/** Round, so that they can roll; the marks show the rolling. */
export function nutBits(kind: NutKind, gold = false): readonly Bit[] {
  if (gold)
    return [
      ball(NUT.gold, 0, 0, 0.36, 0.36, { deep: 0.18 }),
      ball(NUT.goldLight, -0.05, -0.06, 0.13, 0.1, { z: 0.13, deep: 0.06, turn: -35 }),
      ball('#d99200', 0.07, 0.09, 0.09, 0.09, { z: 0.12, deep: 0.05 }),
    ];
  switch (kind) {
    case 'hazel':
      return [
        ball(NUT.hazel, 0, 0, 0.35, 0.34, { deep: 0.17 }),
        ball(NUT.hazelLight, 0, 0.12, 0.24, 0.12, { z: 0.06, deep: 0.1 }),
        ball('#b06a34', -0.06, -0.07, 0.08, 0.06, { z: 0.13, deep: 0.05 }),
      ];
    case 'walnut':
      return [
        ball(NUT.walnut, 0, 0, 0.37, 0.35, { deep: 0.18 }),
        box(NUT.walnutDark, 0, 0, 0.035, 0.34, { r: 0.017, z: 0.09, deep: 0.1 }),
        ball(NUT.walnutDark, -0.1, 0.02, 0.035, 0.16, { z: 0.13, deep: 0.04, turn: 12 }),
        ball(NUT.walnutDark, 0.1, -0.01, 0.035, 0.16, { z: 0.13, deep: 0.04, turn: 12 }),
      ];
    case 'acorn':
      return [
        ball(NUT.acorn, 0, 0.05, 0.27, 0.32, { deep: 0.14 }),
        ball(NUT.acornCap, 0, -0.08, 0.34, 0.2, { z: 0.02, deep: 0.16 }),
        box(NUT.acornCap, 0.01, -0.19, 0.04, 0.1, { r: 0.02, z: 0.05, deep: 0.06 }),
        ball('#c5d673', -0.05, 0.08, 0.05, 0.1, { z: 0.11, deep: 0.04 }),
      ];
  }
}
/** A basket, its foot at 0. What lies in it is drawn between its two halves. */
export const basketBack: readonly Bit[] = [
  ball(BASKET.inside, 0, -0.36, 0.74, 0.2, { z: -0.24, deep: 0.1 }),
];
export const basketFront: readonly Bit[] = [
  shape(
    BASKET.side,
    [
      [-0.38, -0.36],
      [0.38, -0.36],
      [0.29, 0],
      [-0.29, 0],
    ],
    { z: 0.02, deep: 0.28 },
  ),
  box(BASKET.rim, 0, -0.35, 0.82, 0.09, { r: 0.04, z: 0.02, deep: 0.32 }),
  box(BASKET.rim, 0, -0.03, 0.6, 0.06, { r: 0.03, z: 0.02, deep: 0.3 }),
];
/** The label on it: white, so that its picture or its number can be read. */
export const labelBits: readonly Bit[] = [
  box('#fffaf0', 0, -0.185, 0.46, 0.32, { r: 0.06, z: 0.3, deep: 0.03 }),
];

/** The squirrel, its feet at 0, 0; the basket it holds up comes on top of it. */
export const squirrelBits = (sad = false): readonly Bit[] => [
  ball(FUR.dark, 0.4, -0.42, 0.34, 0.62, { z: -0.25, deep: 0.16, turn: 14 }),
  ball(FUR.coat, 0.47, -0.72, 0.36, 0.36, { z: -0.24, deep: 0.16 }),
  ball(FUR.belly, 0.5, -0.73, 0.17, 0.17, { z: -0.12, deep: 0.08 }),
  ball(FUR.coat, 0, -0.24, 0.46, 0.5, { deep: 0.2 }),
  ball(FUR.belly, 0, -0.21, 0.28, 0.36, { z: 0.08, deep: 0.15 }),
  ball(FUR.dark, -0.13, -0.02, 0.2, 0.1, { z: 0.1, deep: 0.14 }),
  ball(FUR.dark, 0.13, -0.02, 0.2, 0.1, { z: 0.1, deep: 0.14 }),
  ...[-1, 1].flatMap((side) => [
    shape(
      FUR.coat,
      [
        [side * 0.07, -0.72],
        [side * 0.21, -0.96],
        [side * 0.23, -0.68],
      ],
      { z: 0.02, deep: 0.08 },
    ),
    shape(
      FUR.dark,
      [
        [side * 0.18, -0.9],
        [side * 0.225, -1.03],
        [side * 0.235, -0.88],
      ],
      { z: 0.03, deep: 0.05 },
    ),
  ]),
  ball(FUR.coat, 0, -0.6, 0.48, 0.4, { z: 0.04, deep: 0.22 }),
  ball(FUR.belly, 0, -0.52, 0.27, 0.19, { z: 0.18, deep: 0.11 }),
  ball(FUR.nose, 0, -0.57, 0.08, 0.055, { z: 0.27, deep: 0.05 }),
  ...[-0.12, 0.12].flatMap((x) => [
    ball(INK, x, -0.65, 0.085, sad ? 0.06 : 0.11, { z: 0.22, deep: 0.05 }),
    ball('#ffffff', x - 0.015, -0.675, 0.03, 0.035, { z: 0.265, deep: 0.02 }),
  ]),
  ...(sad
    ? [line(FUR.nose, [-0.05, -0.47], [0.05, -0.47], 0.022, { z: 0.27, deep: 0.03 })]
    : [ball(FUR.nose, 0, -0.485, 0.09, 0.05, { z: 0.27, deep: 0.03 })]),
  box(FUR.scarf, 0, -0.41, 0.36, 0.1, { r: 0.05, z: 0.1, deep: 0.16 }),
  box(FUR.scarf, 0.1, -0.32, 0.1, 0.19, { r: 0.04, z: 0.18, deep: 0.08, turn: -8 }),
];

/** Half as wide as the wood inside the oak is, so far down. */
const insideAt = (y: number, drop: number) => 0.86 + Math.max(-0.4, y / drop) * 0.5;
/** The wall of the oak beside it. */
export const BARK = 0.26;
/** The hollow oak, cut open: narrow at the top and wide at the roots, for a machine of so many rows. */
export function oakBits(rows: number, drop: number, ground: number): readonly Bit[] {
  const low = (rows - 1) * drop + 0.62;
  const end = ground + 0.08;
  const across = (more: number, top: number, foot: number): readonly Corner[] => {
    const [a, b] = [insideAt(top, drop) + more, insideAt(foot, drop) + more];
    return [
      [-a, top],
      [a, top],
      [b, foot],
      [-b, foot],
    ];
  };
  const wall = (side: number): Bit => {
    const [a, b] = [insideAt(-0.66, drop) + BARK, insideAt(end, drop) + BARK];
    return shape(
      OAK.bark,
      [
        [side * a, -0.66],
        [side * (a - 0.24), -0.66],
        [side * (b - 0.28), end - 0.4],
        [side * (b - 0.12), end],
        [side * (b + 0.34), end],
        [side * (b + 0.02), end - 0.3],
      ],
      { z: -0.4, deep: 0.62 },
    );
  };
  return [
    // Two strong branches go up into the crown.
    ...[-1, 1].flatMap((side) => [
      line(OAK.bark, [side * 0.62, -0.62], [side * 1.5, -2], 0.42, { z: -0.9, deep: 0.3 }),
      line(OAK.bark, [side * 1.05, -1.3], [side * 2.2, -1.75], 0.24, { z: -0.9, deep: 0.25 }),
    ]),
    // Below the machine it is dark: that is where the baskets stand.
    shape(OAK.hollow, across(0.2, -0.6, end), { z: -0.62, deep: 0.2 }),
    shape(OAK.insideEdge, across(0, -0.5, low), { z: -0.3, deep: 0.03 }),
    shape(OAK.inside, across(-0.05, -0.45, low - 0.06), { z: -0.26, deep: 0.03 }),
    box(OAK.bark, 0, -0.56, 2 * insideAt(-0.66, drop) + 0.3, 0.16, { r: 0.05, z: -0.4, deep: 0.5 }),
    wall(-1),
    wall(1),
    // Furrows in the bark.
    ...[-1, 1].flatMap((side) =>
      Array.from({ length: rows + 1 }, (_, n) => {
        const y = n * drop + 0.05;
        return box(OAK.barkDark, side * (insideAt(y, drop) + 0.13), y, 0.05, 0.4, {
          r: 0.025,
          z: 0.21,
          deep: 0.03,
          turn: side * -30,
        });
      }),
    ),
  ];
}
/** Where the squirrel can stand with its basket. */
export const standBits: readonly Bit[] = [
  ball('#e9d9a6', 0, 0, 0.74, 0.2, { z: 0.06, deep: 0.12 }),
  ball('#cdb877', 0, 0.01, 0.52, 0.12, { z: 0.14, deep: 0.08 }),
];
/** The twigs in the crown: the leaves hide them until they are down. */
export function twigBits(rows: number): readonly Bit[] {
  const wide = 0.8 + rows * 0.13;
  const twig = (from: readonly [number, number], to: readonly [number, number], thick: number) =>
    [-1, 1].map((side) =>
      line(OAK.bark, [side * from[0], from[1]], [side * to[0], to[1]], thick, {
        z: -1.05,
        deep: thick * 0.8,
      }),
    );
  return [
    ...twig([1.4, -1.85], [1.75 * wide, -3.1], 0.3),
    ...twig([1.6, -2.4], [2.7 * wide, -3], 0.18),
    ...twig([2, -1.7], [3.1 * wide, -2.15], 0.2),
    ...twig([2.6, -1.9], [3.5 * wide, -2.75], 0.12),
    ...twig([2.8, -2], [3.9 * wide, -1.85], 0.11),
    ...twig([1.35, -1.8], [0.45, -2.6], 0.22),
    ...twig([0.8, -2.25], [0.15, -3.3], 0.13),
    ...twig([0.95, -2.15], [1.05, -3.2], 0.12),
    ...twig([0.7, -2.35], [0.1, -2.2], 0.09),
    ...twig([1.6, -2.5], [1.3, -3.4], 0.1),
  ];
}
/** The branch on which the next nuts wait, and the flap that lets them go. */
export const branchBits = (many: number): readonly Bit[] => {
  const long = 0.5 + Math.min(many > 6 ? 4 : 8, Math.max(1, many - 1)) * 0.36;
  return [
    line(OAK.bark, [-0.3, -0.6], [-long, -0.66], 0.12, { z: -0.1, deep: 0.3 }),
    box(OAK.barkDark, -0.24, -0.68, 0.09, 0.46, { r: 0.03, z: 0, deep: 0.3 }),
    box(OAK.barkDark, 0.24, -0.76, 0.09, 0.62, { r: 0.03, z: 0, deep: 0.3 }),
  ];
};
export const flapBits: readonly Bit[] = [
  box(LIGHT.bad, 0.2, 0, 0.42, 0.08, { r: 0.04, z: 0.02, deep: 0.3 }),
];
/** A leaf that falls, and what stands far behind. */
export const leafBits = (color: string): readonly Bit[] => [
  ball(color, 0, 0, 0.24, 0.13, { deep: 0.02 }),
  line(OAK.barkDark, [-0.12, 0], [0.16, 0], 0.02, { deep: 0.03 }),
];
const trunk = (x: number, size: number, color: string): readonly Bit[] => [
  box(OAK.bark, x, -0.32 * size, 0.09 * size, 0.7 * size, { r: 0.02, deep: 0.1 }),
  ball(color, x, -0.86 * size, 0.66 * size, 0.74 * size, { z: 0.05, deep: 0.16 }),
  ball(color, x - 0.2 * size, -0.66 * size, 0.42 * size, 0.42 * size, { z: 0.08, deep: 0.14 }),
  ball(color, x + 0.2 * size, -0.68 * size, 0.44 * size, 0.44 * size, { z: 0.08, deep: 0.14 }),
];
/** The wood behind the oak, the ground at 0 and about one unit high. */
export const WOODS: readonly Bit[] = [
  -4.7, -3.9, -3.2, -2.4, -1.7, -1, 1.05, 1.8, 2.5, 3.3, 4, 4.8,
].flatMap((x, n) => trunk(x, 0.62 + ((n * 5) % 4) * 0.1, LEAVES[(n * 3) % 4]!));
