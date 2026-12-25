import {
  along,
  backbone,
  bone,
  type Dot,
  type Joint,
  limb,
  oval,
  rounded,
  sideSkull,
  smooth,
  stroke,
} from './xray-draw';
import { type Leg, legBones, legHits, legShape } from './xray-four';
import {
  type Body,
  cheek,
  degrees,
  eye,
  INK,
  middle,
  part,
  sideRibs,
  smile,
  spots,
} from './xray-parts';

/** The animals that do not stand on four long legs. */

export function fish(): Body {
  const back: readonly Dot[] = [[84, 58], [66, 57], [46, 59], [29, 60]]; // prettier-ignore
  const line = rounded(back);
  const comb = [0.06, 0.15, 0.24, 0.33, 0.42, 0.51, 0.6, 0.69, 0.78].map((share, i) => {
    const [x, y] = along(line, share).at;
    const long = [15, 18, 19.5, 19, 17, 14.5, 11.5, 8.5, 6][i]!;
    const one = (s: 1 | -1) =>
      stroke([[x, y + s], [x - 3, y + s * long * 0.55], [x - 7, y + s * long]], 0.85, 0.5); // prettier-ignore
    return one(1) + one(-1);
  });
  const rays = [-15, -9, -3, 3, 9, 15].map((by) => stroke([[28, 60 + by * 0.12], [19, 60 + by * 0.7], [12, 60 + by * 1.12]], 0.8, 0.5)); // prettier-ignore
  const shape: readonly Dot[] = [[108, 61], [100, 47], [84, 37], [64, 34.5], [44, 44], [28, 56], [28, 64], [44, 76], [64, 85], [84, 82], [100, 74]]; // prettier-ignore
  return {
    outside: [
      { d: smooth([[31, 60], [20, 47], [8, 38], [10, 52], [14, 60], [10, 68], [8, 82], [20, 73]], true), fill: '#f0762e' }, // prettier-ignore
      {
        d: smooth(
          [
            [78, 38],
            [66, 22],
            [50, 24],
            [46, 45],
          ],
          true,
        ),
        fill: '#f0762e',
      },
      {
        d: smooth(
          [
            [70, 82],
            [62, 97],
            [50, 94],
            [54, 78],
          ],
          true,
        ),
        fill: '#f0762e',
      },
      { d: smooth(shape, true), fill: '#ff9d3c' },
      {
        d: stroke(
          [
            [78, 39],
            [73, 60],
            [78, 81],
          ],
          3,
        ),
        fill: '#fff4df',
        line: false,
      },
      {
        d: stroke(
          [
            [50, 43],
            [47, 60],
            [50, 77],
          ],
          2.4,
        ),
        fill: '#fff4df',
        line: false,
      },
      { d: smooth([[72, 62], [58, 60], [54, 68], [60, 76], [70, 72]], true), fill: '#f0762e', line: 'own' }, // prettier-ignore
      ...eye(95, 54, 3),
      cheek(91, 66),
      smile([[106, 65], [102, 68], [98, 67]]), // prettier-ignore
    ],
    bones: [
      part('tail', rays.join(''), [[20, 52, 6], [20, 68, 6], [13, 45, 5], [13, 75, 5]]), // prettier-ignore
      part('ribs', comb.join(''), [[70, 45, 7], [70, 70, 7], [58, 46, 6], [57, 70, 6], [46, 51, 5], [46, 68, 5]]), // prettier-ignore
      part('spine', backbone(back, 14, 1.9, 1.1, 0), spots(back, 3.4, 8)),
      part(
        'skull',
        smooth([[106, 61], [99, 50], [88, 44], [82, 50], [84, 60], [82, 70], [89, 74], [99, 69]], true), // prettier-ignore
        [[93, 59, 12]],
        oval(95, 55, 3.4) + stroke([[87, 50], [85.6, 60], [88, 69]], 0.7) + stroke([[104, 64], [98, 65]], 0.5), // prettier-ignore
      ),
    ],
    organs: [],
    belly: [[73, 72], [62, 73], [66, 64]], // prettier-ignore
    cracks: [],
  };
}

export function snake(): Body {
  const chain: readonly Dot[] = [[8, 104], [20, 97], [32, 103], [46, 104], [56, 92], [50, 78], [56, 65], [71, 65], [78, 78], [76, 94], [88, 104], [103, 97], [106, 80], [98, 64], [92, 49], [94, 36]]; // prettier-ignore
  const line = rounded(chain, 5);
  const wide = (share: number) => 2 + 5 * Math.min(1, share * 2.6) - 1.4 * Math.max(0, share - 0.75) * 4; // prettier-ignore
  const body: readonly Joint[] = line.map(([x, y], i) => [x, y, wide(i / (line.length - 1))]);
  const ribs = Array.from({ length: 58 }, (_, i) => {
    const share = 0.14 + (i / 57) * 0.8;
    const { at, way } = along(line, share);
    const r = wide(share) * 0.68;
    const one = (s: 1 | -1) => {
      const put = (u: number, v: number): Dot => [at[0] + Math.cos(way) * u - Math.sin(way) * v * s, at[1] + Math.sin(way) * u + Math.cos(way) * v * s]; // prettier-ignore
      return stroke([put(0, 0.6), put(-0.9, r * 0.6), put(-2, r)], 0.44, 0.34);
    };
    return one(1) + one(-1);
  });
  const skull = sideSkull([95, 28, 6], [105.5, 30.5, 3.2], 0.8);
  const bands = [0.12, 0.2, 0.28, 0.36, 0.44, 0.52, 0.6, 0.68, 0.76, 0.84].map((share) => {
    const { at, way } = along(line, share);
    return oval(at[0], at[1], wide(share) * 0.62, wide(share) * 0.42, (way * 180) / Math.PI);
  });
  return {
    outside: [
      { d: stroke([[110, 31], [116, 30.5]], 0.7) + stroke([[116, 30.5], [119, 28.500]], 0.55) + stroke([[116, 30.5], [119, 32.4]], 0.55), fill: '#e2574c', line: false }, // prettier-ignore
      { d: limb(...body), fill: '#6bbf59' },
      { d: limb([95, 28, 8.6], [106, 31, 5.6]), fill: '#6bbf59' },
      { d: bands.join(''), fill: '#3f8f46', line: false },
      ...eye(99, 25.5, 2.2),
      cheek(98, 32),
      smile([[109, 32.5], [105, 34.4], [101, 33.4]]), // prettier-ignore
    ],
    bones: [
      part('ribs', ribs.join(''), [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].flatMap((share) => {
        const { at, way } = along(line, share);
        const by = wide(share) * 0.75;
        return [1, -1].map((s): Joint => [at[0] - Math.sin(way) * by * s, at[1] + Math.cos(way) * by * s, 2.6]); // prettier-ignore
      })), // prettier-ignore
      part('spine', backbone(line, 74, 0.6, 1.25, 0), spots(line, 2.8, 22)),
      part('skull', skull.bone, [[95, 28, 6.500], [104, 31, 4.500]], skull.holes), // prettier-ignore
    ],
    organs: [],
    belly: [[55, 90], [76, 80], [102, 96], [63, 64]], // prettier-ignore
    cracks: [],
  };
}

export function frog(): Body {
  const front: Leg = [[70, 80], [79, 91], [73, 102], [84, 109]]; // prettier-ignore
  const hind: Leg = [[36, 90], [61, 87], [33, 103], [55, 109]]; // prettier-ignore
  const back: readonly Dot[] = [[38, 76], [48, 65], [60, 57], [72, 52]]; // prettier-ignore
  const skull = sideSkull([79, 52, 8.5], [95, 59, 4.6], 0.9);
  const toes = (x: number, y: number) =>
    [-2.6, 0, 2.2].map((by) => limb([x, y, 1.6], [x + 7, y + by, 1.9])).join('');
  const toeBones = (x: number, y: number) =>
    [-2.2, 0, 2].map((by) => stroke([[x, y], [x + 7, y + by]], 0.6, 0.5)).join(''); // prettier-ignore
  return {
    outside: [
      { d: legShape(front.map(([x, y]) => [x + 9, y - 1] as const) as never, 3.6), fill: '#3f9a4a' }, // prettier-ignore
      { d: oval(84, 41, 6.6), fill: '#3f9a4a' },
      { d: limb([42, 84, 18], [62, 71, 18.5], [76, 59, 15.5]), fill: '#63bf5a' },
      { d: limb([78, 57, 14], [96, 62, 7.6]), fill: '#63bf5a' },
      { d: smooth([[92, 70], [80, 72], [70, 84], [62, 96], [74, 90], [86, 80]], true), fill: '#dff0b4', line: false }, // prettier-ignore
      { d: legShape(front, 3.9) + toes(84, 109), fill: '#63bf5a', line: 'own' },
      { d: limb([36, 90, 10], [61, 87, 6.4], [33, 103, 4.4]) + limb([33, 103, 4.4], [55, 109, 3.6]) + toes(55, 109), fill: '#63bf5a', line: 'own' }, // prettier-ignore
      { d: oval(75, 41, 7.2), fill: '#63bf5a', line: 'own' },
      { d: oval(76, 40.5, 5), fill: '#fff6c9', line: false },
      ...eye(77.5, 40.5, 2.8),
      { d: oval(46, 72, 3.4, 2.4, -30) + oval(58, 62, 2.8, 2, -30) + oval(36, 82, 2.6, 2, -40), fill: '#3f9a4a', line: false }, // prettier-ignore
      cheek(84, 62),
      smile([[102, 63], [92, 67.5], [82, 66]]), // prettier-ignore
    ],
    bones: [
      part('hindLeg', legBones(hind, 4.8) + toeBones(55, 109), [...legHits(hind, 4), [61, 109, 4]]), // prettier-ignore
      part('frontLeg', legBones(front, 3.9) + toeBones(84, 109), [...legHits(front, 3.6), [89, 109, 4]]), // prettier-ignore
      part('pelvis', limb([36, 89, 2.6], [40, 76, 1.500]), [[38, 82, 4.500]]), // prettier-ignore
      part('spine', backbone(back, 9, 1.7), spots(back, 3.4, 7)),
      part('skull', skull.bone, [[79, 52, 8], [89, 57, 6], [95, 60, 5]], skull.holes), // prettier-ignore
    ],
    organs: [],
    belly: [[58, 78], [66, 72], [50, 84]], // prettier-ignore
    cracks: [
      { part: 'frontLeg', at: middle(front[1], front[2]), turn: degrees(front[1], front[2]), wide: 3.6 }, // prettier-ignore
      { part: 'hindLeg', at: middle(hind[1], hind[2]), turn: degrees(hind[1], hind[2]), wide: 4 },
    ],
  };
}

export function bat(): Body {
  const flip = (d: (x: (x: number) => number) => string) => d((x) => x) + d((x) => 120 - x);
  const twice = (hits: readonly Joint[]): readonly Joint[] => [
    ...hits,
    ...hits.map(([x, y, r]): Joint => [120 - x, y, r]),
  ];
  const [shoulder, elbow, wrist] = [[50.5, 55], [38, 65], [27, 41]] as const satisfies readonly Dot[]; // prettier-ignore
  const tips: readonly (readonly Dot[])[] = [
    [wrist, [14, 38], [4, 51]],
    [wrist, [16, 56], [9, 77]],
    [wrist, [25, 66], [23, 87]],
    [wrist, [34, 70], [39, 87]],
  ];
  const wing = (x: (x: number) => number) =>
    `M${x(50)} 53C${x(42)} 60 ${x(36)} 50 ${x(27)} 39C${x(16)} 34 ${x(6)} 40 ${x(3)} 52C${x(9)} 56 ${x(11)} 66 ${x(8)} 78C${x(15)} 72 ${x(21)} 78 ${x(23)} 89C${x(28)} 80 ${x(35)} 80 ${x(39)} 89C${x(42)} 80 ${x(48)} 79 ${x(54)} 82z`;
  const spine: readonly Dot[] = [[60, 47], [60, 66], [60, 83]]; // prettier-ignore
  const put = (way: (x: number) => number, [x, y]: Dot): Dot => [way(x), y];
  return {
    outside: [
      { d: flip(wing), fill: '#7a5fa8' },
      { d: flip((x) => limb([x(54), 88, 2.6], [x(53), 97, 1.9])), fill: '#4d3a75' },
      { d: flip((x) => `M${x(50)} 32L${x(43)} 11L${x(59)} 23z`), fill: '#5b4688' },
      { d: limb([60, 60, 13], [60, 78, 10.5]), fill: '#5b4688' },
      { d: oval(60, 34, 15, 14), fill: '#5b4688' },
      { d: flip((x) => `M${x(50)} 27L${x(46)} 16L${x(55)} 23z`), fill: '#f3a9b8', line: false },
      { d: oval(60, 66, 7.5, 11), fill: '#8d74bd', line: false },
      { d: flip((x) => tips.slice(1).map((tip) => stroke(tip.map((dot) => put(x, dot)), 0.5, 0.3)).join('')), fill: '#5b4688', line: false }, // prettier-ignore
      ...eye(54, 33, 2.6),
      ...eye(66, 33, 2.6),
      { d: oval(60, 38, 1.8, 1.3), fill: INK, line: false },
      { d: 'M56.500 43L57.800 46.200L59 43z M61 43L62.200 46.200L63.500 43z', fill: '#fff', line: false }, // prettier-ignore
      cheek(50.5, 39.5),
      cheek(69.5, 39.5),
      smile([[54.5, 42], [60, 43.6], [65.5, 42]]), // prettier-ignore
    ],
    bones: [
      part('hand', flip((x) => tips.map((tip) => stroke(tip.map((dot) => put(x, dot)), 0.95, 0.5)).join('') + stroke([[x(27), 41], [x(29), 34]], 0.9, 0.5)), twice(tips.flatMap((tip) => spots(rounded(tip, 4), 3.6, 5).slice(1)))), // prettier-ignore
      part('foreArm', flip((x) => bone(put(x, elbow), put(x, wrist), 1.7)), twice(spots([elbow, wrist], 3.4, 5))), // prettier-ignore
      part('upperArm', flip((x) => bone(put(x, shoulder), put(x, elbow), 2.2)), twice(spots([shoulder, elbow], 3.8, 4))), // prettier-ignore
      part(
        'ribs',
        [0, 1, 2, 3, 4]
          .map((i) => {
            const y = 52 + i * 4;
            const wide = [6.5, 8, 8.4, 7.8, 6.4][i]!;
            return flip((x) => stroke([[x(59), y], [x(60 - wide), y + 2.4], [x(60 - wide * 0.7), y + 5]], 0.75, 0.6)); // prettier-ignore
          })
          .join(''),
        [[54, 59, 4.6], [66, 59, 4.6], [54, 67, 4], [66, 67, 4]], // prettier-ignore
      ),
      part('spine', backbone(spine, 11, 1.4, 1.4, 0), spots(spine, 2.4, 8)),
      part('hindLeg', flip((x) => bone([x(57), 82], [x(53.5), 89], 1.4) + bone([x(53.5), 89], [x(53), 97], 1.1)), twice(spots([[57, 82], [53, 97]], 3, 4))), // prettier-ignore
      part(
        'skull',
        oval(60, 32.5, 10.5, 9.8) + limb([55, 40, 2.8], [65, 40, 2.8]),
        [[60, 34, 10.5]],
        oval(55.6, 33, 2.7) + oval(64.4, 33, 2.7) + 'M60 36.500L61.500 39H58.500z' + 'M55 40.800H65V41.400H55z', // prettier-ignore
      ),
    ],
    organs: [],
    belly: [[60, 73]], // prettier-ignore
    cracks: [{ part: 'foreArm', at: middle(elbow, wrist), turn: degrees(elbow, wrist), wide: 2.6 }],
  };
}

export function turtle(): Body {
  const dome: readonly Dot[] = [[22, 82], [28, 62], [44, 47], [62, 44], [80, 52], [90, 68], [92, 82]]; // prettier-ignore
  const back: readonly Dot[] = [
    [26, 74],
    [33, 60],
    [46, 51.5],
    [62, 49],
    [77, 56],
    [86, 70],
  ];
  const neck: readonly Dot[] = [[85, 71], [93, 75], [98, 66]]; // prettier-ignore
  const skull = sideSkull([100, 58, 6.6], [109, 61.5, 3.6], 0.8);
  const front: Leg = [[80, 82], [84, 91], [79, 100], [84, 107]]; // prettier-ignore
  const hind: Leg = [[36, 82], [41, 92], [34, 100], [39, 107]]; // prettier-ignore
  const line = rounded(back);
  const ribs = Array.from({ length: 8 }, (_, i) => {
    const { at: [x, y] } = along(line, 0.12 + i * 0.11); // prettier-ignore
    const foot = 28 + i * 8.4;
    return stroke(
      [
        [x, y],
        [(x * 1.2 + foot) / 2.2, (y + 82) / 2],
        [foot, 82],
      ],
      2.2,
      2,
    );
  });
  return {
    outside: [
      { d: limb([24, 86, 3.4], [15, 91, 1.4]), fill: '#8cc56b' },
      { d: legShape(front.map(([x, y]) => [x - 10, y - 1] as const) as never, 4.4) + legShape(hind.map(([x, y]) => [x + 10, y - 1] as const) as never, 4.4), fill: '#69a34c' }, // prettier-ignore
      { d: limb([84, 78, 8], [95, 74, 7], [99, 62, 7]), fill: '#8cc56b' },
      { d: limb([100, 57, 9.5], [109, 61, 6.4]), fill: '#8cc56b' },
      { d: legShape(front, 4.7) + legShape(hind, 4.7), fill: '#8cc56b' },
      { d: `${smooth(dome)}Q58 92 22 82z`, fill: '#a8703c', line: 'own' },
      { d: [[41, 63, 7], [57, 57, 7.6], [73, 62, 7], [34, 76, 5], [50, 75, 7], [66, 75, 7], [81, 76, 5]].map(([x, y, r]) => oval(x!, y!, r!, r! * 0.86)).join(''), fill: '#d19a55', line: false }, // prettier-ignore
      { d: limb([24, 84, 3], [57, 87.5, 3], [90, 84, 3]), fill: '#f0d08a', line: 'own' },
      ...eye(104, 55.5, 2.2),
      cheek(102.5, 62.5),
      smile([[112, 63], [108, 65.5], [104, 64.5]]), // prettier-ignore
    ],
    bones: [
      part('hindLeg', legBones(hind, 4.6), legHits(hind, 4)),
      part('frontLeg', legBones(front, 4.6), legHits(front, 4)),
      part('tail', backbone([[25, 83], [20, 87], [14, 91]], 6, 1.2, 0.5, 0), spots([[23, 85], [14, 91]], 3, 4)), // prettier-ignore
      part('ribs', ribs.join('') + limb([28, 82.500, 1.700], [58, 85, 1.700], [87, 82.500, 1.700]), [[34, 74, 6], [45, 70, 7], [58, 68, 8], [70, 70, 7], [80, 75, 6]]), // prettier-ignore
      part('spine', backbone(back, 11, 2.1, 2.1, 0), spots(back, 3.4, 9)),
      part('neck', backbone(neck, 6, 1.5, 1.4, 0), spots(neck, 3.4, 4)),
      part('skull', skull.bone, [[100, 58, 7], [108, 61, 5]], skull.holes), // prettier-ignore
    ],
    organs: [],
    belly: [[56, 76], [66, 75], [47, 76]], // prettier-ignore
    cracks: [
      { part: 'frontLeg', at: middle(front[1], front[2]), turn: degrees(front[1], front[2]), wide: 4.4 }, // prettier-ignore
      { part: 'hindLeg', at: middle(hind[1], hind[2]), turn: degrees(hind[1], hind[2]), wide: 4.4 },
    ],
  };
}

export function parrot(): Body {
  const back: readonly Dot[] = [[46, 81], [49, 68], [55, 55]]; // prettier-ignore
  const neck: readonly Dot[] = [[55, 55], [62, 48], [66, 41], [70, 35]]; // prettier-ignore
  const wing: readonly Dot[] = [[59, 57], [47, 66], [55, 78], [42, 92]]; // prettier-ignore
  const beak = 'M83 21C93 21 97 30 92 40C90 34 87 33 82 33z';
  const leg: readonly Dot[] = [[54, 82], [62, 88], [58, 96]]; // prettier-ignore
  return {
    outside: [
      { d: 'M8 98H112V104H8z', fill: '#8a5a34' },
      { d: limb([46, 84, 7], [34, 101, 5], [27, 115, 2.6]) + limb([48, 86, 6], [40, 104, 4], [36, 116, 2]), fill: '#2f7fd6' }, // prettier-ignore
      { d: limb([60, 88, 3], [61, 97, 2.6]) + limb([58, 98, 2.4], [67, 98, 2.4]), fill: '#8892a5' },
      { d: beak, fill: '#3b3558' },
      { d: limb([73, 28, 14], [63, 53, 15.5], [52, 77, 11.5]), fill: '#e8423f' },
      { d: oval(80, 28, 7.6, 8.6), fill: '#fff4e4', line: false },
      { d: smooth([[59, 47], [47, 54], [40, 72], [36, 96], [48, 88], [60, 74], [66, 58]], true), fill: '#ffc928', line: 'own' }, // prettier-ignore
      { d: smooth([[50, 66], [42, 76], [36, 96], [48, 88], [59, 75], [57, 69]], true), fill: '#2f7fd6', line: false }, // prettier-ignore
      ...eye(79, 25.5, 2.6),
      cheek(77, 35),
    ],
    bones: [
      part('tail', backbone([[46, 82], [43, 87], [40, 92]], 5, 1.6, 1, 0), spots([[45, 85], [39, 94]], 4, 3)), // prettier-ignore
      part('hindLeg', bone(leg[0]!, leg[1]!, 2) + bone(leg[1]!, leg[2]!, 1.6) + stroke([[58, 97], [67, 98]], 0.9) + stroke([[58, 97], [52, 98]], 0.9), spots(leg, 4, 5)), // prettier-ignore
      part(
        'ribs',
        sideRibs(back, 6, 17) + // prettier-ignore
          smooth(
            [
              [73, 54],
              [76, 64],
              [68, 80],
              [60, 84],
              [66, 72],
            ],
            true,
          ),
        [[60, 68, 6], [66, 62, 6], [58, 77, 5], [71, 68, 5]], // prettier-ignore
      ),
      part('spine', backbone(back, 8, 1.8, 1.7), spots(back, 3.4, 5)),
      part('neck', backbone(neck, 9, 1.5, 1.4, 0), spots(neck, 3.4, 5).slice(1)),
      part('wing', bone(wing[0]!, wing[1]!, 2.2) + bone(wing[1]!, wing[2]!, 1.9) + bone(wing[2]!, wing[3]!, 1.4), spots(wing, 3.6, 9)), // prettier-ignore
      part(
        'skull',
        oval(74, 27, 9.5) +
          beak +
          stroke(
            [
              [76, 36],
              [83, 38],
              [88, 36],
            ],
            1.4,
          ),
        [[75, 28, 10], [88, 28, 6]], // prettier-ignore
        oval(77.5, 26, 3.4) + oval(86.5, 25.5, 1),
      ),
    ],
    organs: [],
    belly: [[60, 78], [64, 69]], // prettier-ignore
    cracks: [{ part: 'wing', at: middle(wing[1]!, wing[2]!), turn: degrees(wing[1]!, wing[2]!), wide: 3.4 }], // prettier-ignore
  };
}

export function penguin(): Body {
  const back: readonly Dot[] = [[46, 91], [45, 74], [51, 56]]; // prettier-ignore
  const neck: readonly Dot[] = [[51, 56], [59, 50], [57, 41], [62, 33]]; // prettier-ignore
  const wing: readonly Dot[] = [[57, 57], [55, 69], [53, 80], [49, 91]]; // prettier-ignore
  const [hip, knee, ankle, toe] = [[52, 89], [67, 93], [56, 104], [71, 110]] as const satisfies readonly Dot[]; // prettier-ignore
  const beak = 'M79 21L95 26.500L79 31z';
  return {
    outside: [
      { d: limb([42, 98, 5], [33, 107, 2]), fill: '#2c3a5c' },
      { d: limb([58, 109, 3.6], [75, 110.500, 3.2]) + limb([50, 108, 3.4], [66, 108, 3]), fill: '#f79a2e' }, // prettier-ignore
      { d: beak, fill: '#f79a2e' },
      { d: limb([57, 86, 21], [59, 62, 17.5], [65, 28, 15.5]), fill: '#2c3a5c' },
      { d: smooth([[72, 40], [66, 50], [62, 68], [62, 90], [66, 103], [76, 92], [78, 74], [76, 56]], true), fill: '#fff', line: false }, // prettier-ignore
      { d: smooth([[72, 18], [66, 26], [69, 37], [77, 38], [80, 28], [78, 20]], true), fill: '#fff', line: false }, // prettier-ignore
      { d: limb([56, 56, 5.5], [52, 74, 6], [46, 90, 2.8]), fill: '#3f5180', line: 'own' },
      ...eye(75, 25, 2.5),
      cheek(74, 33),
      { d: oval(70, 44, 3.4, 2.4, 30), fill: '#ffd257', line: false },
    ],
    bones: [
      part('tail', backbone([[45, 93], [40, 99], [34, 106]], 6, 1.5, 0.6, 0), spots([[43, 95], [34, 106]], 3.4, 4)), // prettier-ignore
      part(
        'ribs',
        sideRibs(back, 7, 21) + // prettier-ignore
          smooth(
            [
              [74, 58],
              [77, 72],
              [72, 86],
              [65, 88],
              [69, 74],
            ],
            true,
          ),
        [[62, 66, 6], [61, 75, 6], [59, 83, 5], [72, 72, 5]], // prettier-ignore
      ),
      part('spine', backbone(back, 9, 1.9), spots(back, 3.4, 6)),
      part('neck', backbone(neck, 9, 1.7, 1.5, 0), spots(neck, 3.4, 5).slice(1)),
      part('thigh', bone(hip, knee, 2.6), spots([hip, knee], 3.6, 5).slice(0, 4)),
      part('shin', bone([knee[0] - 1, knee[1] + 2], ankle, 2.2), spots([knee, ankle], 3.6, 5).slice(2)), // prettier-ignore
      part('foot', bone(ankle, [61, 108], 1.7) + [-1.500, 0.4, 2].map((by) => stroke([[61, 108], [toe[0] + 3, toe[1] + by]], 0.8, 0.6)).join(''), spots([[58, 106], toe], 3.6, 4)), // prettier-ignore
      part('knee', oval(knee[0] + 1, knee[1] + 0.4, 2.2), [[knee[0] + 1, knee[1] + 0.4, 3.6]]),
      part('wing', bone(wing[0]!, wing[1]!, 2.6) + bone(wing[1]!, wing[2]!, 2.4) + bone(wing[2]!, wing[3]!, 1.8), spots(wing, 4, 8)), // prettier-ignore
      part(
        'skull',
        oval(67, 27, 10) + limb([72, 27, 4.6], [90, 26.8, 1]) + stroke([[69, 36], [76, 33.500], [88, 29.500]], 1.1, 0.6), // prettier-ignore
        [[67, 27, 10], [83, 27, 5]], // prettier-ignore
        oval(71, 25.5, 3) + oval(82, 25.8, 1.2, 0.7),
      ),
    ],
    organs: [],
    belly: [[67, 78], [62, 87], [72, 69]], // prettier-ignore
    cracks: [{ part: 'wing', at: middle(wing[1]!, wing[2]!), turn: degrees(wing[1]!, wing[2]!), wide: 4.4 }], // prettier-ignore
  };
}
