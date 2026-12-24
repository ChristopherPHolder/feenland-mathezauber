import type { Thing } from './calendar-scores';
import type { Visitor } from './calendar-tasks';

/**
 * Everything that is drawn flat in the Calendar House, in boxes of 64 × 64: the four things
 * behind the windows of each month, what jumps out of a wrong door, Tilo and his visitors. The
 * page shows them as SVG; the 3D world paints them behind its doors, like a printed calendar.
 */
export interface Stroke {
  readonly d: string;
  readonly fill?: string;
  readonly line?: string;
  readonly width?: number;
  /** What two outlines have in common is a hole, as in a ring. */
  readonly hole?: true;
}
export type Art = readonly Stroke[];

const f = (fill: string, ...d: string[]): Stroke => ({ d: d.join(''), fill });
const l = (line: string, width: number, ...d: string[]): Stroke => ({ d: d.join(''), line, width });
/** An ellipse and a rounded box, as paths. */
const o = (x: number, y: number, rx: number, ry = rx) =>
  `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;
const b = (x: number, y: number, w: number, h: number, r = 3) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
/** Something `n` times round a point, each time turned on; `at` gives the path for an angle. */
const round = (n: number, at: (turn: number) => string, from = 0) =>
  Array.from({ length: n }, (_, i) => at(from + (i / n) * Math.PI * 2)).join('');
const px = (x: number) => Math.round(x * 10) / 10;
const away = (x: number, y: number, r: number, turn: number) =>
  [px(x + Math.sin(turn) * r), px(y - Math.cos(turn) * r)] as const;
const petals = (x: number, y: number, n: number, r: number, size: number, from = 0) =>
  round(n, (turn) => o(...away(x, y, r, turn), size), from);
const star = (x: number, y: number, r: number, inner = 0.5, points = 5) =>
  `${Array.from({ length: points * 2 }, (_, i) => {
    const [px1, py1] = away(x, y, i % 2 ? r * inner : r, (i / points) * Math.PI);
    return `${i ? 'L' : 'M'}${px1} ${py1}`;
  }).join('')}z`;

const INK = '#2b2f4a';
const LEAF = '#4f9d3f';
const WOOD = '#9a6238';

const eyes = (x: number, y: number, gap: number, r: number) =>
  f(INK, o(x - gap, y, r), o(x + gap, y, r));
const glints = (x: number, y: number, gap: number, r: number) =>
  f(
    '#fff',
    o(x - gap + r * 0.35, y - r * 0.4, r * 0.35),
    o(x + gap + r * 0.35, y - r * 0.4, r * 0.35),
  );

const THINGS: readonly (readonly Art[])[] = [
  // January: snowman, sledge, mitten, cocoa
  [
    [
      l(WOOD, 2.6, 'M17 36L6 26M7 31L4 31M47 36L58 25M56 30l4 1'),
      f('#dcecf8', o(32, 46, 17, 15)),
      f('#ffffff', o(31, 45, 15.5, 13.5)),
      f('#dcecf8', o(32, 24, 12)),
      f('#ffffff', o(31, 23, 11)),
      f('#d8433b', 'M20 32q12 7 24 0l1 5q-6 4-10 4l2 10h-6l-2-10q-6 0-10-4z'),
      eyes(31, 22, 4.5, 1.7),
      f('#f58a2c', 'M31 25l12 3-12 2z'),
      f(INK, o(32, 46, 1.6), o(32, 53, 1.6)),
      f('#3d4f8f', b(19, 11, 26, 4, 2), b(23, 1, 18, 12, 2)),
      f('#ffcb3d', 'M23 8h18v3H23z'),
    ],
    [
      l('#5b7fc4', 4, 'M6 50h44q8 0 8-9'),
      l('#3f5f9f', 3.4, 'M16 49V35M40 49V35'),
      f('#d9813f', b(5, 29, 46, 5, 2)),
      f('#f0a45c', b(5, 22, 46, 5, 2), b(5, 15, 46, 5, 2)),
      f(WOOD, b(12, 13, 5, 23, 1.5), b(39, 13, 5, 23, 1.5)),
      l('#d8433b', 2.4, 'M51 20q10 2 7 12'),
    ],
    [
      f(
        '#2f9e8f',
        'M18 12q14-9 24 2q6 8 4 22l-1 8H17q-3-20 1-32z',
        'M44 30q3-12 10-10q7 3 1 13l-10 9z',
      ),
      f('#ffffff', b(14, 43, 34, 13, 5)),
      f('#d5e6f2', 'M20 47h2v6h-2zM27 47h2v6h-2zM34 47h2v6h-2zM41 47h2v6h-2z'),
      f('#ffffff', star(30, 26, 8, 0.45, 6)),
    ],
    [
      l('#c8743a', 4.6, 'M45 28q12-1 11 9t-13 10'),
      f('#d8433b', 'M11 22h36l-3 30q-1 5-6 5H20q-5 0-6-5z'),
      f('#fff6e2', o(29, 22, 18, 5)),
      f('#6b3f22', o(29, 22.6, 15, 3.6)),
      f('#ffffff', o(24, 20.5, 4, 2.8), o(32, 21, 4, 2.8)),
      f('#ffcb3d', star(29, 40, 8)),
      l('#c9d6e6', 2.4, 'M21 14q-4-4 0-8M31 13q-4-4 0-8'),
    ],
  ],
  // February: ice skate, snowdrop, bird feeder, woolly hat
  [
    [
      f('#f4f7ff', 'M14 6h18v18l18 9q6 3 6 12H14z'),
      f('#c9d5ee', b(14, 40, 42, 6, 2)),
      f('#e2557c', 'M12 4h22v7H12z'),
      l('#7486b8', 2.6, 'M27 17h9M27 23h9M29 29h9'),
      l('#5e6b8f', 3, 'M22 46v8M47 46v8'),
      l('#8fa0c0', 4, 'M12 55h42q6 0 6-5'),
    ],
    [
      f('#4f9d3f', 'M20 60Q10 40 14 26Q24 40 26 60zM40 60Q50 44 48 32Q38 44 35 60z'),
      l('#4f9d3f', 3.4, 'M31 60Q28 30 34 14Q40 8 44 16'),
      f('#ffffff', 'M44 16Q32 28 35 40Q42 38 44 22Q46 38 54 40Q57 26 44 16z'),
      f('#e6eef8', 'M44 18Q38 34 44 44Q50 34 44 18z'),
      f('#7cc267', o(44, 17, 4.6, 4), 'M41 38l3 5l3-5z'),
    ],
    [
      l('#8a5a33', 2.4, 'M32 1v9'),
      f('#c0574a', 'M32 6L56 24H8z'),
      f('#e8a35c', 'M14 24h36v20H14z'),
      f('#5b3a24', 'M19 27h26v13H19z'),
      f('#ffd35c', 'M19 36q13-6 26 0v4H19z'),
      f('#8a5a33', b(6, 43, 52, 6, 2)),
      f('#4b8fd8', o(48, 36, 8, 7), 'M54 36l8-5v8z'),
      f('#fff3cf', o(46, 39, 5, 4)),
      f(INK, o(45, 33, 1.5)),
      f('#f58a2c', 'M41 34l-5 2l5 1z'),
    ],
    [
      f('#7a57c2', 'M10 42Q10 12 32 12T54 42z'),
      f('#ffcb3d', 'M13 30q19-8 38 0l1 6q-20-8-40 0z'),
      f('#9b7be0', b(6, 40, 52, 13, 6)),
      l('#7a57c2', 2, 'M15 42v9M24 42v9M33 42v9M42 42v9M50 42v9'),
      f('#fff6e2', o(32, 10, 8)),
      f('#e8ddc6', o(35, 12, 3), o(29, 8, 2.4)),
    ],
  ],
  // March: tulip, rubber boots, nest, bee
  [
    [
      l(LEAF, 4, 'M32 60V30'),
      f(LEAF, 'M31 60Q12 50 12 32Q28 38 32 60zM33 60Q52 52 53 38Q38 42 33 60z'),
      f('#e2436b', 'M18 10Q14 34 32 36Q50 34 46 10L39 18L32 7L25 18z'),
      f('#f5799a', 'M32 7Q22 24 32 36Q42 24 32 7z'),
    ],
    [
      f('#f5c12e', 'M10 8h15v28q8 2 10 8v10H10zM32 14h15v24q9 2 11 8v8H32z'),
      f('#d99a12', b(8, 51, 29, 6, 2), b(30, 51, 30, 6, 2)),
      f('#fff0b0', b(8, 6, 19, 6, 2), b(30, 12, 19, 6, 2)),
      f('#6fb7e8', o(14, 61, 9, 2), o(47, 61, 12, 2)),
    ],
    [
      f('#8fd0ea', o(22, 27, 8, 10), o(42, 27, 8, 10)),
      f('#b5e3f4', o(32, 24, 9, 11)),
      f('#5da9cc', o(30, 20, 1.4), o(35, 26, 1.2), o(20, 24, 1.2), o(43, 23, 1.2)),
      f('#8a5a33', 'M6 32q26 8 52 0q0 24-26 24T6 32z'),
      l('#c48a55', 2.4, 'M9 37q22 9 46 1M12 44q20 8 40 0M20 51q12 4 24 0M4 34l9 7M60 33l-9 8'),
    ],
    [
      f('#dcefff', o(24, 20, 10, 13), o(39, 18, 9, 12)),
      f('#ffc72e', o(33, 38, 21, 14)),
      f('#4a3326', 'M27 25q7-2 7 0v26q-5 2-8 0zM42 27q5 3 7 6v10q-3 5-7 7z'),
      f('#4a3326', 'M53 36l8 2l-8 4z'),
      eyes(17, 36, 2.6, 2),
      l('#4a3326', 2, 'M18 26q-2-9-8-9M23 25q0-8-5-11M14 42q3 3 7 1'),
    ],
  ],
  // April: umbrella, rainbow, snail shell, duckling
  [
    [
      l('#7a4b2c', 3.4, 'M32 10v42q0 7-7 7t-6-6'),
      f('#3f8fd8', 'M4 32Q6 8 32 8T60 32q-5-5-9 0q-5-5-10 0q-4-5-9 0q-5-5-9 0q-5-5-10 0q-4-5-9 0z'),
      f('#ffcb3d', 'M23 32Q24 14 32 8Q40 14 41 32q-4-5-9 0q-5-5-9 0z'),
      f('#7a4b2c', o(32, 6, 2.4)),
      f('#9fd0f2', 'M8 44q4 6 0 8q-4-2 0-8zM51 45q4 6 0 8q-4-2 0-8z'),
    ],
    [
      l('#e2436b', 5, 'M8 46a24 24 0 0 1 48 0'),
      l('#ffb52e', 5, 'M13 46a19 19 0 0 1 38 0'),
      l('#5fb85a', 5, 'M18 46a14 14 0 0 1 28 0'),
      l('#4b8fd8', 5, 'M23 46a9 9 0 0 1 18 0'),
      f(
        '#ffffff',
        o(9, 48, 8),
        o(18, 50, 8),
        o(3, 52, 5),
        o(46, 50, 8),
        o(55, 48, 8),
        o(61, 52, 4),
      ),
    ],
    [
      f('#f0c98f', 'M6 55q0-9 12-9h30q3-14 6-16q6 1 5 14q-1 11-12 11z'),
      l('#c79a5c', 2.6, 'M54 31l-2-10M57 32l5-8'),
      f('#d9813f', o(27, 35, 18)),
      l('#ffe1b0', 4, 'M27 35q-5-6 3-9q11-1 9 11q-4 11-15 8q-10-5-7-16'),
      f(INK, o(52, 20, 2), o(62, 23, 2), o(54, 40, 1.5)),
    ],
    [
      f('#ffd447', o(30, 42, 21, 15), o(40, 22, 13)),
      f('#f2b417', 'M16 38q10-4 16 4q-6 10-16 4zM8 38l-5-9l12 5z'),
      f('#f58a2c', 'M51 21q10 0 10 4t-11 3z'),
      f(INK, o(43, 19, 2.2)),
      f('#fff', o(43.7, 18.2, 0.8)),
      l('#f58a2c', 3, 'M26 56v5h-5M36 56v5h-5'),
    ],
  ],
  // May: ladybird, butterfly, strawberry, blossom twig
  [
    [
      l(INK, 2.6, 'M14 34l-8-4M14 44H5M50 34l8-4M50 44h9M26 12l-5-8M38 12l5-8'),
      f(INK, o(32, 18, 12, 10)),
      f('#e03a3a', o(32, 38, 21, 20)),
      l(INK, 2.6, 'M32 18v40'),
      f(INK, o(22, 32, 4), o(42, 32, 4), o(24, 46, 3.6), o(40, 46, 3.6)),
      f('#fff', o(27, 15, 2.8), o(37, 15, 2.8)),
      f(INK, o(27.5, 15, 1.4), o(36.5, 15, 1.4)),
    ],
    [
      f('#f08ab4', 'M31 30Q12 2 5 16T31 36z', 'M33 30Q52 2 59 16T33 36z'),
      f('#8a6fe0', 'M31 36Q8 36 12 50T32 42z', 'M33 36Q56 36 52 50T32 42z'),
      f('#fff1a8', o(16, 20, 4.5), o(48, 20, 4.5), o(20, 45, 3.2), o(44, 45, 3.2)),
      l('#4a3326', 2, 'M32 20q-3-10-9-12M32 20q3-10 9-12'),
      f('#4a3326', o(32, 35, 3, 15)),
    ],
    [
      f('#e2333f', 'M10 26q0-10 22-10t22 10q0 18-22 34Q10 44 10 26z'),
      f(
        '#ffd9a0',
        o(20, 28, 1.6),
        o(32, 26, 1.6),
        o(44, 28, 1.6),
        o(26, 37, 1.6),
        o(38, 37, 1.6),
        o(32, 47, 1.6),
      ),
      f(LEAF, 'M32 20q-14 6-20-4q9-1 12-3q-3-6 0-9q6 2 8 7q2-5 8-7q3 3 0 9q3 2 12 3q-6 10-20 4z'),
    ],
    [
      l('#7a4b2c', 4, 'M4 58Q30 48 56 12M30 43Q24 30 12 28'),
      f(LEAF, 'M44 40q12-2 14 8q-12 2-14-8z'),
      f(
        '#ffb3cf',
        petals(16, 24, 5, 6.4, 5.2),
        petals(44, 22, 5, 6.8, 5.6),
        petals(30, 46, 5, 5.6, 4.6),
      ),
      f('#ffcb3d', o(16, 24, 3.2), o(44, 22, 3.4), o(30, 46, 2.8)),
    ],
  ],
  // June: cherries, sun hat, ice cream, poppy
  [
    [
      l('#5c8a35', 3, 'M20 42Q22 18 38 8M45 44Q46 22 38 8'),
      f(LEAF, 'M38 8Q50-2 60 8Q50 18 38 8z'),
      f('#d62839', o(19, 47, 12), o(46, 48, 12)),
      f('#ff9aa5', o(15, 43, 3, 2.4), o(42, 44, 3, 2.4)),
    ],
    [
      f('#e8b850', o(32, 42, 29, 11)),
      f('#f7d377', o(32, 40, 28, 10)),
      f('#f2c65e', 'M16 38Q17 14 32 14T48 38q-16 6-32 0z'),
      f('#e2557c', 'M16.500 32q15.500 6 31 0l.5 6q-16 6-32 0z'),
      f('#fff', petals(44, 34, 5, 3.6, 2.8)),
      f('#ffb52e', o(44, 34, 2)),
    ],
    [
      f('#e0a052', 'M20 32h24L32 62z'),
      l('#b9772f', 1.6, 'M23 38l14 12M41 38L28 50M28 33l12 11M36 33L25 44'),
      f('#ffd9e4', o(23, 26, 11)),
      f('#fff1c4', o(41, 26, 11)),
      f('#8a5a3c', o(32, 14, 11)),
      f('#d62839', o(35, 3.5, 3.4)),
    ],
    [
      l('#5c8a35', 3, 'M32 62Q30 48 32 34'),
      f('#5c8a35', 'M31 56q-14 2-18-10q14-2 18 10z'),
      f('#e8372c', o(20, 22, 13, 12), o(44, 22, 13, 12), o(32, 32, 14, 11), o(32, 14, 13, 11)),
      f('#26233a', o(32, 23, 7)),
      f('#8fd05a', o(32, 23, 3)),
    ],
  ],
  // July: beach ball, swim ring, watermelon, sandcastle
  [
    [
      f('#ffffff', o(32, 32, 27)),
      f('#e2436b', 'M26 20Q14 26 7 42A27 27 0 0 1 14 12Q20 13 26 20z'),
      f('#ffc72e', 'M26 20Q32 8 45 8.500A27 27 0 0 1 58 24Q40 14 26 20z'),
      f('#3f8fd8', 'M26 20Q46 28 56.500 43A27 27 0 0 1 38 58Q38 36 26 20z'),
      f('#5fb85a', 'M26 20Q28 40 21 56.600A27 27 0 0 1 9 45.500Q14 28 26 20z'),
      f('#e8eef6', o(26, 20, 4)),
      l('#cbd8e6', 1.8, o(32, 32, 27)),
    ],
    [
      {
        d: `${o(32, 32, 28)}M20 32a12 12 0 0 0 24 0a12 12 0 0 0 -24 0z`,
        fill: '#ffffff',
        hole: true,
      },
      f(
        '#e84a3c',
        'M32 4a28 28 0 0 1 20 8l-11 11a12 12 0 0 0-9-3z',
        'M60 32a28 28 0 0 1-8 20l-11-11a12 12 0 0 0 3-9z',
        'M32 60a28 28 0 0 1-20-8l11-11a12 12 0 0 0 9 3z',
        'M4 32a28 28 0 0 1 8-20l11 11a12 12 0 0 0-3 9z',
      ),
      l('#c9d6e6', 1.6, o(32, 32, 28), o(32, 32, 12)),
    ],
    [
      f('#3f9d4a', 'M4 24h56a28 28 0 0 1-56 0z'),
      f('#e8f7d6', 'M8 24h48a24 24 0 0 1-48 0z'),
      f('#f0454f', 'M11 24h42a21 21 0 0 1-42 0z'),
      f(
        '#3a2328',
        o(22, 30, 1.6, 2.4),
        o(32, 29, 1.6, 2.4),
        o(42, 30, 1.6, 2.4),
        o(27, 37, 1.6, 2.4),
        o(37, 37, 1.6, 2.4),
      ),
    ],
    [
      f('#f2d08a', 'M2 58q8-8 60 0v4H2z'),
      f(
        '#e8bd68',
        'M8 30h14v28H8zM42 30h14v28H42z',
        'M8 26h3v5H8zM13.500 26h3v5h-3zM19 26h3v5h-3zM42 26h3v5h-3zM47.500 26h3v5h-3zM53 26h3v5h-3z',
      ),
      f('#f2d08a', 'M20 38h24v20H20z', 'M20 34h4v5h-4zM30 34h4v5h-4zM40 34h4v5h-4z'),
      f('#7a4b2c', 'M27 58v-8a5 5 0 0 1 10 0v8z'),
      l('#7a4b2c', 1.8, 'M32 34V10'),
      f('#e2436b', 'M32 10l14 5l-14 6z'),
    ],
  ],
  // August: sunflower, tent, starfish, falling star
  [
    [
      l(LEAF, 4, 'M32 62V38'),
      f(LEAF, 'M32 58q12 0 16-10q-14 0-16 10z'),
      f(
        '#ffb81f',
        round(12, (turn) => o(...away(32, 24, 15, turn), 5.4)),
      ),
      f(
        '#ffd447',
        round(12, (turn) => o(...away(32, 24, 11, turn), 4), 0.26),
      ),
      f('#7a4a26', o(32, 24, 10)),
      f('#a0683a', o(29, 21, 1.4), o(35, 21, 1.4), o(32, 26, 1.4), o(28, 28, 1.2), o(37, 27, 1.2)),
    ],
    [
      f('#7fc45c', 'M0 54h64v6H0z'),
      f('#e87a3a', 'M32 10L60 56H4z'),
      f('#ffb06a', 'M32 10L46 56H18z'),
      f('#5b3a24', 'M32 26L41 56H23z'),
      l('#7a4b2c', 2.6, 'M28 4l4 6l4-6'),
      f('#ffcb3d', o(54, 10, 5)),
    ],
    [
      f('#f58a4a', star(32, 33, 30, 0.46)),
      f('#ffb27c', star(32, 33, 19, 0.46)),
      eyes(32, 31, 4.4, 2),
      l(INK, 1.8, 'M28 37q4 4 8 0'),
    ],
    [
      l('#ffe9a0', 4, 'M4 12Q20 14 34 28'),
      l('#ffd35c', 3.4, 'M8 26Q18 27 28 35M18 4Q30 8 40 20'),
      f('#ffc21a', star(43, 40, 19)),
      f('#fff0a8', star(43, 40, 10)),
    ],
  ],
  // September: school bag, apple, pencil, pear
  [
    [
      l('#5a3f8f', 4, 'M23 14q0-9 9-9t9 9'),
      f('#7a57c2', b(9, 13, 46, 46, 10)),
      f('#9b7be0', b(9, 13, 46, 24, 10)),
      f('#ffcb3d', b(18, 33, 7, 10, 2), b(39, 33, 7, 10, 2)),
      f('#5a3f8f', b(17, 46, 30, 9, 3)),
      f('#fff', star(32, 25, 6)),
    ],
    [
      l('#7a4b2c', 3, 'M32 18q0-9 5-13'),
      f(LEAF, 'M36 12q8-10 18-5q-7 10-18 5z'),
      f('#d8333c', 'M32 20Q14 10 9 28T22 58q6 2 10-1q4 3 10 1Q56 48 55 28T32 20z'),
      f('#ff8f8f', o(19, 30, 4, 7)),
    ],
    [
      f('#f5c12e', 'M14 38L42 10l12 12L26 50z'),
      f('#d99a12', 'M18 42L46 14l4 4L22 46z'),
      f('#f7d9b0', 'M14 38L8 56l18-6z'),
      f(INK, 'M10.500 49L8 56l7-2.500z'),
      f('#f08ab4', 'M46 6q4-4 9 1l2 2q5 5 1 9l-3 3l-12-12z'),
      f('#b9c5d6', 'M41 11l3-3l12 12l-3 3z'),
    ],
    [
      l('#7a4b2c', 3, 'M33 16q-1-8 4-12'),
      f(LEAF, 'M35 10q9-7 17 0q-9 6-17 0z'),
      f('#b9cf3f', 'M33 14q9 0 9 10q0 7 6 12a17 17 0 1 1-31 0q6-5 6-12q0-10 10-10z'),
      f('#dcea86', o(25, 42, 4, 7)),
    ],
  ],
  // October: pumpkin, kite, chestnut, mushroom
  [
    [
      f('#5c8a35', 'M29 16q-2-9 6-12l3 3q-4 3-2 10z'),
      f('#e8752a', o(16, 38, 13, 18), o(48, 38, 13, 18)),
      f('#f58f3c', o(24, 38, 12, 20), o(40, 38, 12, 20)),
      f('#ffab5c', o(32, 38, 10, 21)),
      l('#d9661c', 2, 'M24 21Q17 38 24 56M40 21Q47 38 40 56'),
    ],
    [
      l('#7a6a8f', 1.8, 'M22 44Q10 48 16 54T8 62'),
      f('#e2436b', 'M40 4L22 44L20 20z'),
      f('#ffcb3d', 'M40 4L22 44L50 32z'),
      f('#3f8fd8', 'M40 4L20 20L31 24z'),
      f('#5fb85a', 'M10 48l8 2l-7 5zM13 58l7-3v7z'),
      eyes(33, 22, 4, 1.8),
      l(INK, 1.8, 'M29 29q4 3 7 0'),
    ],
    [
      l('#6f9430', 2.4, 'M9 22L4 17M17 13l-3-7M29 9l1-7M41 13l4-6M50 22l6-4'),
      f('#8fb844', 'M6 34Q6 10 29 9T53 34Q42 22 30 30Q18 22 6 34z'),
      f('#8a3f1c', o(21, 42, 15, 14), o(43, 46, 14, 13)),
      f('#c9793f', 'M12 38q3-7 9-7q-6 3-7 9zM35 43q2-6 8-6q-5 2-6 7z'),
      f('#ecd0a4', 'M12 51q9-5 18 0q-9 9-18 0zM35 54q8-4 16 0q-8 7-16 0z'),
    ],
    [
      f('#f7ead2', 'M24 34h16q0 12 5 24q-13 5-26 0q5-12 5-24z'),
      f('#d8333c', 'M4 36Q6 8 32 8T60 36q-28 7-56 0z'),
      f('#fff', o(20, 22, 5, 4), o(38, 17, 5, 4), o(48, 28, 4, 3.4), o(31, 31, 4, 3), o(11, 32, 3)),
      f('#e3d0ae', 'M22 38q10 4 20 0l1 4q-11 4-22 0z'),
    ],
  ],
  // November: lantern, leaf, scarf, teapot
  [
    [
      l('#7a4b2c', 3, 'M6 6h30q0 6-4 6'),
      l(INK, 1.8, 'M32 11v6'),
      f('#ffb52e', b(14, 18, 36, 36, 14)),
      f('#ffe27a', o(32, 36, 12, 15)),
      f('#e2436b', b(18, 15, 28, 6, 3), b(18, 51, 28, 6, 3)),
      f('#fff6c8', star(32, 36, 8)),
    ],
    [
      f(
        '#d9612a',
        'M32 4l5 11l9-5l-1 11l13 1l-7 9l8 7l-14 4l1 9l-14-5l-14 5l1-9l-14-4l8-7l-7-9l13-1l-1-11l9 5z',
      ),
      l('#9c3d12', 2.4, 'M32 14v48M32 34L18 26M32 34l14-8M32 44l-11 0M32 44l11 0'),
    ],
    [
      f('#3f8fd8', 'M10 12q22-10 44 0v12q-22 9-44 0z'),
      f('#2f6fb8', 'M34 24h14v32H34z'),
      f('#3f8fd8', 'M22 22h14v26H22z'),
      f(
        '#ffcb3d',
        'M34 32h14v5H34zM34 42h14v5H34zM22 30h14v5H22zM22 39h14v4H22zM18 10l6-2v18l-6-2zM40 8l6 2v14l-6 2z',
      ),
      l('#2f6fb8', 2, 'M36 56v5M41 56v5M46 56v5M24 48v5M29 48v5M34 48v5'),
    ],
    [
      l('#3a8f86', 4.4, 'M14 30q-10-2-9 8t12 11'),
      f('#4fb3a8', 'M46 34q8-2 9-14l7-1q0 20-14 27z'),
      f('#4fb3a8', o(31, 38, 20, 18)),
      f('#3a8f86', o(31, 22, 12, 4)),
      f('#ffcb3d', o(31, 16, 4)),
      f('#ffffff', petals(31, 39, 6, 6, 3.4)),
      f('#ffcb3d', o(31, 39, 3.4)),
    ],
  ],
  // December: snowflake, gingerbread heart, snowy fir, skis
  [
    [
      l(
        '#7fb8e8',
        4,
        round(6, (turn) => `M32 32L${away(32, 32, 28, turn).join(' ')}`),
      ),
      l(
        '#7fb8e8',
        3,
        round(6, (turn) =>
          [11, 19]
            .map(
              (r) =>
                `M${away(32, 32, r + 6, turn - 0.32).join(' ')}L${away(32, 32, r, turn).join(' ')}L${away(32, 32, r + 6, turn + 0.32).join(' ')}`,
            )
            .join(''),
        ),
      ),
      f('#dff0ff', o(32, 32, 5)),
    ],
    [
      f('#a35a2c', 'M32 58Q4 38 4 22Q5 6 19 6q10 0 13 9q3-9 13-9q14 0 15 16q0 16-28 36z'),
      l(
        '#fff6e2',
        2.6,
        'M32 52Q10 36 10 23Q11 12 20 12q9 0 12 10q3-10 12-10q9 0 10 11q0 13-22 29z',
      ),
      f('#e2436b', o(22, 25, 3.4), o(42, 25, 3.4)),
      f('#ffcb3d', star(32, 35, 7)),
    ],
    [
      f('#7a4b2c', 'M28 52h8v9h-8z'),
      f('#2f7d4f', 'M32 24L54 54H10z'),
      f('#3a9460', 'M32 12L49 39H15z'),
      f('#46a86e', 'M32 2L44 25H20z'),
      f(
        '#ffffff',
        'M32 2l6 11q-3 3-6 0q-3 3-6 0zM20 25h24l-2-5q-3 4-6 0q-4 4-8 0q-3 4-6 0zM15 39h34l-3-5q-4 4-7 0q-4 5-7 0q-4 4-7 0q-4 4-7 0z',
      ),
    ],
    [
      f('#e2436b', 'M12 62L18 10q1-7 6-8q3 3 1 9l-6 51z'),
      f('#e2436b', 'M52 62L46 10q-1-7-6-8q-3 3-1 9l6 51z'),
      f('#ffcb3d', b(14, 36, 9, 5, 1.5), b(41, 36, 9, 5, 1.5)),
      l('#5e6b8f', 2.4, 'M28 8L34 60M36 8L30 60'),
      f(INK, o(33.6, 54, 4, 1.6), o(30.5, 54, 4, 1.6)),
    ],
  ],
];

/** What jumps out of a wrong door: nothing bad, only Tilo's odds and ends. */
export const GAGS: readonly Art[] = [
  // The other sock
  [
    f('#e2557c', 'M20 4h20v26l12 12q6 8-2 14q-7 4-14-2L20 40z'),
    f('#fff', 'M20 12h20v5H20zM20 23h20v5H20z'),
    f('#8a3557', b(18, 2, 24, 7, 3)),
    f('#ffcb3d', 'M46 37l6 5q5 7-1 12q-5-6-5-17z'),
    f('#fff', o(29, 40, 3.5, 4)),
    f(INK, o(29.5, 41, 1.8)),
  ],
  // A moth that was asleep as well
  [
    f('#c9b18f', 'M30 30Q8 6 4 22T28 44z', 'M34 30Q56 6 60 22T36 44z'),
    f('#a98c66', 'M30 38Q12 40 16 54T31 46z', 'M34 38Q52 40 48 54T33 46z'),
    f('#fff1d0', o(16, 24, 4), o(48, 24, 4)),
    f('#7c6244', o(32, 38, 5, 14)),
    f('#e8d5b5', o(32, 24, 7)),
    l('#7c6244', 2, 'M28 18q-4-8-9-8M36 18q4-8 9-8M27.500 24q2 2 4 0M33 24q2 2 4 0'),
  ],
  // A jack-in-the-box
  [
    l('#8a93ad', 3, 'M24 48L40 45L24 41L40 38L24 34L38 31'),
    f('#3f8fd8', b(14, 48, 36, 14, 3)),
    f('#ffcb3d', star(32, 55, 5)),
    f('#ffe1c4', o(32, 20, 11)),
    f('#7a57c2', 'M20 17Q24 2 40 4q6 1 8 8q-6-4-8-1l3 6z'),
    f('#ffcb3d', o(49, 13, 3)),
    eyes(32, 20, 4, 1.7),
    f('#e2436b', o(32, 24, 2.4)),
    l(INK, 1.6, 'M27 27q5 3.500 10 0'),
  ],
  // A pillow that snores
  [
    f('#e4ecfb', 'M8 26q24-6 48 0q6 14 0 28q-24 6-48 0q-6-14 0-28z'),
    f('#b9caec', o(8, 27, 3.5), o(56, 27, 3.5), o(8, 53, 3.5), o(56, 53, 3.5)),
    l(INK, 2.2, 'M20 38q4 4 8 0M36 38q4 4 8 0'),
    f('#f0a0b4', o(32, 45, 3.4, 2.6)),
    l('#5a6fb8', 3, 'M36 16h8l-8 7h8M48 4h9l-9 9h9'),
  ],
  // A spider with a woolly hat
  [
    l('#8a93ad', 1.8, 'M32 0v22'),
    l('#4a3f5c', 2.8, 'M22 38L8 30L4 38M21 43L8 44L5 52M42 38l14-8l4 8M43 43l13 1l3 8'),
    f('#6a5a85', o(32, 42, 14, 13)),
    f('#fff', o(27, 41, 4), o(37, 41, 4)),
    f(INK, o(27.5, 42, 2), o(36.5, 42, 2)),
    f('#e2436b', 'M20 33Q22 20 32 20t12 13q-12-5-24 0z'),
    f('#fff', o(32, 20, 4)),
  ],
];

const fur = (coat: string, belly: string): Art => [
  f(coat, o(32, 46, 17, 16), o(32, 24, 17, 15)),
  f(belly, o(32, 49, 11, 12)),
];
/** The visitors, sitting and facing the child. */
export const VISITOR_ART: Readonly<Record<Visitor, Art>> = {
  mole: [
    ...fur('#5a5570', '#8a849f'),
    f('#f0a6b4', o(14, 45, 6, 5), o(50, 45, 6, 5), o(22, 61, 6, 3), o(42, 61, 6, 3)),
    f('#e8859a', o(32, 28, 6, 4.5)),
    l('#f2d56a', 2.2, 'M18 21h28'),
    f('#dff0ff', o(24, 21, 6), o(40, 21, 6)),
    l('#f2d56a', 2.2, o(24, 21, 6), o(40, 21, 6)),
    eyes(32, 21, 8, 2.2),
  ],
  badger: [
    f('#6b6f80', o(18, 11, 5), o(46, 11, 5)),
    ...fur('#8a8fa3', '#e8e9f0'),
    f('#ffffff', o(32, 25, 14, 14)),
    f('#3a3d4d', 'M20 13q8 0 8 12q-1 9-6 9q-7-8-2-21zM44 13q-8 0-8 12q1 9 6 9q7-8 2-21z'),
    f('#fff', o(24.5, 23, 3), o(39.5, 23, 3)),
    f(INK, o(24.8, 23, 1.7), o(39.2, 23, 1.7), o(32, 33, 4, 3)),
    f('#3f8fd8', 'M18 38q14 6 28 0l1 5q-15 6-30 0z'),
  ],
  robin: [
    f('#8a5f3f', 'M48 44l14 8l-13 5z', o(32, 36, 20, 21)),
    f('#e8632c', o(32, 34, 15, 17)),
    f('#fff3e0', o(32, 48, 11, 8)),
    f('#6f4a30', 'M13 34q-6 10 4 18q4-8 2-18zM51 34q6 10-4 18q-4-8-2-18z'),
    eyes(32, 26, 8, 2.6),
    glints(32, 26, 8, 2.6),
    f('#ffc21a', 'M27 30h10l-5 7z'),
    l('#a8703c', 2.6, 'M26 56v6M38 56v6'),
  ],
  snail: [
    f('#f2cf8f', 'M4 60q-2-8 10-8h28q4-26 8-28q10-2 9 16q0 20-13 20z'),
    f('#c8589a', o(25, 38, 19)),
    l('#ffd2ea', 4.4, 'M25 38q-6-6 3-10q12-1 11 12q-5 12-17 9q-10-5-8-18'),
    l('#d9ae63', 2.8, 'M50 26l-3-13M56 26l4-12'),
    f('#fff', o(47, 11, 4.4), o(60, 12, 4)),
    f(INK, o(47.5, 11.5, 2.2), o(59.5, 12.5, 2)),
    l(INK, 1.8, 'M50 38q4 3 7 0'),
  ],
  bee: [
    f('#d9ecff', o(12, 26, 11, 13), o(52, 26, 11, 13)),
    f('#ffc72e', o(32, 40, 17, 21)),
    f(
      '#4a3326',
      'M16.500 34q15 5 31 0l.500 6q-16 5-32 0zM17 47q15 5 30 0q-1 5-4 8q-11 3-22 0q-3-3-4-8z',
    ),
    f('#ffd75c', o(32, 20, 15, 13)),
    l('#4a3326', 2.2, 'M26 9q-2-7-8-7M38 9q2-7 8-7'),
    f('#4a3326', o(17, 2.5, 2.2), o(47, 2.5, 2.2)),
    eyes(32, 19, 6, 2.6),
    glints(32, 19, 6, 2.6),
    f('#f7a0a0', o(21, 24, 2.8, 2), o(43, 24, 2.8, 2)),
    l('#4a3326', 1.8, 'M28 25q4 4 8 0'),
  ],
  toad: [
    f(
      '#7d9a4a',
      o(12, 56, 11, 7),
      o(52, 56, 11, 7),
      o(32, 44, 21, 18),
      o(19, 18, 9),
      o(45, 18, 9),
      o(32, 28, 23, 14),
    ),
    f('#e6e8b0', o(32, 50, 14, 11), o(32, 35, 18, 6)),
    f('#5f7a34', o(15, 40, 2.6), o(49, 42, 2.4), o(47, 34, 1.8), o(16, 47, 1.6)),
    f('#fff', o(19, 17, 6), o(45, 17, 6)),
    f(INK, o(20, 18, 3), o(44, 18, 3)),
    l('#4c6328', 2.2, 'M16 32q16 9 32 0'),
  ],
};

const TILO = '#b08a63';
const TILO_DARK = '#8a6845';
const PYJAMA = '#5b86d8';
/** Tilo in his nightcap: awake, half asleep and sound asleep. */
export function tiloArt(doze: number): Art {
  const lids: Art =
    doze >= 0.97
      ? [l(INK, 2.4, 'M18 28q5 4 10 0M36 28q5 4 10 0')]
      : [
          f('#fff', o(23, 27, 6), o(41, 27, 6)),
          f(INK, o(23.5, 28, 4), o(40.5, 28, 4)),
          f('#fff', o(25, 26, 1.4), o(42, 26, 1.4)),
          ...(doze > 0.55 ? [f(TILO, 'M16 20h14v7H16zM34 20h14v7H34z')] : []),
        ];
  return [
    f(TILO_DARK, 'M46 58q18 2 15-16q-2-9-8-7q3 9-8 11z'),
    f(TILO_DARK, o(12, 20, 8), o(52, 20, 8)),
    f('#f0b9a8', o(12, 20, 4.6), o(52, 20, 4.6)),
    f(PYJAMA, o(32, 50, 17, 13)),
    f('#e6eeff', o(32, 45, 2), o(32, 52, 2)),
    f(TILO, o(32, 27, 21, 17), o(17, 50, 4.5), o(47, 50, 4.5), o(24, 61, 6, 3), o(40, 61, 6, 3)),
    f('#f6e6cf', o(32, 34, 11, 8)),
    ...lids,
    f('#e2768a', o(32, 32, 3, 2.2)),
    l(INK, 1.6, 'M29 37q3 2.500 6 0'),
    f(PYJAMA, 'M15 14Q24-6 44 2q14 6 16 18q-8-4-15-8l3 5q-16-7-33-3z'),
    f('#fff', o(60, 21, 4), b(13, 11, 38, 6, 3)),
  ];
}

/** Things for which a house that is already full still gets a present. */
const PRESENT: Art = [
  f('#e2436b', b(8, 24, 48, 36, 4)),
  f('#f5799a', b(5, 17, 54, 11, 3)),
  f('#ffcb3d', 'M28 17h8v43h-8z', 'M32 17Q14 14 18 6T32 17Q50 14 46 6T32 17z'),
];

export const thingArt = (thing: Thing | null): Art =>
  thing ? THINGS[thing.month - 1]![thing.nr]! : PRESENT;
export const allThings: readonly (readonly Art[])[] = THINGS;
