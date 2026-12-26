import { ball, type Bit, box, type Corner, line, shape } from '../../shared/bits/bits';

/**
 * The landscapes in the book, one for every level, cut out of paper: three layers that stand up one
 * behind the other. Ten units wide and four high, with the fold at the bottom and `y` going down.
 */
export interface Land {
  readonly sky: string;
  /** From the back to the front. */
  readonly layers: readonly [readonly Bit[], readonly Bit[], readonly Bit[]];
}
const at = (n: number, seed: number) => {
  const one = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
  return one - Math.floor(one);
};

/** A hill or a row of them: `tops` are heights from the left edge to the right. */
function hills(color: string, tops: readonly number[], soft = true): Bit {
  const wide = 10 / (tops.length - 1);
  const steps = soft ? 6 : 1;
  const edge: Corner[] = [];
  tops.forEach((top, n) => {
    const next = tops[n + 1];
    if (next === undefined) return edge.push([5, -top]);
    for (let k = 0; k < steps; k++) {
      const s = k / steps;
      const ease = soft ? s * s * (3 - 2 * s) : s;
      edge.push([-5 + (n + s) * wide, -(top + (next - top) * ease)]);
    }
    return undefined;
  });
  return shape(color, [[-5, 0], ...edge, [5, 0]], { deep: 0.05 });
}
const move = (bits: readonly Bit[], x: number, y: number, size = 1): readonly Bit[] =>
  bits.map((bit) => {
    const isLine = bit.kind === 'line';
    return {
      ...bit,
      x: x + bit.x * size,
      y: y + bit.y * size,
      w: isLine ? x + bit.w * size : bit.w * size,
      h: isLine ? y + bit.h * size : bit.h * size,
      r: bit.r * size,
      points: bit.points?.map(([px, py]): Corner => [x + px * size, y + py * size]),
    };
  });
const thin = { deep: 0.04 } as const;
const over = { z: 0.04, deep: 0.04 } as const;
const cloud = (x: number, y: number, size = 1, color = '#ffffff') =>
  move(
    [
      ball(color, 0, 0, 1.5, 0.6, thin),
      ball(color, -0.5, 0.1, 0.8, 0.44, thin),
      ball(color, 0.55, 0.08, 0.9, 0.48, thin),
      ball(color, 0.1, -0.2, 0.8, 0.6, thin),
    ],
    x,
    y,
    size,
  );
const sun = (x: number, y: number, color = '#ffc93c', beam = '#ffe08a') => [
  ...Array.from({ length: 10 }, (_, n) => {
    const a = (n / 10) * Math.PI * 2;
    return line(
      beam,
      [x + Math.cos(a) * 0.62, y + Math.sin(a) * 0.62],
      [x + Math.cos(a) * 0.86, y + Math.sin(a) * 0.86],
      0.12,
      thin,
    );
  }),
  ball(color, x, y, 0.95, 0.95, thin),
];
const star = (x: number, y: number, size: number, color = '#ffe27a') =>
  shape(
    color,
    Array.from({ length: 10 }, (_, n): Corner => {
      const a = (n / 10) * Math.PI * 2 - Math.PI / 2;
      const r = size * (n % 2 ? 0.44 : 1);
      return [x + Math.cos(a) * r, y + Math.sin(a) * r];
    }),
    thin,
  );
const moon = (x: number, y: number, night: string) => [
  ball('#fff3c4', x, y, 1, 1, thin),
  ball(night, x + 0.28, y - 0.12, 0.86, 0.86, over),
];
const tree = (x: number, y: number, size = 1, leaf = '#4f9f4a', dark = '#3b8238') =>
  move(
    [
      box('#8a5a34', 0, -0.25, 0.16, 0.5, thin),
      ball(dark, 0, -0.8, 1, 0.95, thin),
      ball(leaf, -0.08, -0.86, 0.78, 0.74, over),
    ],
    x,
    y,
    size,
  );
const pine = (x: number, y: number, size = 1, color = '#2f7a55', snow = '') =>
  move(
    [
      box('#7a4e2e', 0, -0.12, 0.14, 0.26, thin),
      ...[0, 1, 2].map((n) =>
        shape(
          color,
          [
            [-0.5 + n * 0.1, -0.22 - n * 0.36],
            [0, -0.86 - n * 0.34],
            [0.5 - n * 0.1, -0.22 - n * 0.36],
          ],
          thin,
        ),
      ),
      ...(snow
        ? [
            shape(
              snow,
              [
                [-0.17, -1.26],
                [0, -1.54],
                [0.17, -1.26],
              ],
              over,
            ),
          ]
        : []),
    ],
    x,
    y,
    size,
  );
const house = (x: number, y: number, size: number, wall: string, roof: string) =>
  move(
    [
      box(wall, 0, -0.4, 0.9, 0.8, { ...thin, r: 0.02 }),
      shape(
        roof,
        [
          [-0.6, -0.76],
          [0, -1.3],
          [0.6, -0.76],
        ],
        over,
      ),
      box('#8a4f35', 0.18, -0.24, 0.24, 0.48, { ...over, r: 0.04 }),
      box('#ffe9a0', -0.2, -0.46, 0.24, 0.24, { ...over, r: 0.03 }),
    ],
    x,
    y,
    size,
  );
const tower = (x: number, y: number, wide: number, high: number, wall: string, lamp: string) => [
  box(wall, x, y - high / 2, wide, high, { ...thin, r: 0.03 }),
  ...Array.from({ length: Math.floor(high / 0.42) * 2 }, (_, n) =>
    box(
      lamp,
      x + (n % 2 ? 1 : -1) * wide * 0.23,
      y - 0.28 - Math.floor(n / 2) * 0.42,
      wide * 0.24,
      0.2,
      { ...over, r: 0.02 },
    ),
  ),
];
const flower = (x: number, y: number, color: string) => [
  line('#3f8a3f', [x, y], [x, y - 0.28], 0.05, thin),
  ball(color, x, y - 0.34, 0.24, 0.24, over),
  ball('#fff1b0', x, y - 0.34, 0.1, 0.1, { z: 0.07, deep: 0.03 }),
];
const flowers = (
  count: number,
  colors: readonly string[],
  up: (n: number) => number,
  seed: number,
) =>
  Array.from({ length: count }, (_, n) =>
    flower(
      -4.7 + ((n + 0.3 + at(n, seed) * 0.4) / count) * 9.4,
      -up(n),
      colors[n % colors.length]!,
    ),
  ).flat();
/** A band of water with a wavy edge. */
const water = (color: string, high: number, waves: number, seed = 0) =>
  hills(
    color,
    Array.from(
      { length: waves * 2 + 1 },
      (_, n) => high + (n % 2 ? 0.1 : -0.06) + at(n, seed) * 0.05,
    ),
  );
const weed = (x: number, y: number, high: number, color: string) =>
  [0, 1, 2].map((n) =>
    line(
      color,
      [x + (n - 1) * 0.16, y],
      [x + (n - 1) * 0.26 + (n % 2 ? 0.1 : -0.05), y - high * (1 - Math.abs(n - 1) * 0.28)],
      0.12,
      thin,
    ),
  );
const palm = (x: number, y: number, size: number) =>
  move(
    [
      line('#9a6a3c', [0, 0], [0.16, -1.3], 0.16, thin),
      ...[-2.6, -2.1, -1.2, -0.5, 0.1].map((a) =>
        line(
          '#3f9b50',
          [0.16, -1.3],
          [0.16 + Math.cos(a) * 0.66, -1.24 + Math.sin(a) * 0.4],
          0.16,
          over,
        ),
      ),
    ],
    x,
    y,
    size,
  );
const stars = (count: number, seed: number, color = '#fff4c8') =>
  Array.from({ length: count }, (_, n) =>
    star(
      -4.6 + ((n * 0.618 + at(n, seed) * 0.1) % 1) * 9.2,
      -1.9 - at(n, seed + 3) * 1.8,
      0.07 + at(n, seed + 5) * 0.1,
      color,
    ),
  );

const barn = (x: number, y: number, size: number) =>
  move(
    [
      box('#c9493b', 0, -0.45, 1.4, 0.9, { ...thin, r: 0.02 }),
      shape(
        '#7d3a30',
        [
          [-0.86, -0.84],
          [-0.5, -1.36],
          [0, -1.6],
          [0.5, -1.36],
          [0.86, -0.84],
        ],
        over,
      ),
      box('#fff4dc', 0, -0.32, 0.56, 0.64, { ...over, r: 0.02 }),
      line('#c9493b', [-0.24, -0.04], [0.24, -0.6], 0.06, { z: 0.08, deep: 0.03 }),
      line('#c9493b', [0.24, -0.04], [-0.24, -0.6], 0.06, { z: 0.08, deep: 0.03 }),
      box('#ffe9a0', 0, -1.12, 0.26, 0.26, { z: 0.08, deep: 0.03, r: 0.03 }),
    ],
    x,
    y,
    size,
  );
/** A fence along the whole page. */
const fence = (posts: number, color: string) => [
  ...[0.62, 0.88].map((up) => line(color, [-5, -up], [5, -up], 0.09, thin)),
  ...Array.from({ length: posts }, (_, n) =>
    box(color, -4.5 + (n * 9) / (posts - 1), -0.72, 0.16, 0.76, { ...over, r: 0.05 }),
  ),
];
const wheel = (x: number, y: number, size: number) =>
  move(
    [
      line('#8a5a7a', [0, 0], [-0.62, 1.7], 0.12, thin),
      line('#8a5a7a', [0, 0], [0.62, 1.7], 0.12, thin),
      ...Array.from({ length: 8 }, (_, n) => {
        const a = (n / 8) * Math.PI * 2;
        const b = ((n + 1) / 8) * Math.PI * 2;
        const [end, next] = [a, b].map((c): Corner => [Math.cos(c), Math.sin(c)]);
        return [
          line('#e7609c', [0, 0], end!, 0.06, over),
          line('#e7609c', end!, next!, 0.1, over),
          ball(['#ffc21a', '#4b8fd0', '#59b56a', '#e2574c'][n % 4]!, end![0], end![1] + 0.1, 0.32, 0.32, { z: 0.08, deep: 0.04 }), // prettier-ignore
        ];
      }).flat(),
      ball('#ffffff', 0, 0, 0.26, 0.26, { z: 0.08, deep: 0.04 }),
    ],
    x,
    y,
    size,
  );
const tent = (x: number, y: number, size: number, color: string) =>
  move(
    [
      ...[-0.6, -0.36, -0.12, 0.12, 0.36, 0.6].map((dx, n) =>
        box(n % 2 ? '#fff6ea' : color, dx, -0.36, 0.25, 0.72, thin),
      ),
      shape(
        color,
        [
          [-0.86, -0.7],
          [0, -1.42],
          [0.86, -0.7],
        ],
        over,
      ),
      shape(
        '#fff6ea',
        [
          [-0.3, -0.7],
          [0, -1.42],
          [0.3, -0.7],
        ],
        { z: 0.08, deep: 0.03 },
      ),
      shape(
        '#ffc21a',
        [
          [0, -1.42],
          [0, -1.72],
          [0.34, -1.57],
        ],
        over,
      ),
    ],
    x,
    y,
    size,
  );
const boat = (x: number, y: number, size: number, sail: string) =>
  move(
    [
      line('#7a4e2e', [0, 0], [0, -1.5], 0.07, thin),
      shape(
        sail,
        [
          [0.06, -1.46],
          [0.06, -0.4],
          [0.72, -0.4],
        ],
        over,
      ),
      shape(
        '#ff8f6b',
        [
          [-0.06, -1.3],
          [-0.06, -0.4],
          [-0.5, -0.4],
        ],
        over,
      ),
      shape(
        '#c9493b',
        [
          [-0.8, -0.26],
          [0.84, -0.26],
          [0.56, 0.16],
          [-0.56, 0.16],
        ],
        over,
      ),
    ],
    x,
    y,
    size,
  );
/** A dinosaur that eats leaves. */
const longNeck = (x: number, y: number, size: number) =>
  move(
    [
      line('#4f9f8a', [0.7, -0.62], [1.5, -0.3], 0.2, thin),
      ...[-0.42, 0.42].map((dx) => box('#3f8672', dx, -0.2, 0.26, 0.48, { ...thin, r: 0.1 })),
      ball('#4f9f8a', 0, -0.66, 1.6, 0.82, over),
      line('#4f9f8a', [-0.6, -0.76], [-1.06, -1.72], 0.28, over),
      ball('#4f9f8a', -1.24, -1.8, 0.62, 0.36, { z: 0.07, deep: 0.05 }),
      ball('#2b2140', -1.32, -1.86, 0.08, 0.08, { z: 0.13, deep: 0.02 }),
      ...[-0.3, 0.05, 0.4].map((dx) => ball('#8fd0b8', dx, -0.76, 0.2, 0.16, { z: 0.09, deep: 0.03 })), // prettier-ignore
    ],
    x,
    y,
    size,
  );

/** By the number in the id of their level. */
export const LANDS: readonly Land[] = [
  // A meadow in the morning.
  {
    sky: '#bfe6f7',
    layers: [
      [
        ...sun(-3.6, -3.1),
        ...cloud(1.4, -3.3),
        ...cloud(4, -2.8, 0.8),
        hills('#a5d58c', [1.7, 2.2, 1.5, 2.1, 1.6]),
      ],
      [hills('#7dc068', [1.2, 0.9, 1.4, 0.8, 1.3]), ...tree(-4.2, -1.05), ...tree(4.3, -1.15, 1.1)],
      [
        hills('#5aa850', [0.42, 0.3, 0.46, 0.34, 0.42]),
        ...flowers(9, ['#ff6f91', '#ffffff', '#ffb52e'], () => 0.3, 1),
      ],
    ],
  },
  // A little village.
  {
    sky: '#ffe3bf',
    layers: [
      [
        ...sun(3.4, -3, '#ff9d5c', '#ffc48f'),
        ...cloud(-2.6, -3.3, 0.9, '#fff6ea'),
        hills('#c8d98a', [1.5, 2, 1.7, 2.2, 1.6]),
      ],
      [
        hills('#a3c168', [0.9, 1.1, 0.9, 1.1, 0.9]),
        ...house(-4.1, -0.95, 1.15, '#fff4de', '#d9553f'),
        ...house(-1.4, -1, 0.9, '#ffe0c2', '#3f7fb5'),
        ...house(1.5, -1, 1, '#f7ead2', '#7b5aa6'),
        ...house(4.1, -0.95, 1.2, '#fff4de', '#3f9a68'),
      ],
      [
        hills('#7fae4f', [0.4, 0.34, 0.44, 0.32, 0.4]),
        ...tree(-2.8, -0.35, 0.7),
        ...tree(2.9, -0.35, 0.75),
      ],
    ],
  },
  // By the pond.
  {
    sky: '#cfeee0',
    layers: [
      [...cloud(-3, -3.2), ...cloud(2.6, -3.4, 0.9), hills('#9fd3a5', [1.9, 1.5, 2.1, 1.6, 2])],
      [
        hills('#6fb87c', [1.3, 1.1, 1.2, 1, 1.35]),
        ...tree(-4, -1.1, 1.1, '#79c46a', '#5aa850'),
        ...tree(3.6, -1.05, 0.9, '#79c46a', '#5aa850'),
      ],
      [
        water('#58b4d8', 0.55, 7),
        ...weed(-4.6, -0.2, 1, '#2f7d4c'),
        ...weed(4.6, -0.2, 1.1, '#2f7d4c'),
        ...[-2.4, 0.4, 2.7].flatMap((x) => [
          ball('#3f9b57', x, -0.24, 0.8, 0.22, over),
          ball('#ff9fc4', x + 0.1, -0.36, 0.24, 0.2, { z: 0.08, deep: 0.04 }),
        ]),
      ],
    ],
  },
  // In the mountains.
  {
    sky: '#cfe3ff',
    layers: [
      [
        ...cloud(-0.2, -3.5, 0.8),
        hills('#8d9cc4', [1.2, 3.2, 1.6, 3.6, 1.8, 3, 1.3], false),
        ...[
          [-3.333, 3.2],
          [0, 3.6],
          [3.333, 3],
        ].map(([x, top]) =>
          shape(
            '#ffffff',
            [
              [x! - 0.42, -top! + 0.5],
              [x!, -top!],
              [x! + 0.42, -top! + 0.5],
              [x! + 0.1, -top! + 0.38],
              [x! - 0.12, -top! + 0.52],
            ],
            over,
          ),
        ),
      ],
      [
        hills('#6aa27a', [1.5, 1, 1.4, 0.9, 1.5]),
        ...[-4.4, -3.6, 3.5, 4.4].flatMap((x, n) => pine(x, -1.15 + (n % 2) * 0.1, 0.85)),
      ],
      [
        hills('#5b9a58', [0.45, 0.3, 0.4, 0.3, 0.45]),
        ...flowers(6, ['#6f7de0', '#ffffff'], () => 0.28, 4),
      ],
    ],
  },
  // A night full of stars.
  {
    sky: '#2f3f78',
    layers: [
      [...stars(16, 2), ...moon(3.5, -3.1, '#2f3f78'), hills('#44548f', [1.6, 2.1, 1.5, 2, 1.7])],
      [
        hills('#33457a', [1.1, 1.3, 0.9, 1.3, 1]),
        ...house(-3.9, -1.05, 1.1, '#6b6aa5', '#4a3a6e'),
        ...pine(3.6, -1.05, 1, '#27506b'),
        ...pine(4.4, -1, 0.8, '#27506b'),
      ],
      [
        hills('#27386a', [0.42, 0.32, 0.44, 0.32, 0.4]),
        ...[-2.6, -0.4, 1.9].map((x) => star(x, -0.5, 0.16, '#fff0a0')),
      ],
    ],
  },
  // At the seaside.
  {
    sky: '#c4ecfb',
    layers: [
      [...sun(-3.4, -3), ...cloud(2.2, -3.3), water('#5fb7de', 1.9, 6, 2)],
      [
        water('#3d9ccc', 1.25, 8, 3),
        box('#9a5b34', 3.4, -1.2, 1.3, 0.26, { ...over, r: 0.1 }),
        line('#7a4526', [3.4, -1.3], [3.4, -2.6], 0.08, over),
        shape(
          '#ffffff',
          [
            [3.5, -2.5],
            [4.3, -1.45],
            [3.5, -1.45],
          ],
          over,
        ),
        shape(
          '#ff7a66',
          [
            [3.3, -2.3],
            [2.8, -1.45],
            [3.3, -1.45],
          ],
          over,
        ),
      ],
      [
        hills('#f2d595', [0.6, 0.4, 0.34, 0.42, 0.55]),
        ...palm(-4.3, -0.45, 1.5),
        star(-1.7, -0.24, 0.22, '#ff8a5c'),
        ball('#ffffff', 1.4, -0.2, 0.34, 0.24, over),
      ],
    ],
  },
  // In the forest.
  {
    sky: '#d9f0d0',
    layers: [
      [
        ...[-4.6, -3.2, -1.8, -0.5, 0.9, 2.2, 3.4, 4.6].flatMap((x, n) =>
          pine(x, -1.2, 1.35 + (n % 3) * 0.16, '#8cc39a'),
        ),
        hills('#a9d6a4', [1.5, 1.7, 1.5, 1.7, 1.5]),
      ],
      [
        ...[-4.3, -2.9, 3, 4.4].flatMap((x, n) => pine(x, -0.8, 1.3 + (n % 2) * 0.2, '#4f9468')),
        hills('#6fae69', [1, 0.85, 1.05, 0.85, 1]),
      ],
      [
        hills('#4e8e4a', [0.42, 0.34, 0.42, 0.32, 0.42]),
        ...[-2.4, 0.5, 2.6].flatMap((x, n) => [
          box('#fff4e0', x, -0.42, 0.14, 0.3, over),
          ball(n % 2 ? '#e2873b' : '#d8423c', x, -0.6, 0.44, 0.3, over),
          ball('#ffffff', x - 0.08, -0.64, 0.08, 0.08, { z: 0.08, deep: 0.03 }),
        ]),
      ],
    ],
  },
  // A desert with a long way to go.
  {
    sky: '#ffe9b8',
    layers: [
      [
        ...sun(-3.3, -3.1, '#ff8a4a', '#ffb77a'),
        hills('#f0c987', [1.4, 1.7, 1.4, 1.8, 1.5]),
        shape(
          '#dba35c',
          [
            [0.8, -1.5],
            [2.3, -3.1],
            [3.8, -1.5],
          ],
          over,
        ),
        shape(
          '#c98c48',
          [
            [2.3, -3.1],
            [3.8, -1.5],
            [2.7, -1.5],
          ],
          { z: 0.07, deep: 0.03 },
        ),
      ],
      [
        hills('#e6b067', [1.1, 0.8, 1.2, 0.8, 1.1]),
        ...palm(-4.2, -0.9, 1.2),
        ...palm(4.3, -0.95, 1),
      ],
      [
        hills('#d99a4e', [0.4, 0.3, 0.44, 0.3, 0.4]),
        ...[-2.5, 2.2].flatMap((x) => [
          line('#4f9a55', [x, -0.3], [x, -1.05], 0.24, over),
          line('#4f9a55', [x, -0.62], [x + 0.3, -0.62], 0.16, over),
          line('#4f9a55', [x + 0.3, -0.62], [x + 0.3, -0.9], 0.16, over),
        ]),
      ],
    ],
  },
  // Deep snow.
  {
    sky: '#dfeaf8',
    layers: [
      [
        ...Array.from({ length: 16 }, (_, n) =>
          ball('#ffffff', -4.7 + ((n * 0.618) % 1) * 9.4, -1.8 - at(n, 8) * 2, 0.12, 0.12, thin),
        ),
        hills('#c3d5ec', [1.7, 2.3, 1.6, 2.4, 1.8]),
      ],
      [
        hills('#dbe7f6', [1.1, 0.9, 1.3, 0.9, 1.1]),
        ...[-4.4, -3.4, 3.3, 4.4].flatMap((x, n) =>
          pine(x, -1, 1 + (n % 2) * 0.2, '#4b8a7c', '#ffffff'),
        ),
      ],
      [
        hills('#f5f9ff', [0.45, 0.34, 0.46, 0.34, 0.45]),
        line('#8a5a34', [-1.6, -0.36], [-1.2, -0.66], 0.07, over),
        line('#8a5a34', [1.4, -0.36], [1.7, -0.7], 0.07, over),
      ],
    ],
  },
  // A big town.
  {
    sky: '#ffd9cf',
    layers: [
      [
        ...cloud(-1.2, -3.5, 0.8, '#fff5f0'),
        ...[-4.2, -2.7, -1.2, 0.5, 2, 3.6].flatMap((x, n) =>
          tower(x, 0, 1.1, 2 + ((n * 7) % 5) * 0.3, '#b9a3c9', '#e6d7ee'),
        ),
      ],
      [
        ...[-4.5, -3.2, 3, 4.4].flatMap((x, n) =>
          tower(
            x,
            0,
            1,
            1.7 + (n % 2) * 0.45,
            ['#e0816d', '#5f8fc0', '#e8b24f', '#6aa886'][n]!,
            '#fff3c4',
          ),
        ),
        hills('#8d93a8', [0.7, 0.7]),
      ],
      [
        hills('#6d7389', [0.36, 0.36]),
        ...[-3.6, -1.8, 0, 1.8, 3.6].map((x) => box('#ffffff', x, -0.17, 0.7, 0.06, over)),
        ...[-2.6, 2.6].flatMap((x) => [
          line('#4b5064', [x, -0.36], [x, -1.15], 0.07, thin),
          ball('#ffe27a', x, -1.2, 0.26, 0.26, over),
        ]),
      ],
    ],
  },
  // In the jungle.
  {
    sky: '#d8f3c0',
    layers: [
      [
        ...sun(0, -3.2, '#ffe066', '#fff0a8'),
        hills('#9bd17f', [2.4, 1.8, 1.4, 1.8, 2.4]),
        ...palm(-3.4, -1.9, 1.1),
        ...palm(3, -1.9, 1.1),
      ],
      [hills('#5fae5a', [1.4, 0.9, 0.8, 0.9, 1.4]), ...palm(-4.4, -1, 1.7), ...palm(4.1, -1, 1.7)],
      [
        hills('#3f8f4a', [0.5, 0.32, 0.4, 0.32, 0.5]),
        ...[-4.4, -3.7, 3.7, 4.4].flatMap((x) => weed(x, -0.2, 0.95, '#2c7a42')),
        ...flowers(4, ['#ff5f8a', '#ffb52e'], () => 0.26, 6),
      ],
    ],
  },
  // Under the sea.
  {
    sky: '#7fd0e6',
    layers: [
      [
        ...Array.from({ length: 14 }, (_, n) =>
          ball(
            '#c9f1fb',
            -4.6 + ((n * 0.618) % 1) * 9.2,
            -1.7 - at(n, 4) * 2.1,
            0.1 + at(n, 9) * 0.18,
            0.1 + at(n, 9) * 0.18,
            thin,
          ),
        ),
        hills('#58b3d0', [1.9, 1.5, 2.1, 1.4, 1.9]),
      ],
      [
        hills('#3a93b8', [1.3, 0.9, 1.1, 0.9, 1.3]),
        ...weed(-4.2, -0.8, 1.7, '#3f9f6d'),
        ...weed(-3.3, -0.8, 1.2, '#58b683'),
        ...weed(4.2, -0.8, 1.6, '#3f9f6d'),
      ],
      [
        hills('#efd69a', [0.45, 0.34, 0.42, 0.32, 0.45]),
        ...[-2.3, 2.5].flatMap((x, n) =>
          [0, 1, 2].map((k) =>
            line(
              n ? '#ff9a5c' : '#ff6f91',
              [x, -0.3],
              [x + (k - 1) * 0.34, -0.96 + Math.abs(k - 1) * 0.16],
              0.16,
              over,
            ),
          ),
        ),
        star(0.3, -0.22, 0.2, '#ff8a5c'),
      ],
    ],
  },
  // A castle far away.
  {
    sky: '#e6d9f7',
    layers: [
      [
        ...cloud(-3, -3.3, 0.9),
        ...cloud(3.4, -3, 0.8),
        hills('#b4a3d6', [1.5, 1.9, 1.7, 1.9, 1.5]),
        ...[-0.9, 0.9].flatMap((x) => [
          box('#d8cbe8', x, -2.3, 0.5, 1.3, { ...over, r: 0.02 }),
          shape(
            '#d6527f',
            [
              [x - 0.38, -2.9],
              [x, -3.7],
              [x + 0.38, -2.9],
            ],
            { z: 0.07, deep: 0.04 },
          ),
        ]),
        box('#e7dcf3', 0, -2.1, 1.5, 0.9, { z: 0.06, deep: 0.04, r: 0.02 }),
      ],
      [
        hills('#8fbf7a', [1.2, 0.9, 1.3, 0.9, 1.2]),
        ...tree(-4.2, -1.05, 1.1),
        ...tree(-3.2, -0.95, 0.8),
        ...tree(4.2, -1.05, 1.15),
      ],
      [
        hills('#6aa85c', [0.42, 0.32, 0.44, 0.32, 0.42]),
        ...flowers(8, ['#c77ad8', '#ffffff', '#ffd14a'], () => 0.29, 11),
      ],
    ],
  },
  // Among the planets, on the last page.
  {
    sky: '#241f52',
    layers: [
      [
        ...stars(18, 7),
        ball('#f2a65a', -3.3, -3, 1.1, 1.1, over),
        line('#ffd9a0', [-4.1, -2.8], [-2.5, -3.2], 0.12, { z: 0.09, deep: 0.05 }),
        ball('#6fb7e8', 3.6, -3.2, 0.7, 0.7, over),
        hills('#4a3f8c', [1.3, 1.7, 1.4, 1.8, 1.3]),
      ],
      [
        hills('#6a5bb0', [1, 0.8, 1.1, 0.8, 1]),
        ...[-4, 4.2].flatMap((x) => [
          box('#f3f0ff', x, -1.6, 0.5, 1.1, { ...over, r: 0.24 }),
          shape(
            '#ff6f6f',
            [
              [x - 0.25, -2.02],
              [x, -2.55],
              [x + 0.25, -2.02],
            ],
            { z: 0.06, deep: 0.04 },
          ),
          ball('#6fb7e8', x, -1.75, 0.24, 0.24, { z: 0.1, deep: 0.04 }),
        ]),
      ],
      [
        hills('#9184d6', [0.42, 0.32, 0.44, 0.32, 0.42]),
        ...[-3, -0.8, 1.5, 3.4].map((x, n) =>
          ball('#7a6cc4', x, -0.18, 0.5 + (n % 2) * 0.2, 0.16, over),
        ),
      ],
    ],
  },
  // 15: a farm.
  {
    sky: '#bfe8f7',
    layers: [
      [
        ...cloud(2.6, -3.6, 0.9),
        ...sun(-3.7, -3.4),
        hills('#a9d67c', [1.5, 1.9, 1.5, 1.8, 1.4]),
        ...[-1.2, -0.4, 0.4, 1.2].map((x) => line('#8fc163', [x * 1.4, -1.6], [x * 2.6, -1.1], 0.07, over)), // prettier-ignore
      ],
      [
        hills('#7fbe58', [0.9, 1.05, 0.9, 1.1, 0.95]),
        ...barn(-3.4, -0.85, 1.35),
        ...tower(4, -0.9, 0.62, 1.5, '#d9dfe6', '#b8c2cd'),
        ball('#9fb0c0', 4, -2.4, 0.62, 0.56, over),
      ],
      [
        hills('#5fa843', [0.42, 0.5, 0.4, 0.5, 0.42]),
        ...fence(10, '#fff4dc'),
        ...flowers(6, ['#ffd14a', '#ffffff', '#ff8fb0'], () => 0.3, 15),
      ],
    ],
  },
  // 16: an autumn wind.
  {
    sky: '#dfe9f2',
    layers: [
      [
        ...cloud(-2.8, -3.6, 1.1, '#f5f7fb'),
        ...cloud(2.4, -3.3, 0.9, '#f5f7fb'),
        hills('#e2b25c', [1.7, 2.1, 1.6, 2, 1.5]),
      ],
      [
        hills('#d08a3e', [1, 1.2, 0.9, 1.15, 1]),
        ...tree(-4.1, -0.95, 1.5, '#e8873a', '#c9642a'),
        ...tree(-2.7, -1, 1.1, '#f2b632', '#d9942a'),
        ...tree(3.1, -1, 1.2, '#d9543a', '#b53d2c'),
        ...tree(4.3, -0.95, 1.5, '#f2b632', '#d9942a'),
      ],
      [
        hills('#a9672f', [0.4, 0.5, 0.36, 0.5, 0.42]),
        // Leaves on the wind, and some that lie there already.
        ...Array.from({ length: 16 }, (_, n) => {
          const flies = n < 9;
          const x = -4.6 + ((n * 0.618) % 1) * 9.2;
          const y = flies ? -1.3 - at(n, 16) * 2.2 : -0.28 - at(n, 3) * 0.14;
          const color = ['#e8873a', '#f2b632', '#d9543a'][n % 3]!;
          return shape(color, [[x - 0.17, y], [x, y - 0.12], [x + 0.19, y - 0.04], [x + 0.02, y + 0.12]], over); // prettier-ignore
        }),
      ],
    ],
  },
  // 17: a fair.
  {
    sky: '#ffd9c2',
    layers: [
      [
        ...cloud(-0.4, -3.8, 0.8, '#fff2ea'),
        hills('#f3b58e', [1.2, 1.4, 1.2, 1.4, 1.2]),
        ...wheel(3, -2.5, 1.35),
      ],
      [
        hills('#e08e6b', [0.9, 0.8, 0.95, 0.8, 0.9]),
        ...tent(-3.4, -0.75, 1.5, '#e2574c'),
        ...tent(-1.2, -0.75, 1, '#4b8fd0'),
      ],
      [
        hills('#c96f55', [0.36, 0.44, 0.34, 0.44, 0.36]),
        // A string of flags from one side to the other.
        ...Array.from({ length: 13 }, (_, n) => {
          const x = -4.8 + n * 0.8;
          const y = -3.95 + Math.sin((n / 12) * Math.PI) * 0.5;
          const color = ['#ffc21a', '#4b8fd0', '#59b56a', '#e7609c'][n % 4]!;
          return shape(
            color,
            [
              [x - 0.26, y],
              [x + 0.26, y],
              [x, y + 0.42],
            ],
            over,
          );
        }),
      ],
    ],
  },
  // 18: a harbour.
  {
    sky: '#bfe3f5',
    layers: [
      [
        ...cloud(1.2, -3.7, 1),
        hills('#9cc9b0', [1.5, 1.2, 1.1, 1.3, 1.7]),
        box('#ffffff', -3.9, -2.1, 0.5, 1.7, { ...over, r: 0.04 }),
        box('#e2574c', -3.9, -1.8, 0.52, 0.34, { z: 0.08, deep: 0.03 }),
        box('#e2574c', -3.9, -2.5, 0.52, 0.34, { z: 0.08, deep: 0.03 }),
        box('#ffe27a', -3.9, -3.12, 0.4, 0.36, { ...over, r: 0.05 }),
        shape(
          '#e2574c',
          [
            [-4.24, -3.28],
            [-3.9, -3.62],
            [-3.56, -3.28],
          ],
          over,
        ),
      ],
      [
        water('#5fb2dd', 1, 6, 18),
        ...boat(-1.5, -0.95, 1.1, '#ffc21a'),
        ...boat(3.2, -0.95, 1.4, '#ffffff'),
      ],
      [
        water('#3d8fc4', 0.5, 7, 5),
        ...[-4.5, -3.7, -2.9].map((x) => box('#8a5a34', x, -0.45, 0.16, 0.9, over)),
        box('#a9713f', -3.9, -0.85, 2.2, 0.16, { ...over, r: 0.03 }),
      ],
    ],
  },
  // 19: a volcano, a long time ago.
  {
    sky: '#ffe0b0',
    layers: [
      [
        ...cloud(0.5, -3.75, 1.2, '#e9d9d2'),
        shape(
          '#9a6a5c',
          [
            [-2.4, 0],
            [-0.3, -2.9],
            [0.2, -2.7],
            [0.7, -2.95],
            [3, 0],
          ],
          thin,
        ),
        shape('#f0653a', [[-0.3, -2.9], [0.2, -2.7], [0.7, -2.95], [0.95, -2.62], [0.6, -2.2], [0.36, -2.5], [0.14, -1.7], [-0.12, -2.46], [-0.56, -2.4]], over), // prettier-ignore
        hills('#c9b45c', [1.2, 0.8, 0.7, 0.9, 1.3]),
      ],
      [
        hills('#8fae4a', [0.95, 0.8, 0.9, 0.8, 1]),
        ...palm(-3.9, -0.8, 1.35),
        ...longNeck(3.1, -0.7, 1.1),
      ],
      [
        hills('#5f8f3a', [0.42, 0.34, 0.44, 0.34, 0.42]),
        ...[-4.4, -2.2, 0.4, 2.2, 4.5].flatMap((x, n) => weed(x, -0.3, 0.55 + (n % 2) * 0.16, '#3f7a34')), // prettier-ignore
      ],
    ],
  },
  // 20: after the rain.
  {
    sky: '#cfeafb',
    layers: [
      [
        ...['#e2574c', '#f2963a', '#ffd23e', '#59b56a', '#4b8fd0', '#8b5cd6'].map((color, n) => {
          const r = 3.5 - n * 0.24;
          const arc = Array.from({ length: 19 }, (_, k) => (k / 18) * Math.PI);
          const edge = (radius: number) =>
            arc.map((a): Corner => [Math.cos(a) * radius, -0.5 - Math.sin(a) * radius]);
          return shape(color, [...edge(r), ...edge(r - 0.25).reverse()], { z: n * 0.004, deep: 0.03 }); // prettier-ignore
        }),
        hills('#a8dca0', [1.3, 1, 0.8, 1, 1.3]),
      ],
      [
        hills('#79c26d', [0.9, 0.75, 0.85, 0.75, 0.9]),
        ...cloud(-3.6, -3.1, 1.15),
        ...cloud(3.7, -3.2, 1.15),
        ...tree(4.2, -0.8, 1.1),
      ],
      [
        hills('#4fa354', [0.4, 0.46, 0.36, 0.46, 0.4]),
        ball('#9fd6ee', -1.6, -0.2, 1.7, 0.24, over),
        ball('#9fd6ee', 2.4, -0.18, 1.2, 0.2, over),
        ...flowers(7, ['#e7609c', '#ffffff', '#8b5cd6'], () => 0.32, 20),
      ],
    ],
  },
];
export const landOf = (stage: number): Land => LANDS[(stage - 1) % LANDS.length]!;
