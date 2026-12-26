import { backbone, bone, type Dot, type Joint, limb, oval, smooth, stroke } from './xray-draw';
import { type Body, cheek, degrees, eye, middle, part, smile, spots } from './xray-parts';

// ---- The child -----------------------------------------------------------------------------------

/** The child stands in front of us, so its left side is on our right. */
export function child(): Body {
  const skin = '#e8b088';
  const hair = '#6b3f24';
  const mirror = (dots: readonly Dot[]): readonly Dot[] => dots.map(([x, y]) => [120 - x, y]);
  const both = (draw: (m: (d: Dot) => Dot) => string) => draw((d) => d) + draw(([x, y]) => [120 - x, y]); // prettier-ignore
  const twice = (hits: readonly Joint[]): readonly Joint[] => [
    ...hits,
    ...hits.map(([x, y, r]): Joint => [120 - x, y, r]),
  ];
  const [shoulder, elbow, wrist, hand] = [[45, 48], [35.5, 61.5], [27.5, 73], [24, 78.5]] as const satisfies readonly Dot[]; // prettier-ignore
  const [hip, knee, ankle] = [[53, 81], [51.5, 95], [50.5, 108.5]] as const satisfies readonly Dot[]; // prettier-ignore
  const flip = (d: (x: (x: number) => number) => string) => d((x) => x) + d((x) => 120 - x);
  const spine: readonly Dot[] = [
    [60, 38],
    [60, 60],
    [60, 78],
  ];
  const ribs = [0, 1, 2, 3, 4, 5].map((i) => {
    const y = 46.5 + i * 3.7;
    const wide = [9.5, 12, 13.4, 13.8, 13.2, 11][i]!;
    return both((m) =>
      stroke(
        [m([60.8, y]), m([60 - wide * 0.8, y + 0.4]), m([60 - wide, y + 3.6]), m([60 - wide * 0.55, y + 5.6]), m([60 - 2, y + (i < 4 ? 4.4 : 6.2)])], // prettier-ignore
        0.85,
        0.7,
      ),
    );
  });
  const fingers = both((m) =>
    [-2.4, -0.9, 0.7, 2.2]
      .map((by) =>
        stroke(
          [
            m([wrist[0] - 0.4, wrist[1] + 1.8]),
            m([hand[0] + by * 0.8, hand[1] + 1.4 - Math.abs(by) * 0.35]),
          ],
          0.6,
          0.5,
        ),
      ) // prettier-ignore
      .join(''),
  );
  return {
    outside: [
      // Arms and legs, a T-shirt, shorts and shoes.
      { d: flip((x) => limb([x(wrist[0]), wrist[1], 3.3], [x(hand[0]), hand[1], 4])), fill: skin },
      { d: flip((x) => limb([x(shoulder[0]), shoulder[1], 4.6], [x(elbow[0]), elbow[1], 4], [x(wrist[0]), wrist[1], 3.3])), fill: skin }, // prettier-ignore
      { d: flip((x) => limb([x(hip[0]), hip[1], 6.4], [x(knee[0]), knee[1], 5.2], [x(ankle[0]), ankle[1], 4])), fill: skin }, // prettier-ignore
      { d: flip((x) => limb([x(50.6), 111, 3.6], [x(46), 112, 3.2])), fill: '#ffffff' },
      { d: limb([60, 36, 5], [60, 43, 5.6]), fill: skin },
      { d: flip((x) => limb([x(shoulder[0]), shoulder[1], 6], [x(39.5), 55.8, 5.6])), fill: '#2fa8a0' }, // prettier-ignore
      { d: 'M43 43Q60 40 77 43Q79 60 77 79H43Q41 60 43 43z', fill: '#2fa8a0' },
      { d: 'M43 74H77L78 90Q70 92 62 90L60 84L58 90Q50 92 42 90z', fill: '#4a5fc4' },
      { d: smooth([[60, 53], [62, 57.5], [67, 58], [63.4, 61], [64.6, 66], [60, 63.4], [55.4, 66], [56.6, 61], [53, 58], [58, 57.5]], true), fill: '#ffd84a', line: false }, // prettier-ignore
      // The head.
      { d: oval(43.6, 25, 3, 3.8) + oval(76.4, 25, 3, 3.8), fill: skin },
      { d: oval(60, 23.5, 16, 15.5), fill: skin },
      { d: 'M43.500 24Q41 6 60 5.500Q79 6 76.500 24Q74 15 66 14Q55 17 47 15Q44 18 43.500 24z', fill: hair }, // prettier-ignore
      ...eye(53.5, 25.5, 2.1),
      ...eye(66.5, 25.5, 2.1),
      cheek(49.5, 30.5),
      cheek(70.5, 30.5),
      smile([[55.5, 31], [60, 33.4], [64.5, 31]]), // prettier-ignore
    ],
    // The same child turned round: hair instead of a face, and a rucksack.
    back: [
      { d: flip((x) => limb([x(wrist[0]), wrist[1], 3.3], [x(hand[0]), hand[1], 4])), fill: skin },
      { d: flip((x) => limb([x(shoulder[0]), shoulder[1], 4.6], [x(elbow[0]), elbow[1], 4], [x(wrist[0]), wrist[1], 3.3])), fill: skin }, // prettier-ignore
      { d: flip((x) => limb([x(hip[0]), hip[1], 6.4], [x(knee[0]), knee[1], 5.2], [x(ankle[0]), ankle[1], 4])), fill: skin }, // prettier-ignore
      { d: flip((x) => limb([x(50.6), 110.6, 3.7], [x(50), 112, 3.2])), fill: '#ffffff' },
      { d: limb([60, 36, 5], [60, 43, 5.6]), fill: skin },
      { d: flip((x) => limb([x(shoulder[0]), shoulder[1], 6], [x(39.5), 55.8, 5.6])), fill: '#2fa8a0' }, // prettier-ignore
      { d: 'M43 43Q60 40 77 43Q79 60 77 79H43Q41 60 43 43z', fill: '#2fa8a0' },
      { d: 'M43 74H77L78 90Q70 92 62 90L60 84L58 90Q50 92 42 90z', fill: '#4a5fc4' },
      { d: oval(43.6, 25, 3, 3.8) + oval(76.4, 25, 3, 3.8), fill: skin },
      { d: oval(60, 23.5, 16, 15.5) + 'M46 30Q48 39 60 40Q72 39 74 30z', fill: hair }, // prettier-ignore
      { d: stroke([[60, 9], [57.5, 14], [59, 19]], 0.6), fill: '#8a5636', line: false }, // prettier-ignore
      { d: 'M49 47Q60 42.500 71 47L72.500 70Q60 73.500 47.500 70z', fill: '#f0762e', line: 'own' },
      { d: 'M52 58H68V67H52z', fill: '#ffc928', line: 'own' },
    ],
    bones: [
      part('ribs', ribs.join('') + limb([60, 46, 1.3], [60, 62, 1]), [
        [52, 52, 5],
        [68, 52, 5],
        [51, 60, 5],
        [69, 60, 5],
        [60, 53, 3],
      ]),
      part('spine', backbone(spine, 12, 1.7, 2.2, 0), spots([[60, 40], [60, 79]], 2.6, 9)), // prettier-ignore
      part(
        'pelvis',
        smooth([[49, 75], [54, 74.5], [60, 78.5], [66, 74.5], [71, 75], [69, 82], [64, 85.5], [60, 84], [56, 85.5], [51, 82]], true), // prettier-ignore
        [
          [54, 79, 5],
          [66, 79, 5],
        ],
        oval(55.4, 82, 1.5, 1.2) + oval(64.6, 82, 1.5, 1.2),
      ),
      part('upperArm', both((m) => bone(m(shoulder), m(elbow), 2.6)) + flip((x) => stroke([[x(57.5), 45.4], [x(51), 43.6], [x(45), 45.6]], 0.9)), twice(spots([shoulder, elbow], 3.8, 4))), // prettier-ignore
      part('foreArm', both((m) => bone(m([elbow[0] - 1, elbow[1] + 1.6]), m(wrist), 1.5) + bone(m([elbow[0] + 0.9, elbow[1] + 2.6]), m([wrist[0] + 1.6, wrist[1] + 0.8]), 1.1)), twice(spots([elbow, wrist], 3.8, 4).slice(1))), // prettier-ignore
      part('hand', fingers, twice([[hand[0], hand[1] - 1, 4.6]])),
      part('thigh', both((m) => bone(m([hip[0] - 1.5, hip[1] + 1.5]), m([knee[0], knee[1] - 2.4]), 2.9)), twice(spots([hip, knee], 4.2, 4).slice(0, 3))), // prettier-ignore
      part('knee', flip((x) => oval(x(knee[0]), knee[1] - 0.3, 2, 1.9)), twice([[knee[0], knee[1], 3]])), // prettier-ignore
      part('shin', both((m) => bone(m([knee[0], knee[1] + 2.6]), m(ankle), 2) + bone(m([knee[0] - 2.4, knee[1] + 3.6]), m([ankle[0] - 2, ankle[1] - 0.4]), 0.9)), twice(spots([knee, ankle], 3.8, 4).slice(1))), // prettier-ignore
      part('foot', flip((x) => limb([x(51.5), 111, 1.7], [x(48), 112.2, 1.2]) + [0, 1, 2].map((i) => limb([x(48 - i * 0.2), 111 + i * 0.7, 0.6], [x(44.6), 111.200 + i * 1, 0.55])).join('')), twice([[48.5, 111.8, 4]])), // prettier-ignore
      part(
        'skull',
        oval(60, 21.5, 13.4, 12.8) + limb([54, 32, 3.6], [66, 32, 3.6]) + limb([55, 35.4, 2], [65, 35.4, 2]), // prettier-ignore
        [
          [60, 20, 12],
          [60, 33, 6],
        ],
        oval(54.6, 24.5, 3.5, 3.9) +
          oval(65.4, 24.5, 3.5, 3.9) +
          'M60 27.500L62 31H58z' +
          'M54 33.200H66V33.800H54zM56.500 32V35.400H57V32zM59.700 32V35.400H60.200V32zM63 32V35.400H63.500V32z', // prettier-ignore
      ),
    ],
    organs: [
      part('nose', smooth([[60, 24.6], [62.4, 28.4], [60, 29.6], [57.6, 28.4]], true), [[60, 27.4, 3]]), // prettier-ignore
      part('mouth', smooth([[53.6, 32], [60, 31.2], [66.4, 32], [60, 35.6]], true), [[57, 33, 2.4], [60, 33.2, 2.6], [63, 33, 2.4]], limb([56.2, 32.7, 0.7], [63.8, 32.7, 0.7])), // prettier-ignore
      part('brain', smooth([[47.5, 20], [50, 13.5], [56, 10.4], [60, 11.4], [64, 10.4], [70, 13.5], [72.5, 20], [69, 24.5], [62, 25.4], [60, 24.400], [58, 25.4], [51, 24.5]], true), [[53, 18, 6], [67, 18, 6], [60, 18, 6]]), // prettier-ignore
      part('windpipe', limb([61.4, 36, 1.7], [61.4, 48, 1.7]) + stroke([[61.4, 48], [57, 51]], 1.2) + stroke([[61.4, 48], [65.6, 51]], 1.2), spots([[61.4, 37], [61.4, 48]], 2.4)), // prettier-ignore
      part('gullet', stroke([[58, 34], [58, 48], [59.4, 58], [63.5, 64]], 1.35), spots([[58, 36], [58, 48], [59.4, 58], [62.5, 63]], 2.2, 7)), // prettier-ignore
      part(
        'lungs',
        smooth([[56, 47.5], [51.5, 46.4], [47, 52], [45.4, 62], [48, 65], [54, 62.5], [56.6, 58]], true) + // prettier-ignore
          smooth([[65.500, 47.5], [69, 46.4], [73, 52], [74.6, 62], [72, 65], [68.5, 62.5], [67.8, 57], [65.4, 53]], true), // prettier-ignore
        [
          [51, 52, 4.4],
          [50, 60, 4.6],
          [70, 52, 4],
          [71.4, 60, 4],
        ],
      ),
      part('liver', smooth([[46, 67.5], [51, 64.8], [59, 65], [64, 66.4], [59, 69.8], [54, 73.4], [48, 73.5], [45.8, 71]], true), [[50, 69, 4], [56, 67.6, 3]]), // prettier-ignore
      part('heart', smooth([[62, 52.6], [65, 53.6], [68, 53.4], [69, 57], [66.5, 61], [64.6, 62.8], [61.4, 60], [59.6, 56]], true), [[64.4, 57.6, 4.6]]), // prettier-ignore
      part('stomach', smooth([[63.5, 63.4], [68, 65], [72.8, 65], [74, 69.5], [70.6, 73.6], [65, 74], [61.4, 72.4], [62.8, 70.2], [66, 69]], true), [[69.5, 69.5, 4.4], [65, 72, 2.6]]), // prettier-ignore
      part('smallGut', stroke([[62, 73.600], [55, 75.4], [54.5, 77.600], [65, 77.2], [65.5, 79.6], [54.5, 80], [55, 82.4], [64, 82.2]], 1.35), [[60, 77.5, 4.2], [60, 81, 3.6]]), // prettier-ignore
      part('largeGut', stroke([[51, 84.5], [49.4, 80], [49.6, 74.8], [60, 74.4], [70.4, 74.8], [70.6, 80], [68, 84.6], [61, 86.4]], 1.9), [...spots([[50, 84], [49.5, 75.5]], 2.4, 4), ...spots([[70.5, 76], [70, 84], [62, 86.2]], 2.4, 5)]), // prettier-ignore
    ],
    belly: [
      [69, 69.5],
      [60, 78],
      [50.5, 78],
    ],
    cracks: [
      { part: 'foreArm', at: middle(elbow, wrist, 0.5), turn: degrees(elbow, wrist), wide: 4 },
      { part: 'upperArm', at: mirror([middle(shoulder, elbow)])[0]!, turn: -degrees(shoulder, elbow) + 180, wide: 4 }, // prettier-ignore
      { part: 'shin', at: middle(knee, ankle, 0.55), turn: degrees(knee, ankle), wide: 4 },
      { part: 'thigh', at: mirror([middle(hip, knee)])[0]!, turn: 180 - degrees(hip, knee), wide: 4.4 }, // prettier-ignore
    ],
  };
}
