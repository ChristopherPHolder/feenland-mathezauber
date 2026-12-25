import {
  along,
  backbone,
  bone,
  type Dot,
  type Joint,
  limb,
  oval,
  sideSkull,
  smooth,
  stroke,
} from './xray-draw';
import {
  type Body,
  type BoneId,
  cheek,
  degrees,
  eye,
  INK,
  middle,
  type Paint,
  part,
  ribCage,
  smile,
  spots,
} from './xray-parts';

// ---- Four legs ---------------------------------------------------------------------------------

export type Leg = readonly [top: Dot, middle: Dot, low: Dot, toe: Dot];
interface Four {
  readonly colour: string;
  readonly shade: string;
  /** From the hips to the shoulders, with the thickness of the body. */
  readonly trunk: readonly Joint[];
  readonly neck: readonly Joint[];
  readonly head: Joint;
  readonly snout: Joint;
  readonly front: Leg;
  readonly hind: Leg;
  readonly leg: number;
  readonly tail: readonly Joint[];
  /** The back, the neck and the tail as lines of little bones. */
  readonly back: readonly Dot[];
  readonly neckBones?: number;
  /** How thick the little bones of the neck and the back are. */
  readonly thick?: number;
  readonly tailBones?: number;
  readonly jaw?: number;
  /** How far down the ribs reach. */
  readonly deep: number;
  readonly before?: readonly Paint[];
  readonly after: readonly Paint[];
}

const shift = (leg: Leg, dx: number): Leg => leg.map(([x, y]) => [x + dx, y] as const) as never;
export const legShape = ([a, b, c, d]: Leg, r: number) =>
  limb([a[0], a[1], r * 1.5], [b[0], b[1], r * 1.08], [c[0], c[1], r * 0.86]) +
  limb([c[0], c[1], r * 0.9], [d[0], d[1], r * 0.86]);
export const legBones = ([a, b, c, d]: Leg, r: number) =>
  bone(a, b, r * 0.72) + bone(b, c, r * 0.6) + bone(c, d, r * 0.48);
export const legHits = ([a, b, c, d]: Leg, r: number) => spots([a, b, c, d], r * 1.25, 8);

function four(body: Four): Body {
  const {
    colour,
    shade,
    trunk,
    neck,
    head,
    snout,
    front,
    hind,
    leg,
    tail,
    back,
    deep,
    thick = 1,
  } = body;
  const far = leg * 1.5;
  const [hx, hy, hr] = head;
  const neckLine: readonly Dot[] = [back.at(-1)!, ...neck.slice(1).map(([x, y]): Dot => [x, y])];
  const tailLine = tail.map(([x, y]): Dot => [x, y]);
  const skull = sideSkull([hx, hy, hr * 0.74], [snout[0], snout[1], snout[2] * 0.62], body.jaw);
  const [bx, by] = along(back, 0.35).at;
  const cracked = (id: BoneId, a: Dot, b: Dot, wide: number, share = 0.5) => ({
    part: id,
    at: middle(a, b, share),
    turn: degrees(a, b),
    wide,
  });
  return {
    outside: [
      { d: legShape(shift(hind, far), leg * 0.94), fill: shade },
      { d: legShape(shift(front, far), leg * 0.94), fill: shade },
      { d: limb(...tail), fill: colour },
      ...(body.before ?? []),
      { d: limb(...trunk), fill: colour },
      { d: limb(...neck), fill: colour },
      { d: legShape(hind, leg), fill: colour },
      { d: legShape(front, leg), fill: colour },
      { d: limb(head, snout), fill: colour },
      ...body.after,
    ],
    bones: [
      part('hindLeg', legBones(shift(hind, far), leg * 0.9) + legBones(hind, leg), [
        ...legHits(hind, leg),
        ...legHits(shift(hind, far), leg),
      ]),
      part('frontLeg', legBones(shift(front, far), leg * 0.9) + legBones(front, leg), [
        ...legHits(front, leg),
        ...legHits(shift(front, far), leg),
      ]),
      part(
        'tail',
        backbone(tailLine, body.tailBones ?? 7, 1.15 * thick, 0.55 * thick, 0),
        spots(tailLine, 3),
      ),
      part(
        'ribs',
        ribCage(back, 0.5, 0.97, 8, deep, 0.95 * thick),
        spots(back, deep * 0.32, 6)
          .slice(3)
          .map(([x, y, r]) => [x, y + deep * 0.62, r] as const),
      ),
      part('spine', backbone(back, 11, 1.5 * thick), spots(back, 3, 7)),
      part(
        'pelvis',
        limb([hind[0][0] - leg * 0.5, hind[0][1] - leg * 2.4, leg * 0.5], [hind[0][0] + leg * 0.4, hind[0][1] - 1, leg * 0.72]), // prettier-ignore
        [
          [hind[0][0] - leg * 0.35, hind[0][1] - leg * 1.7, leg * 0.8],
          [hind[0][0], hind[0][1] - leg * 0.7, leg * 0.7],
        ],
      ),
      part(
        'neck',
        backbone(neckLine, body.neckBones ?? 5, 1.6 * thick, 1.4 * thick),
        spots(neckLine, 3, 4).slice(1),
      ),
      part(
        'skull',
        skull.bone,
        [
          [hx, hy, hr * 0.85],
          [(hx + snout[0]) / 2, (hy + snout[1]) / 2, snout[2] * 1.1],
          [snout[0], snout[1], snout[2]],
        ],
        skull.holes,
      ),
    ],
    organs: [],
    belly: [
      [bx + 4, by + deep * 0.92],
      [bx + 13, by + deep * 0.7],
      [bx - 6, by + deep * 0.66],
    ],
    cracks: [
      cracked('frontLeg', front[1], front[2], leg),
      cracked('hindLeg', hind[1], hind[2], leg),
      cracked('hindLeg', hind[0], hind[1], leg),
      cracked('tail', tailLine[1]!, tailLine[2]!, 3, 0.2),
    ],
  };
}

export const dog = (): Body =>
  four({
    colour: '#c98a4b',
    shade: '#a56c35',
    trunk: [
      [34, 66, 13],
      [56, 68, 12.5],
      [76, 64, 14],
    ],
    neck: [
      [78, 60, 10],
      [84, 50, 8.5],
      [89, 42, 8],
    ],
    head: [90, 37, 12],
    snout: [106, 42, 6],
    front: [
      [77, 72],
      [79, 87],
      [77, 101],
      [79, 109],
    ],
    hind: [
      [34, 70],
      [38, 86],
      [30, 98],
      [33, 109],
    ],
    leg: 4.6,
    tail: [
      [23, 60, 4],
      [13, 50, 3.2],
      [11, 38, 2.6],
    ],
    back: [
      [25, 58.5],
      [40, 58],
      [58, 59.5],
      [78, 54],
    ],
    deep: 17,
    after: [
      { d: limb([96, 27, 4.5], [84, 32, 5.5], [80, 44, 5]), fill: '#8a5427' },
      { d: oval(110, 38.5, 3, 2.4), fill: INK, line: false },
      ...eye(98, 34.5, 2.1),
      cheek(99, 42),
      smile([[108, 45.500], [104, 47.500], [99.500, 46]]), // prettier-ignore
      { d: limb([79, 54, 2.6], [90, 53, 2.6]), fill: '#e2574c' },
      { d: oval(88, 58, 2.8), fill: '#ffd23e' },
    ],
  });

export const cat = (): Body =>
  four({
    colour: '#f0a04b',
    shade: '#cf7f30',
    trunk: [[36, 72, 11.5], [56, 73, 10.5], [74, 69, 12]], // prettier-ignore
    neck: [[76, 64, 8.5], [84, 54, 7.5]], // prettier-ignore
    head: [89, 44, 13],
    snout: [98, 49, 6.5],
    front: [[75, 75], [77, 89], [75, 101], [78, 109.5]], // prettier-ignore
    hind: [[36, 75], [41, 89], [33, 100], [37, 109.5]], // prettier-ignore
    leg: 3.9,
    tail: [[27, 66, 3.4], [15, 60, 3.2], [11, 44, 3], [18, 30, 2.8]], // prettier-ignore
    back: [[28, 65], [42, 63.5], [58, 64.5], [76, 60]], // prettier-ignore
    deep: 15,
    before: [
      { d: 'M78 40L77 21L90 31z', fill: '#cf7f30' },
      { d: 'M88 32L98 19L101 37z', fill: '#f0a04b' },
    ],
    after: [
      {
        d: 'M80.500 36L80 26L87 31.500z M92 31L97 24L98.500 33.500z',
        fill: '#ffc9c0',
        line: false,
      },
      { d: stroke([[44, 62.5], [46, 69]], 1.3, 0.6) + stroke([[53, 63.5], [55, 71]], 1.3, 0.6) + stroke([[62, 63], [64, 70]], 1.3, 0.6) + stroke([[86, 32], [87, 37]], 1.1, 0.5) + stroke([[90.5, 31.5], [91, 36]], 1.1, 0.5), fill: '#cf7f30', line: false }, // prettier-ignore
      { d: oval(103, 47, 1.9, 1.5), fill: '#d9606b', line: false },
      ...eye(94, 42.5, 2.3),
      cheek(94, 49.5),
      smile([[102, 50.5], [99, 52.6], [96, 51.6]]), // prettier-ignore
      smile([[92, 48], [84, 46]]), // prettier-ignore
      smile([[92, 50.5], [84.5, 51]]), // prettier-ignore
    ],
  });

export const rabbit = (): Body =>
  four({
    colour: '#b9a7a0',
    shade: '#968179',
    trunk: [[38, 84, 19], [56, 83, 16], [72, 80, 12.5]], // prettier-ignore
    neck: [[75, 72, 9], [81, 62, 8]], // prettier-ignore
    head: [86, 53, 12.5],
    snout: [97, 57.5, 6.8],
    front: [[73, 86], [77, 95], [74, 104], [81, 109]], // prettier-ignore
    hind: [[37, 88], [55, 92], [37, 105], [55, 109]], // prettier-ignore
    leg: 4,
    tail: [[23, 88, 4], [17, 86, 6], [13, 83, 5.5]], // prettier-ignore
    tailBones: 5,
    back: [[24, 78], [36, 69], [54, 70], [74, 69]], // prettier-ignore
    deep: 17,
    before: [{ d: limb([88, 44, 4], [92, 26, 5], [94, 13, 3.6]), fill: '#968179' }],
    after: [
      { d: limb([81, 44, 4.4], [77, 26, 5.4], [75, 11, 3.8]), fill: '#b9a7a0' },
      { d: limb([80, 40, 1.6], [77, 26, 2.6], [75.6, 15, 1.7]), fill: '#f3bfc0', line: false },
      { d: oval(102.5, 55, 1.9, 1.5), fill: '#d9606b', line: false },
      { d: 'M97.5 63.4H101.3V67.4Q99.4 68.6 97.5 67.4z', fill: '#fff', line: 'own' },
      ...eye(91, 50.5, 2.3),
      cheek(91.5, 58),
      smile([[102, 59], [99, 61.5], [96, 60.6]]), // prettier-ignore
    ],
  });

export const giraffe = (): Body =>
  four({
    colour: '#f2c14e',
    shade: '#cf9a2e',
    trunk: [[31, 66, 11], [48, 65, 11], [63, 61, 12.5]], // prettier-ignore
    neck: [[63, 56, 10], [74, 38, 7], [84, 20, 6]], // prettier-ignore
    head: [88, 15, 7.5],
    snout: [102, 21, 4.6],
    front: [[62, 68], [64, 84], [62, 99], [64, 110]], // prettier-ignore
    hind: [[31, 70], [35, 85], [29, 99], [32, 110]], // prettier-ignore
    leg: 3.5,
    tail: [[21, 62, 1.7], [15, 71, 1.5], [14, 82, 1.4]], // prettier-ignore
    back: [[22, 60], [36, 57], [50, 56.5], [65, 50]], // prettier-ignore
    neckBones: 7,
    thick: 1.15,
    deep: 14,
    before: [
      { d: limb([86, 9, 1.2], [84.5, 2.8, 1.9]) + limb([90, 8.5, 1.2], [90.5, 2.5, 1.9]), fill: '#8a5427' }, // prettier-ignore
      { d: limb([82, 12, 2.6], [76, 9.5, 1.6]), fill: '#cf9a2e' },
    ],
    after: [
      { d: oval(13.8, 85.5, 2.6, 4), fill: '#8a5427' },
      {
        d: [[28, 60, 4.4], [38, 68, 4.2], [47, 59, 4], [54, 69, 4], [62, 58, 4.4], [29, 72, 2.6], [70, 50, 3.4], [68, 41, 2.6], [77, 39, 2.9], [75, 30, 2.4], [82, 28, 2.3], [84, 18, 2]] // prettier-ignore
          .map(([x, y, r]) => oval(x!, y!, r!, r! * 0.82, 30))
          .join(''),
        fill: '#c07a2c',
        line: false,
      },
      { d: oval(104.5, 19.5, 0.9), fill: INK, line: false },
      ...eye(93, 14, 1.8),
      smile([[104, 23.5], [100.5, 24.6], [97.5, 23]]), // prettier-ignore
    ],
  });

export const elephant = (): Body =>
  four({
    colour: '#9aa9bd',
    shade: '#76859b',
    trunk: [[32, 60, 20], [52, 58, 21], [70, 57, 19]], // prettier-ignore
    neck: [[74, 50, 16], [82, 44, 15]], // prettier-ignore
    head: [88, 42, 15.5],
    snout: [99, 50, 8.5],
    front: [[68, 73], [69, 85], [68, 97], [69, 105]], // prettier-ignore
    hind: [[30, 73], [32, 85], [29, 97], [30, 105]], // prettier-ignore
    leg: 6.6,
    tail: [[14, 52, 2], [9, 62, 1.7], [8, 74, 1.6]], // prettier-ignore
    back: [[16, 47], [32, 41.5], [52, 39.5], [74, 40.5]], // prettier-ignore
    thick: 1.35,
    neckBones: 4,
    deep: 24,
    jaw: 0.6,
    before: [
      { d: limb([100, 48, 9], [107, 62, 6.6], [107.5, 78, 5.2], [104, 90, 4.2], [109, 98, 3.8]), fill: '#9aa9bd' }, // prettier-ignore
    ],
    after: [
      { d: oval(8, 77, 2.4, 4), fill: '#5c6a80' },
      { d: smooth([[80, 26], [68, 26], [60, 38], [63, 54], [74, 63], [81, 54], [84, 40]], true), fill: '#8494aa', line: 'own' }, // prettier-ignore
      { d: smooth([[78, 31], [70, 31], [65, 40], [67, 51], [74, 57], [78, 50], [80, 40]], true), fill: '#c9a7b3', line: false }, // prettier-ignore
      {
        d: stroke(
          [
            [97, 57],
            [103, 65],
            [110, 64],
          ],
          2.4,
          0.8,
        ),
        fill: '#fff8e6',
        line: 'own',
      },
      ...eye(95, 40, 2.2),
      cheek(92, 48),
      smile([[102, 72], [107, 73.4], [112, 72]]), // prettier-ignore
      smile([[102.4, 79], [107, 80.4], [112, 79]]), // prettier-ignore
    ],
  });
