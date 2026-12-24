import type { Villager } from './post-village';

/** One stroke of a drawing: a path, its paint, and its line if it has one. */
export interface Ink {
  readonly d: string;
  readonly fill?: string;
  readonly line?: string;
  readonly width?: number;
}
const ink = (d: string, fill?: string, line?: string, width = 2.5): Ink => ({
  d,
  fill,
  line,
  width,
});
const dot = (x: number, y: number, r: number, fill: string, line?: string, width = 2): Ink => ({
  d: `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`,
  fill,
  line,
  width,
});
const oval = (x: number, y: number, rx: number, ry: number, fill: string, line?: string): Ink => ({
  d: `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`,
  fill,
  line,
  width: 2,
});

const EDGE = '#43302b';
const GLASS = '#fff3b8';

/** The colours of a house, the same on the plan, on the cards and in the 3D village. */
export interface HouseLook {
  readonly roof: string;
  readonly shade: string;
  readonly wall: string;
  readonly door: string;
}
export const HOUSE_LOOKS: Readonly<Record<Villager, HouseLook>> = {
  bear: { roof: '#d8433b', shade: '#a92b2a', wall: '#fdf0d8', door: '#7a4a26' },
  rabbit: { roof: '#6fae4a', shade: '#4d8733', wall: '#fff7e6', door: '#f0913a' },
  fox: { roof: '#3f7fd0', shade: '#2c5fa3', wall: '#fbe6cf', door: '#f4f0e8' },
  mouse: { roof: '#f6c63f', shade: '#d39a18', wall: '#fdf3d3', door: '#b5673a' },
  owl: { roof: '#8a5fc4', shade: '#66429b', wall: '#e9def7', door: '#5a3d85' },
  frog: { roof: '#27a69a', shade: '#177a72', wall: '#e2f5ea', door: '#1f6e8c' },
  hedgehog: { roof: '#f08a2c', shade: '#c5661a', wall: '#fff3e2', door: '#8c5a35' },
  squirrel: { roof: '#ea7fa9', shade: '#c15583', wall: '#fdeaf0', door: '#9a4a2c' },
};

/** The sign over the door says who lives here to whoever does not see the colours. */
const SIGNS: Readonly<Record<Villager, (x: number, y: number) => Ink[]>> = {
  bear: (x, y) => [
    ink(`M${x - 6} ${y - 4}h12l2 5q-1 8 -8 8t-8-8z`, '#ffb52e', EDGE, 1.8),
    ink(`M${x - 7} ${y - 6}h14v3h-14z`, '#fff6dd', EDGE, 1.8),
  ],
  rabbit: (x, y) => [
    ink(`M${x} ${y + 10}L${x - 5} ${y - 2}q5-4 10 0z`, '#ff8b2c', EDGE, 1.8),
    ink(`M${x} ${y - 3}l-5-6M${x} ${y - 3}v-8M${x} ${y - 3}l5-6`, undefined, '#3c8a2e', 2.6),
  ],
  fox: (x, y) => [
    dot(x - 4, y, 5, '#ffd75a', EDGE, 1.8),
    ink(`M${x + 1} ${y}h10M${x + 7} ${y}v5M${x + 11} ${y}v4`, undefined, EDGE, 3.4),
    ink(`M${x + 1} ${y}h10M${x + 7} ${y}v4`, undefined, '#ffd75a', 1.6),
    dot(x - 4, y, 1.8, '#fff'),
  ],
  mouse: (x, y) => [
    ink(`M${x - 9} ${y + 6}v-6l16-6q3 5 2 12z`, '#ffd84a', EDGE, 1.8),
    dot(x - 3, y + 2, 1.7, '#d79a10'),
    dot(x + 4, y - 1, 1.9, '#d79a10'),
  ],
  owl: (x, y) => [
    ink(`M${x + 3} ${y - 8}a8.5 8.5 0 1 0 5 13a7 7 0 0 1-5-13z`, '#ffe57a', EDGE, 1.8),
  ],
  frog: (x, y) => [
    ink(`M${x} ${y}L${x + 9} ${y - 3}A9.5 7 0 1 1 ${x + 6} ${y - 6}z`, '#7ed067', EDGE, 1.8),
    dot(x - 2, y - 3, 3, '#ff9dc2', EDGE, 1.2),
  ],
  hedgehog: (x, y) => [
    ink(`M${x} ${y - 4}q-9-5-9 4q1 9 9 7q8 2 9-7q0-9-9-4z`, '#e33f3f', EDGE, 1.8),
    ink(`M${x} ${y - 4}q0-4 3-6`, undefined, EDGE, 2),
  ],
  squirrel: (x, y) => [
    ink(`M${x - 6} ${y}h12q0 8-6 11q-6-3-6-11z`, '#c98240', EDGE, 1.8),
    ink(`M${x - 8} ${y + 1}q0-8 8-8t8 8z`, '#7a4a24', EDGE, 1.8),
  ],
};

const window = (x: number, y: number, r = 6.5): Ink[] => [
  dot(x, y, r, GLASS, EDGE),
  ink(`M${x - r} ${y}h${2 * r}M${x} ${y - r}v${2 * r}`, undefined, EDGE, 1.6),
];
const door = (x: number, w: number, top: number, fill: string, round = true): Ink[] => [
  ink(
    round
      ? `M${x - w} 92V${top + w}a${w} ${w} 0 0 1 ${2 * w} 0V92z`
      : `M${x - w} 92V${top}h${2 * w}V92z`,
    fill,
    EDGE,
  ),
  dot(x + w * 0.45, 80, 1.7, '#ffe08a'),
];

type Draw = (look: HouseLook) => Ink[];
/** Every house from the front in a box of 100 × 100. No two roofs have the same outline. */
const HOUSES: Readonly<Record<Villager, Draw>> = {
  // A broad log house with a red gable and a chimney.
  bear: (c) => [
    ink('M70 18h11v22H70z', '#b9836a', EDGE),
    ink('M17 48h66v44H17z', c.wall, EDGE),
    ink('M8 53L50 14L92 53L84 60L50 29L16 60z', c.roof, EDGE),
    ink('M20 50L50 23L80 50', undefined, c.shade, 2.5),
    ...door(50, 11, 58, c.door),
    ...window(28, 71),
    ...window(72, 71),
    ...SIGNS.bear(50, 45),
  ],
  // A low round burrow under a thick grass roof, with two long ears on top.
  rabbit: (c) => [
    ink('M34 30Q28 6 36 4Q44 6 44 28zM56 28Q56 6 64 4Q72 6 66 30z', '#fff', EDGE),
    ink('M37 24Q34 11 37 10Q40 12 40 24zM60 24Q60 12 63 10Q66 11 63 24z', '#ffb3c6'),
    ink('M22 56h56v36H22z', c.wall, EDGE),
    ink(
      'M8 64Q10 24 50 24T92 64Q84 70 77 64Q70 71 63 64Q56 71 50 64Q43 71 36 64Q29 71 22 64Q15 70 8 64z',
      c.roof,
      EDGE,
    ),
    ink('M22 46q3-6 7-9M40 40q3-4 7-5M60 38q6 2 9 6M74 52q3 2 4 6', undefined, c.shade, 2.6),
    ...door(50, 11, 66, c.door),
    ...window(31, 78, 5),
    ...window(69, 78, 5),
    ...SIGNS.rabbit(50, 50),
  ],
  // A steep blue tent of a house, all roof.
  fox: (c) => [
    ink('M50 6L90 92H10z', c.roof, EDGE),
    ink('M50 24L77 92H23z', c.wall, EDGE),
    ink('M50 6L90 92M50 6L10 92', undefined, c.shade, 3),
    ...window(50, 45, 7),
    ...door(50, 10, 66, c.door, false),
    ...SIGNS.fox(49, 58),
  ],
  // A crooked little house under a slanting wedge of cheese.
  mouse: (c) => [
    ink('M24 50h52v42H24z', c.wall, EDGE),
    ink('M12 56V46L82 14Q92 32 90 56z', c.roof, EDGE),
    dot(36, 47, 4.5, c.shade),
    dot(56, 39, 6, c.shade),
    dot(74, 48, 4.5, c.shade),
    dot(77, 29, 3.5, c.shade),
    ...door(40, 9, 67, c.door),
    ...window(63, 74),
    ...SIGNS.mouse(62, 60),
  ],
  // A slim tower with a tall pointed hat.
  owl: (c) => [
    ink('M30 40h40l4 52H26z', c.wall, EDGE),
    ink('M50 2L80 44Q50 54 20 44z', c.roof, EDGE),
    ink('M50 2Q46 26 41 47M50 2Q55 26 60 47', undefined, c.shade, 2.2),
    dot(42, 58, 6, GLASS, EDGE),
    dot(58, 58, 6, GLASS, EDGE),
    dot(42, 58, 2.2, EDGE),
    dot(58, 58, 2.2, EDGE),
    ...door(50, 8, 72, c.door),
    ...SIGNS.owl(50, 30),
  ],
  // A boat turned upside down.
  frog: (c) => [
    ink('M18 56h64v36H18z', c.wall, EDGE),
    ink('M4 40Q14 24 50 22T96 40Q92 60 84 62H16Q8 60 4 40z', c.roof, EDGE),
    ink('M8 47Q50 38 92 47M13 56Q50 49 87 56', undefined, c.shade, 2.5),
    ink('M50 22V6l18 7l-18 6', '#fff', EDGE),
    ...door(33, 9, 66, c.door),
    dot(64, 76, 8, '#bfe8f7', EDGE, 3.5),
    ...SIGNS.frog(50, 66),
  ],
  // A mushroom: a fat stalk under a cap with white dots.
  hedgehog: (c) => [
    ink('M30 54q4 18-2 38h44q-6-20-2-38z', c.wall, EDGE),
    ink('M6 58Q8 14 50 12T94 58Q74 68 50 68T6 58z', c.roof, EDGE),
    oval(30, 36, 8, 7, '#fff'),
    oval(56, 26, 7, 5.5, '#fff'),
    oval(75, 44, 8, 7, '#fff'),
    oval(47, 48, 6, 5, '#fff'),
    oval(16, 53, 4, 4, '#fff'),
    ...door(50, 9, 70, c.door),
    ...SIGNS.hedgehog(66, 76),
  ],
  // A tall front with steps, like an old town house.
  squirrel: (c) => [
    ink('M22 92V46h8V35h8V24h8V13h8v11h8v11h8v11h8V92z', c.wall, EDGE),
    ink(
      'M18 46h12V35h8V24h8V13h8v11h8v11h8v11h12v-7h-7V28h-8V17h-8V5H41v12h-8v11h-8v11h-7z',
      c.roof,
      EDGE,
    ),
    ...window(37, 60),
    ...window(63, 60),
    ...door(50, 9, 70, c.door, false),
    ...SIGNS.squirrel(50, 38),
  ],
};
export const houseArt = (who: Villager): readonly Ink[] => HOUSES[who](HOUSE_LOOKS[who]);

/** The post office: red, with a horn on its front and the landing pad's flag. */
export const OFFICE_ART: readonly Ink[] = [
  ink('M12 42h76v50H12z', '#fff4dc', EDGE),
  ink('M6 46L20 18h60l14 28z', '#c8202f', EDGE),
  ink('M50 18V2l20 6l-20 7', '#ffd23f', EDGE),
  ink('M14 38h72M18 29h64', undefined, '#8f1220', 2.5),
  ...door(29, 10, 60, '#c8202f'),
  ink('M50 58h32v22H50z', '#fff', EDGE),
  ink('M50 58l16 13l16-13', undefined, EDGE),
];

// ---- The villagers' faces, for the stamps and the thank-you ----------------------------------------

/** Each face sits in a box of 60 × 60 around its middle. */
const FACES: Readonly<Record<Villager, readonly Ink[]>> = {
  bear: [
    dot(-17, -15, 9, '#9a6238', EDGE),
    dot(17, -15, 9, '#9a6238', EDGE),
    dot(-17, -15, 4, '#e2b083'),
    dot(17, -15, 4, '#e2b083'),
    oval(0, 2, 24, 22, '#9a6238', EDGE),
    oval(0, 10, 12, 9, '#e8c39c'),
    oval(0, 5, 5, 3.5, EDGE),
    ink('M0 8v4M-5 13q5 4 10 0', undefined, EDGE, 2),
    dot(-10, -4, 2.8, EDGE),
    dot(10, -4, 2.8, EDGE),
  ],
  rabbit: [
    ink('M-15-12Q-20-32-11-33Q-3-31-4-14zM4-14Q3-31 11-33Q20-32 15-12z', '#f4efe9', EDGE),
    ink('M-11-15Q-14-28-10-28Q-6-27-7-16zM7-16Q6-27 10-28Q14-28 11-15z', '#ffb3c6'),
    oval(0, 5, 21, 20, '#f4efe9', EDGE),
    ink('M-3 7h6l-3 4z', '#f0789a'),
    ink('M0 11v3M-5 15q5 3 5-1q0 4 5 1', undefined, EDGE, 1.8),
    dot(-9, 0, 2.8, EDGE),
    dot(9, 0, 2.8, EDGE),
    dot(-14, 9, 3.2, '#ffc7d3'),
    dot(14, 9, 3.2, '#ffc7d3'),
  ],
  fox: [
    ink('M-24-24L-6-14L-22 2zM24-24L6-14L22 2z', '#ee7a2e', EDGE),
    ink('M-23-6Q-10-17 0-16Q10-17 23-6Q22 12 0 25Q-22 12-23-6z', '#ee7a2e', EDGE),
    ink('M-22 2Q-8 0 0 14Q8 0 22 2Q18 14 0 24Q-18 14-22 2z', '#fff5e8'),
    dot(0, 17, 3.5, EDGE),
    dot(-10, -3, 2.8, EDGE),
    dot(10, -3, 2.8, EDGE),
  ],
  mouse: [
    dot(-19, -13, 12, '#b9b3c0', EDGE),
    dot(19, -13, 12, '#b9b3c0', EDGE),
    dot(-19, -13, 7, '#ffc3d2'),
    dot(19, -13, 7, '#ffc3d2'),
    ink('M-18-4Q-14-16 0-16T18-4Q18 12 0 23Q-18 12-18-4z', '#cdc7d3', EDGE),
    dot(0, 18, 3.6, '#ef6f93', EDGE, 1.5),
    dot(-8, 1, 2.8, EDGE),
    dot(8, 1, 2.8, EDGE),
    ink('M-8 13l-14-2M-8 16l-13 4M8 13l14-2M8 16l13 4', undefined, EDGE, 1.3),
  ],
  owl: [
    ink('M-23-25Q-12-20 0-20Q12-20 23-25Q26 6 18 18Q0 30-18 18Q-26 6-23-25z', '#9a77c9', EDGE),
    dot(-9.5, -5, 10, '#fff8e4', EDGE),
    dot(9.5, -5, 10, '#fff8e4', EDGE),
    dot(-8, -5, 4, EDGE),
    dot(8, -5, 4, EDGE),
    ink('M-4 3h8l-4 8z', '#ffb52e', EDGE, 1.6),
    ink('M-10 15q3 3 5 0q3 3 5 0q3 3 5 0q3 3 5 0', undefined, '#e7dbf7', 2),
  ],
  frog: [
    dot(-13, -15, 9, '#6cc04a', EDGE),
    dot(13, -15, 9, '#6cc04a', EDGE),
    oval(0, 5, 25, 18, '#6cc04a', EDGE),
    dot(-13, -15, 5, '#fff'),
    dot(13, -15, 5, '#fff'),
    dot(-13, -15, 2.6, EDGE),
    dot(13, -15, 2.6, EDGE),
    ink('M-15 8Q0 20 15 8', undefined, EDGE, 2.4),
    dot(-19, 6, 3, '#f7a0b4'),
    dot(19, 6, 3, '#f7a0b4'),
  ],
  hedgehog: [
    ink(
      'M-26 8l-5-6l6-3l-4-8l8-1l-1-9l8 2l2-8l7 5l5-7l5 7l7-5l2 8l8-2l-1 9l8 1l-4 8l6 3l-5 6Q24 22 0 23T-26 8z',
      '#7a4f33',
      EDGE,
    ),
    oval(0, 8, 17, 14, '#f0cfa4', EDGE),
    dot(0, 10, 3.6, EDGE),
    dot(-7, 3, 2.6, EDGE),
    dot(7, 3, 2.6, EDGE),
    ink('M-5 16q5 3 10 0', undefined, EDGE, 2),
  ],
  squirrel: [
    ink('M-19-10L-21-31L-5-17zM19-10L21-31L5-17z', '#b8552b', EDGE),
    ink('M-21-2Q-18-19 0-19T21-2Q20 20 0 23Q-20 20-21-2z', '#b8552b', EDGE),
    oval(0, 12, 12, 9, '#fbe2c6'),
    ink('M-3 7h6l-3 4z', EDGE),
    ink('M-2.5 14h5v5h-5z', '#fff', EDGE, 1.3),
    dot(-9, -1, 2.8, EDGE),
    dot(9, -1, 2.8, EDGE),
  ],
};
export const faceArt = (who: Villager): readonly Ink[] => FACES[who];

// ---- The dragon from above ------------------------------------------------------------------------------

/** Flying away from the child (up); a scene turns it. In a box of 100 × 100 around its middle. */
export const DRAGON_WINGS: readonly Ink[] = [
  ink('M-8-6Q-30-32-46-16Q-40-10-42 2Q-32-4-30 8Q-22 0-8 10z', '#ffb84d', EDGE),
  ink('M8-6Q30-32 46-16Q40-10 42 2Q32-4 30 8Q22 0 8 10z', '#ffb84d', EDGE),
  ink(
    'M-10-2Q-26-18-42-12M-10 4Q-22-4-30 4M10-2Q26-18 42-12M10 4Q22-4 30 4',
    undefined,
    '#d98316',
    2,
  ),
];
export const DRAGON_BODY: readonly Ink[] = [
  ink('M-4 18Q-8 34 2 46Q4 36 6 18z', '#22a39a', EDGE),
  ink('M2 46l-8 0l6 8l8-5z', '#ffb84d', EDGE, 2),
  oval(0, 6, 12, 17, '#2cc0b3', EDGE),
  oval(0, -24, 13, 14, '#2cc0b3', EDGE),
  ink('M-6-34q6-9 12 0z', '#2cc0b3', EDGE, 2),
  dot(-9, -29, 3.6, '#fff', EDGE, 1.6),
  dot(9, -29, 3.6, '#fff', EDGE, 1.6),
  ink('M-10-17l-5 7M10-17l5 7', undefined, '#ffe9b0', 4.5),
  // The postman's cap, and the satchel on its back.
  oval(0, -20, 9.5, 8, '#26408f', EDGE),
  ink('M-8-25Q0-34 8-25Q0-28-8-25z', '#ffd23f', EDGE, 1.6),
  ink('M-8 2h16v13H-8z', '#a8642f', EDGE, 2),
  ink('M-8 2l8 7l8-7', undefined, EDGE, 1.8),
];
