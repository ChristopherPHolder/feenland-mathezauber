import { INK, mix, oval, star, WHITE } from './paint';
import type {
  AvatarCape,
  AvatarDragon,
  AvatarGlasses,
  AvatarHair,
  AvatarHat,
  AvatarSpec,
  AvatarTop,
  AvatarWings,
} from './spec';

/**
 * The flat storybook portrait of a player's avatar: the child from the shoulders up in a 100 ×
 * 100 box, with the fairy's wings behind them or the rider's baby dragon beside them. Every
 * part is a list of plain path shapes in the avatar's own colours; shades and outlines are
 * mixed from them here, so any colour works.
 */

/** A path with its paint; `both` also draws it mirrored across the vertical line x = `both`. */
interface Shape {
  readonly d: string;
  readonly fill?: string;
  readonly stroke?: string;
  /** Stroke width in viewBox units; 1.4 when there is a stroke. */
  readonly width?: number;
  readonly opacity?: number;
  readonly both?: number;
}

/** A shape as the template draws it. */
export interface Drawn {
  readonly d: string;
  readonly fill: string;
  readonly stroke: string | null;
  readonly width: number | null;
  readonly opacity: number | null;
  readonly transform: string | null;
}

/** The portrait: the child (and what is behind and beside them), then the hat on top. */
export interface Portrait {
  readonly figure: readonly Drawn[];
  readonly hat: readonly Drawn[];
  /** How far down the hat is moved (up, when negative) to sit on a high hairdo. */
  readonly hatLift: number;
  /** The highest point drawn (hair or hat), so a tall one zooms the portrait out to fit. */
  readonly top: number;
}

export type PortraitMood = 'idle' | 'cheer';

/** Eye whites, shines and petals: a warm white. */
const PAPER = '#fffefb';
const PUPIL = '#1f1d40';
const MOUTH = '#a5304f';
const TONGUE = '#ff8fa3';
const BLUSH = '#ff8fae';
const GOLD = '#ffc53d';
const GOLD_LINE = '#a86f00';
const LEAF = '#5cae58';
const LEATHER = '#7a4a2b';
/** The mid line of the face, which `both` shapes on the child mirror across. */
const MID = 50;

interface Colours {
  readonly skin: string;
  readonly skinShade: string;
  readonly skinLine: string;
  readonly hair: string;
  readonly hairLight: string;
  readonly hairLine: string;
  readonly eyes: string;
  readonly top: string;
  readonly topShade: string;
  readonly topLight: string;
  readonly topLine: string;
  readonly cape: string;
  readonly capeShade: string;
  readonly capeLine: string;
  readonly wing: string;
  readonly wingLight: string;
  readonly wingLine: string;
  readonly dragon: string;
  readonly dragonBelly: string;
  readonly dragonLine: string;
}

function coloursOf(spec: AvatarSpec): Colours {
  const own = (colour: string) => mix(colour, colour, 0);
  const skin = own(spec.skin);
  const hair = own(spec.hairColour);
  const top = own(spec.topColour);
  const cape = own(spec.capeColour);
  const wing = own(spec.wingColour);
  const dragon = own(spec.dragonColour);
  return {
    skin,
    skinShade: mix(skin, '#c0605a', 0.22),
    skinLine: mix(skin, '#5a2a1c', 0.45),
    hair,
    hairLight: mix(hair, WHITE, 0.35),
    hairLine: mix(hair, INK, 0.5),
    eyes: own(spec.eyes),
    top,
    topShade: mix(top, INK, 0.22),
    topLight: mix(top, WHITE, 0.35),
    topLine: mix(top, INK, 0.55),
    cape,
    capeShade: mix(cape, INK, 0.25),
    capeLine: mix(cape, INK, 0.55),
    wing,
    wingLight: mix(wing, WHITE, 0.5),
    wingLine: mix(wing, INK, 0.3),
    dragon,
    dragonBelly: mix(dragon, '#fff8e8', 0.7),
    dragonLine: mix(dragon, INK, 0.55),
  };
}

function drawAll(shapes: readonly Shape[]): Drawn[] {
  return shapes.flatMap((shape) => {
    const drawn: Drawn = {
      d: shape.d,
      fill: shape.fill ?? 'none',
      stroke: shape.stroke ?? null,
      width: shape.stroke ? (shape.width ?? 1.4) : null,
      opacity: shape.opacity ?? null,
      transform: null,
    };
    return shape.both === undefined
      ? [drawn]
      : [drawn, { ...drawn, transform: `matrix(-1 0 0 1 ${shape.both * 2} 0)` }];
  });
}

// --- Behind the child: wings, the cape ------------------------------------------------------

function wings(kind: AvatarWings, c: Colours): Shape[] {
  const wing = { fill: c.wingLight, stroke: c.wingLine, width: 1.2, opacity: 0.85, both: MID };
  const vein = { stroke: c.wing, width: 0.8, both: MID };
  const shine = { fill: PAPER, opacity: 0.7, both: MID };
  switch (kind) {
    case 'butterfly':
      return [
        { d: 'M42 78C32 62 14 50 7 55C0 60 4 73 15 78C23 82 33 82 42 80z', ...wing },
        { d: 'M42 83C32 85 19 91 17 99C16 104 24 105 31 100C36 96 39 89 42 85z', ...wing },
        { d: 'M40 79Q26 70 12 59M39 84Q28 89 21 98', ...vein },
        { d: oval(14, 64, 3.4, 2, -30), ...shine },
        { d: oval(26, 94, 2, 1.3, -40), ...shine },
      ];
    case 'dragonfly':
      return [
        { d: oval(24, 66, 19, 4.8, 32), ...wing },
        { d: oval(25, 85, 17, 4.2, -12), ...wing },
        { d: 'M41 77L9 57M41 82L9 89', ...vein },
        { d: oval(15, 61, 2.6, 1.2, 32), ...shine },
      ];
    case 'leaf':
      return [
        { d: 'M42 80C34 70 18 60 5 58C9 72 24 84 42 82z', ...wing },
        { d: 'M42 85C30 86 18 92 12 100C26 102 36 96 42 87z', ...wing },
        { d: 'M41 81Q24 70 8 60M24 71L22 64M31 76L31 69M41 86Q28 92 15 99M30 90L28 96', ...vein },
      ];
    case 'petal':
      return [
        { d: oval(28, 70, 17, 7, 40), ...wing },
        { d: oval(25, 85, 15, 6.5, 0), ...wing },
        { d: oval(30, 95, 13, 5.5, -37), ...wing },
        { d: 'M40 81Q28 71 17 61M40 84L12 85', ...vein },
        { d: oval(18, 63, 2.4, 1.4, 40), ...shine },
      ];
  }
}

function capeBehind(cape: AvatarCape, c: Colours): Shape[] {
  if (cape === 'none') return [];
  const edge =
    cape === 'leafCape'
      ? 'M15 101C15 92 19 84 26 78L22 76L30 74L28 71L37 72L40 70L60 70L63 72L72 71L70 74L78 76L74 78C81 84 85 92 85 101z'
      : 'M15 101C16 86 26 76 39 72L61 72C74 76 84 86 85 101z';
  return [{ d: edge, fill: c.capeShade, stroke: c.capeLine, width: 1.4 }];
}

// --- The baby dragon beside a rider ---------------------------------------------------------

/** Each dragon family's accent (horns and crest), as on the 3D baby dragon. */
const DRAGON_ACCENTS: Readonly<Record<AvatarDragon, string>> = {
  fire: '#ffd43f',
  water: '#1d6fb3',
  leaf: '#2f7d3a',
  star: '#ffd43f',
  cloud: '#d6e6f8',
  rainbow: '#7a51b0',
};
const RAINBOW = ['#e5484d', '#ffc53d', '#46a758', '#3e63dd'];

/** The crest on top of the baby dragon's head, by family. */
function crest(family: AvatarDragon, accent: string, line: string): Shape[] {
  switch (family) {
    case 'star':
      return [{ d: star(84, 61, 4.4), fill: accent, stroke: line, width: 0.9 }];
    case 'cloud':
      return [
        { d: oval(80.5, 63, 3) + oval(84, 61, 3.6) + oval(87.5, 63, 3), fill: accent },
        { d: oval(84, 61, 3.6), stroke: line, width: 0.7 },
      ];
    case 'water':
      return [
        {
          d: 'M79 64C80 58 86 56 90 59C87 59 86 61 88 64z',
          fill: accent,
          stroke: line,
          width: 0.9,
        },
      ];
    case 'leaf':
      return [
        { d: oval(84, 60.5, 4.8, 2.2, -60), fill: accent, stroke: line, width: 0.9 },
        { d: 'M86 56.5L82 64.5', stroke: line, width: 0.6 },
      ];
    case 'fire':
    case 'rainbow':
      return [-1, 0, 1].map((at, index) => ({
        d: `M${81 + at * 3.2} 64.5L${84 + at * 3.4} ${57 + Math.abs(at) * 2}L${87 + at * 3.2} 64.5z`,
        fill: family === 'rainbow' ? RAINBOW[index]! : accent,
        stroke: line,
        width: 0.8,
      }));
  }
}

/** A round baby dragon sitting beside the child's shoulder, looking out of the portrait. */
function babyDragon(spec: AvatarSpec, c: Colours): Shape[] {
  const accent = DRAGON_ACCENTS[spec.dragon] ?? DRAGON_ACCENTS.fire;
  const line = c.dragonLine;
  const body = { fill: c.dragon, stroke: line, width: 1.3 };
  return [
    // Little wings behind the body, mirrored across the dragon's middle (x = 84).
    { d: 'M76 88C70 80 65 82 66 89C68 88 70 89 72 92C73 90 75 90 77 91z', ...body, both: 84 },
    { d: oval(84, 94, 10, 9), ...body },
    { d: oval(84, 96, 6, 6), fill: c.dragonBelly },
    { d: 'M81 93.5L87 93.5M81 97L87 97', stroke: mix(c.dragonBelly, INK, 0.2), width: 0.7 },
    { d: oval(77.5, 92, 2.6, 3.4, 20), ...body, both: 84 },
    ...crest(spec.dragon, accent, line),
    { d: 'M77 67L74.5 58.5L80.5 64.5z', fill: accent, stroke: line, width: 0.9, both: 84 },
    { d: oval(84, 72, 11, 9.5), ...body },
    { d: oval(84, 77.5, 6.4, 4.2), fill: c.dragonBelly, stroke: line, width: 0.8 },
    { d: oval(82.2, 76.8, 0.7, 0.5) + oval(85.8, 76.8, 0.7, 0.5), fill: line },
    { d: 'M81.5 79.4Q84 81 86.5 79.4', stroke: line, width: 0.8 },
    { d: oval(79.4, 70, 2.8, 3.2), fill: PAPER, both: 84 },
    { d: oval(79.8, 70.6, 1.7, 2.2), fill: PUPIL, both: 84 },
    { d: oval(79.2, 69.4, 0.6) + oval(87.6, 69.4, 0.6), fill: PAPER },
    { d: oval(77.4, 75, 1.8, 1.1), fill: BLUSH, opacity: 0.5, both: 84 },
  ];
}

// --- Hair ------------------------------------------------------------------------------------

interface Hairdo {
  /** Behind the head. */
  readonly back: Shape[];
  /** Over the forehead and in front of the shoulders. */
  readonly front: Shape[];
  /** The top of the hair. */
  readonly top: number;
}

/** The top of the head, behind it, peeking out as a rim of hair. */
const CAP = 'M31 50C29 34 38 26.5 50 26.5C62 26.5 71 34 69 50z';
const SWEPT_FRINGE =
  'M33.2 47C31 35 39 28.5 50 28.5C61 28.5 69 35 66.8 47C65 42 62 39 58 36.5C55 41 49 43 42 42C44 40 45 38 45 36C41 40 37 43 33.2 47z';
const SHORT_FRINGE =
  'M33.4 45C32.5 34 40 28.5 50 28.5C60 28.5 67.5 34 66.6 43C63 39.5 58 38 52 39C46 37 40 39 33.4 45z';
const BLUNT_FRINGE =
  'M33.2 46C32 34 40 28.5 50 28.5C60 28.5 68 34 66.8 46C66 42.5 64 41 62 41L38 41C36 41 34 42.5 33.2 46z';
const SPIKY_FRINGE =
  'M33 46C32 36 38 30.5 50 30.5C62 30.5 68 36 67 46L63.5 39.5L59.5 42.5L56 37.5L51.5 41.5L47 37.5L42.5 42L38.5 39z';

/** Little round curls, for curly hair and an afro. */
function curls(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  r: number,
  from: number,
  to: number,
  step: number,
): string {
  let d = '';
  for (let angle = from; angle <= to; angle += step) {
    const turn = (angle * Math.PI) / 180;
    d += oval(cx + rx * Math.cos(turn), cy + ry * Math.sin(turn), r);
  }
  return d;
}

/** A hairline of curls along the forehead. */
function curlyFringe(r: number): string {
  return [36, 41.5, 47, 53, 58.5, 64]
    .map((x) => oval(x, 35 + ((x - 50) / 14) ** 2 * 6, r))
    .join('');
}

function hairdo(style: AvatarHair, c: Colours): Hairdo {
  const hair = { fill: c.hair, stroke: c.hairLine, width: 1.3 };
  const tie = { fill: '#ff6fa8', stroke: '#b8326f', width: 0.8 };
  const shine = { d: 'M40 32.5Q45 30 52 30.5', stroke: c.hairLight, width: 1.3 };
  const fringe = [{ d: SWEPT_FRINGE, ...hair }, shine];
  switch (style) {
    case 'long':
      return {
        back: [
          {
            d: 'M50 26C30 26 23 41 26 57C27 67 24 76 25 88C31 91 38 89 41 86L59 86C62 89 69 91 75 88C76 76 73 67 74 57C77 41 70 26 50 26z',
            ...hair,
          },
        ],
        front: [
          ...fringe,
          {
            d: 'M34.5 42C30 50 33 57 30.5 64C28 70 31.5 76 29.5 82C33 83 36 79 36 74C36 68 38 60 37 51z',
            ...hair,
            both: MID,
          },
          { d: 'M32 60Q31 68 30.5 75', stroke: c.hairLight, width: 1, both: MID },
        ],
        top: 26,
      };
    case 'ponytail':
      return {
        back: [
          { d: CAP, ...hair },
          {
            d: 'M63 33C77 30 85 44 81 58C79 68 84 77 80 86C75 80 71 72 71 60C71 50 69 42 64 38z',
            ...hair,
          },
          { d: oval(65.5, 35.5, 3, 3.4, 30), ...tie },
        ],
        front: fringe,
        top: 26.5,
      };
    case 'pigtails':
      return {
        back: [
          { d: CAP, ...hair },
          {
            d: 'M33 45C22 44 17 56 19 68C20 76 25 81 28 77C26 70 29 62 33 55z',
            ...hair,
            both: MID,
          },
          { d: oval(31.5, 47, 2.6, 3), ...tie, both: MID },
        ],
        front: fringe,
        top: 26.5,
      };
    case 'buns':
      return {
        back: [
          { d: CAP, ...hair },
          { d: oval(36, 31, 7.6), ...hair, both: MID },
          { d: 'M32.5 30Q36 26.5 39.5 30.5', stroke: c.hairLight, width: 1.1, both: MID },
        ],
        front: fringe,
        top: 23.4,
      };
    case 'braid':
      return {
        back: [{ d: CAP, ...hair }],
        front: [
          ...fringe,
          ...[0, 1, 2, 3, 4, 5].map((at) => ({
            d: oval(65.5 + at * 1.1, 64 + at * 5.2, 3.6, 3.1, at % 2 ? 25 : -25),
            ...hair,
          })),
          { d: 'M70 94.5L68.5 100L71.5 99L74.5 100L73 94.5z', ...hair },
          { d: oval(71.5, 94, 2.4, 1.6), ...tie },
        ],
        top: 26.5,
      };
    case 'bob':
      return {
        back: [
          {
            d: 'M50 27C31 27 25.5 40 26.5 54C27 61 27.5 66 30 69L70 69C72.5 66 73 61 73.5 54C74.5 40 69 27 50 27z',
            ...hair,
          },
        ],
        front: [
          { d: BLUNT_FRINGE, ...hair },
          { d: 'M34 42C31 50 31 60 31.5 68L37 68C35.5 60 35.5 50 37 44z', ...hair, both: MID },
          shine,
        ],
        top: 27,
      };
    case 'curly':
      return {
        back: [
          { d: CAP, ...hair },
          { d: curls(50, 46, 18.5, 19, 6.5, 150, 390, 20), ...hair },
          { d: oval(31, 64, 5.5) + oval(32.5, 71, 5), ...hair, both: MID },
        ],
        front: [{ d: curlyFringe(4.4), ...hair }],
        top: 20.5,
      };
    case 'afro':
      return {
        back: [
          { d: oval(50, 42, 24, 22), ...hair },
          { d: curls(50, 42, 23, 21, 7, 0, 330, 30), ...hair },
          { d: oval(50, 42, 24, 22), fill: c.hair },
        ],
        front: [{ d: curlyFringe(4.8), ...hair }],
        top: 14,
      };
    case 'short':
      return {
        back: [{ d: oval(50, 45, 18.2, 18), ...hair }],
        front: [
          { d: SHORT_FRINGE, ...hair },
          { d: 'M33.6 44L33.8 52L36 50L36.5 43z', ...hair, both: MID },
          shine,
        ],
        top: 27,
      };
    case 'spiky':
      return {
        back: [
          { d: CAP, ...hair },
          {
            d: 'M31.5 46L29 33L36 35.5L36 24L43 30L47.5 19.5L52.5 28.5L59.5 21L61.5 31L69 28L68 37L71 42z',
            ...hair,
          },
        ],
        front: [{ d: SPIKY_FRINGE, ...hair }],
        top: 19.5,
      };
  }
}

/** How far up a hat sits on a hairdo that is higher than the head. */
const HAT_LIFT: Readonly<Partial<Record<AvatarHair, number>>> = {
  afro: -8,
  curly: -3,
  spiky: -4,
};

// --- The clothes on the shoulders -------------------------------------------------------------

const SHOULDERS = 'M21 101C21 87 31 77 43 75L57 75C69 77 79 87 79 101z';

function top(kind: AvatarTop, c: Colours): Shape[] {
  const cloth = { fill: c.top, stroke: c.topLine, width: 1.4 };
  const seam = { stroke: c.topShade, width: 1.1 };
  const skin = { fill: c.skin, stroke: c.topLine, width: 1.1 };
  switch (kind) {
    case 'dress':
      return [
        { d: SHOULDERS, ...cloth },
        { d: 'M42.5 75.3Q50 85 57.5 75.3z', ...skin },
        {
          d: oval(28.5, 86, 7.5, 6.5, -20),
          fill: c.topLight,
          stroke: c.topLine,
          width: 1.2,
          both: MID,
        },
        { d: 'M24 92Q28 89 33 91', ...seam, both: MID },
        ...[0, 72, 144, 216, 288].map((turn) => {
          const angle = ((turn - 90) * Math.PI) / 180;
          return {
            d: oval(50 + 2.2 * Math.cos(angle), 86.5 + 2.2 * Math.sin(angle), 1.7, 1.2, turn - 90),
            fill: PAPER,
            stroke: '#d9c9b8',
            width: 0.5,
          };
        }),
        { d: oval(50, 86.5, 1.2), fill: GOLD },
      ];
    case 'leaves':
      return [
        { d: SHOULDERS, ...cloth },
        { d: 'M43 75.3L50 83L57 75.3z', ...skin },
        // Leaves round the neckline, pointing down, and a few on the chest.
        ...[-12, -6, 6, 12].map((dx) => ({
          d: oval(50 + dx, 79 + Math.abs(dx) * 0.15, 4.2, 2, dx < 0 ? 60 : -60),
          fill: c.topLight,
          stroke: c.topLine,
          width: 0.9,
        })),
        { d: 'M30 90Q33 87 36 89M64 89Q67 87 70 90M40 96Q44 93 47 96M53 96Q56 93 60 96', ...seam },
      ];
    case 'vest': {
      const shirt = '#f3ead8';
      return [
        { d: SHOULDERS, fill: shirt, stroke: mix(shirt, INK, 0.5), width: 1.4 },
        { d: 'M44 75L50 81L56 75', stroke: mix(shirt, INK, 0.4), width: 1.1 },
        { d: 'M21 101C21 87 31 78 41 76L46.5 86L47 101z', ...cloth, both: MID },
        { d: 'M41 76L46.5 86', stroke: c.topLight, width: 1, both: MID },
        { d: oval(45, 92, 1) + oval(45, 97, 1), fill: GOLD, stroke: GOLD_LINE, width: 0.5 },
      ];
    }
    case 'tunic':
      return [
        { d: SHOULDERS, ...cloth },
        { d: 'M44 75.3L50 85L56 75.3z', ...skin },
        { d: 'M23 95Q50 99.5 77 95', stroke: c.topShade, width: 2.6 },
      ];
    case 'tee':
      return [
        { d: SHOULDERS, ...cloth },
        { d: 'M43.5 75.4Q50 80.5 56.5 75.4', stroke: c.topShade, width: 2.2 },
        { d: 'M31.5 83Q33.5 91 32.5 101', ...seam, both: MID },
      ];
    case 'hoodie':
      return [
        { d: SHOULDERS, ...cloth },
        { d: 'M38 101L40 94L60 94L62 101', ...seam },
        { d: 'M46.5 79L45.5 89M53.5 79L54.5 89', stroke: PAPER, width: 1.2 },
        { d: oval(45.5, 89.6, 0.9) + oval(54.5, 89.6, 0.9), fill: c.topLight },
      ];
    case 'jacket':
      return [
        { d: SHOULDERS, ...cloth },
        { d: 'M50 78L50 101', stroke: c.topShade, width: 1.6 },
        {
          d: 'M43 75L38.5 83L47.5 80z',
          fill: c.topLight,
          stroke: c.topLine,
          width: 1.1,
          both: MID,
        },
        { d: 'M31 93L38 93', ...seam, both: MID },
      ];
  }
}

/** A hoodie's hood, behind the neck. */
function hood(c: Colours): Shape {
  return {
    d: 'M34 78C36 70 44 67 50 67C56 67 64 70 66 78C60 76 40 76 34 78z',
    fill: c.topShade,
    stroke: c.topLine,
    width: 1.3,
  };
}

/** The cape's collar on the shoulders, in front: a clasp, or a ring of leaves. */
function capeCollar(cape: AvatarCape, c: Colours): Shape[] {
  if (cape === 'none') return [];
  if (cape === 'cape')
    return [
      {
        d: 'M40 74C35 76 31 79 28 83C34 82 39 80 44 77z',
        fill: c.cape,
        stroke: c.capeLine,
        width: 1.2,
        both: MID,
      },
      { d: 'M44 77L56 77', stroke: GOLD_LINE, width: 0.9 },
      { d: oval(50, 77, 1.9), fill: GOLD, stroke: GOLD_LINE, width: 0.7 },
    ];
  return [
    ...[
      [31, 81, -30],
      [37, 77, -15],
    ].map(([x, y, turn]) => ({
      d: oval(x!, y!, 5, 2.4, turn),
      fill: c.cape,
      stroke: c.capeLine,
      width: 1,
      both: MID,
    })),
    { d: 'M27 82.5L35 79.5M33 78L41 76', stroke: c.capeLine, width: 0.6, both: MID },
  ];
}

/** A rider's gear: a satchel strap across the chest with a buckle. */
function gear(): Shape[] {
  return [
    { d: 'M33 79L63 101', stroke: LEATHER, width: 3.2 },
    { d: 'M33 79L63 101', stroke: mix(LEATHER, WHITE, 0.25), width: 1 },
    { d: 'M44.5 85.5L48.5 85.5L48.5 89.5L44.5 89.5z', fill: 'none', stroke: GOLD, width: 1 },
  ];
}

// --- The head --------------------------------------------------------------------------------

function ears(pointed: boolean, c: Colours): Shape[] {
  const skin = { fill: c.skin, stroke: c.skinLine, width: 1.2, both: MID };
  return pointed
    ? [
        { d: 'M35 46C31 44.5 27.5 41 25 37C25.5 43.5 28 51 34 55z', ...skin },
        { d: 'M32.5 48Q29.5 45.5 27.5 42', stroke: c.skinShade, width: 1, both: MID },
      ]
    : [
        { d: oval(33.6, 50, 3.2, 4.4), ...skin },
        { d: 'M33.6 48Q32.2 50 33.8 52.4', stroke: c.skinShade, width: 0.9, both: MID },
      ];
}

function eye(cx: number, c: Colours, girl: boolean, brow: string): Shape[] {
  const outward = cx < MID ? -1 : 1;
  const lid = { stroke: PUPIL, width: girl ? 1.4 : 1.1 };
  return [
    { d: oval(cx, 49, 4, 4.6), fill: PAPER },
    { d: oval(cx + 0.3, 49.8, 3.1, 3.6), fill: c.eyes },
    { d: oval(cx + 0.3, 50.2, 1.7, 2), fill: PUPIL },
    { d: oval(cx - 0.9, 48.3, 1.1) + oval(cx + 1.4, 51.4, 0.5), fill: PAPER },
    { d: `M${cx - 4.4} 47.6Q${cx} 43.4 ${cx + 4.4} 47.6`, ...lid },
    ...(girl
      ? [
          {
            d: `M${cx + outward * 4.3} 47.4L${cx + outward * 6.2} 45.8M${cx + outward * 3.4} 46L${cx + outward * 4.8} 44`,
            ...lid,
            width: 1,
          },
        ]
      : []),
    { d: `M${cx - 4} 41.4Q${cx} 39.2 ${cx + 4} 41.4`, stroke: brow, width: girl ? 1.2 : 1.6 },
  ];
}

function glasses(kind: AvatarGlasses): Shape[] {
  const frame = { fill: PAPER, opacity: 0.25 };
  const rim = '#3a2f5b';
  const line = { stroke: rim, width: 1.3 };
  switch (kind) {
    case 'none':
      return [];
    case 'round':
      return [
        { d: oval(43, 49.5, 5.6), ...frame, both: MID },
        { d: oval(43, 49.5, 5.6), ...line, both: MID },
        { d: 'M48.6 49Q50 47.8 51.4 49M37.4 48.5L33.6 47.6', ...line },
        { d: 'M62.6 48.5L66.4 47.6', ...line },
      ];
    case 'square':
      return [
        {
          d: 'M37 45.2Q37 44.2 38 44.2L48 44.2Q49 44.2 49 45.2L49 53.6Q49 54.6 48 54.6L38 54.6Q37 54.6 37 53.6z',
          ...frame,
          ...line,
          both: MID,
        },
        { d: 'M49 48.6L51 48.6M37 47.6L33.6 47M63 47.6L66.4 47', ...line },
      ];
    case 'star':
      return [
        { d: star(43, 49.8, 7.4), ...frame, stroke: '#d6409f', width: 1.3, both: MID },
        { d: 'M48.6 48.6L51.4 48.6', stroke: '#d6409f', width: 1.3 },
      ];
  }
}

function face(spec: AvatarSpec, c: Colours, mood: PortraitMood): Shape[] {
  const girl = spec.figure === 'girl';
  const brow = mix(c.hair, INK, 0.35);
  const freckle = mix(c.skin, '#7a3b1c', 0.45);
  return [
    { d: oval(50, 47, 16.8, 17.6), fill: c.skin, stroke: c.skinLine, width: 1.3 },
    { d: oval(38, 56, 3.4, 2.1), fill: BLUSH, opacity: 0.5, both: MID },
    ...eye(43, c, girl, brow),
    ...eye(57, c, girl, brow),
    { d: 'M49 54Q50 55.2 51 54', stroke: c.skinLine, width: 1.1 },
    ...(mood === 'cheer'
      ? [
          { d: 'M44.6 57.8Q50 66.6 55.4 57.8z', fill: MOUTH, stroke: MOUTH, width: 1.1 },
          { d: oval(50, 62.4, 2.6, 1.3), fill: TONGUE },
        ]
      : [{ d: 'M45.5 58.5Q50 62.5 54.5 58.5', stroke: MOUTH, width: 1.4 }]),
    ...(spec.freckles
      ? [
          {
            d:
              oval(37, 54, 0.55) +
              oval(39.4, 55, 0.55) +
              oval(36.4, 56.4, 0.5) +
              oval(38.8, 57.4, 0.5),
            fill: freckle,
            both: MID,
          },
        ]
      : []),
    ...glasses(spec.glasses),
  ];
}

// --- Hats ------------------------------------------------------------------------------------

/** Where the top of each hat is when it sits on the head (before a high hairdo lifts it). */
const HAT_TOPS: Readonly<Record<AvatarHat, number>> = {
  none: 100,
  flower: 25,
  tiara: 22.5,
  crown: 12.5,
  wizard: -3,
  goggles: 29,
  leaf: 14,
  helmet: 22.5,
  cap: 21,
  beanie: 13.4,
  bow: 23,
  star: 25,
};

function flowers(): Shape[] {
  const blooms: readonly [number, number, string][] = [
    [35.5, 38, PAPER],
    [41.5, 32.5, '#ffd1e3'],
    [50, 30, '#fff3a0'],
    [58.5, 32.5, '#ffd1e3'],
    [64.5, 38, PAPER],
  ];
  return [
    { d: 'M33 40Q50 26 67 40', stroke: '#46a758', width: 1.6 },
    ...[38.5, 46, 54, 61.5].map((x) => ({
      d: oval(x, 35.5 - (x === 46 || x === 54 ? 3.6 : 0), 2, 1.1, x < MID ? -30 : 30),
      fill: '#46a758',
    })),
    ...blooms.flatMap(([x, y, petal]): Shape[] => [
      {
        d: [0, 72, 144, 216, 288]
          .map((turn) => {
            const angle = ((turn - 90) * Math.PI) / 180;
            return oval(x + 2.2 * Math.cos(angle), y + 2.2 * Math.sin(angle), 2, 1.4, turn - 90);
          })
          .join(''),
        fill: petal,
        stroke: '#d9a0b8',
        width: 0.5,
      },
      { d: oval(x, y, 1.2), fill: GOLD },
    ]),
  ];
}

function hat(kind: AvatarHat, c: Colours): Shape[] {
  const soft = { fill: c.top, stroke: c.topLine, width: 1.3 };
  const gold = { fill: GOLD, stroke: GOLD_LINE, width: 1 };
  switch (kind) {
    case 'none':
      return [];
    case 'flower':
      return flowers();
    case 'tiara':
      return [
        { d: 'M36 36.5Q50 29 64 36.5', stroke: '#e7b416', width: 2.2 },
        {
          d: 'M43 33.2L45.5 26L48 31.2L50 22.5L52 31.2L54.5 26L57 33.2Q50 30.5 43 33.2z',
          ...gold,
          width: 0.9,
        },
        { d: oval(50, 29.4, 1.7, 2), fill: '#ff6fa8' },
      ];
    case 'crown':
      return [
        { d: 'M35.5 35L33.5 19L42 26L50 14.5L58 26L66.5 19L64.5 35Q50 32 35.5 35z', ...gold },
        { d: 'M35.5 35Q50 32 64.5 35L64.8 31Q50 28 35.2 31z', fill: '#f0a81c' },
        { d: oval(33.5, 19, 1.6) + oval(50, 14.5, 1.8) + oval(66.5, 19, 1.6), fill: '#fff3a0' },
        { d: oval(50, 31.5, 1.8), fill: '#e5484d' },
        { d: oval(42, 32, 1.3), fill: '#3e63dd' },
        { d: oval(58, 32, 1.3), fill: '#46a758' },
      ];
    case 'wizard':
      return [
        { d: 'M32 34Q50 38 68 34L56 3C58 1 61 0 64 2C61 -4 52 -5 51 -1z', ...soft },
        { d: 'M34 30Q50 34 66 30L65 27Q50 31 35 27z', ...gold, width: 0.6 },
        { d: oval(50, 34.5, 23, 4.2), fill: c.topShade, stroke: c.topLine, width: 1.3 },
        { d: star(45.5, 18, 3) + star(55, 11, 2.2), fill: '#ffe27a' },
      ];
    case 'goggles':
      return [
        { d: 'M33 37.5Q50 31 67 37.5', stroke: '#3a2f2a', width: 2.4 },
        { d: oval(43.5, 34, 4.6, 4), fill: '#9fdcff', stroke: '#c9a227', width: 1.6, both: MID },
        { d: 'M48.1 34L51.9 34', stroke: '#c9a227', width: 1.4 },
        { d: oval(42.2, 32.6, 1.3, 0.8, -30), fill: PAPER, opacity: 0.8, both: MID },
      ];
    case 'leaf':
      return [
        {
          d: 'M33 40C33 28 41 22 50 22C59 22 67 28 67 40C60 36 40 36 33 40z',
          fill: LEAF,
          stroke: mix(LEAF, INK, 0.5),
          width: 1.3,
        },
        {
          d: 'M50 22.5L50 37M50 28L44 24.5M50 32L42 28M50 28L56 24.5M50 32L58 28',
          stroke: mix(LEAF, INK, 0.35),
          width: 0.8,
        },
        { d: 'M50 22.5Q50 16 56 14.5', stroke: '#7a4a2b', width: 1.6 },
      ];
    case 'helmet': {
      const leather = { fill: '#8a5a3b', stroke: '#5a3b24', width: 1.3 };
      return [
        {
          d: 'M31 46C30 30 39 22.5 50 22.5C61 22.5 70 30 69 46C66 40 60 37.5 50 37.5C40 37.5 34 40 31 46z',
          ...leather,
        },
        { d: 'M31 44C30 50 31 55 33.5 57L36 55C35 51 35 47 35.5 43z', ...leather, both: MID },
        { d: 'M50 23L50 37', stroke: '#5a3b24', width: 0.9 },
        { d: 'M32 34Q50 29 68 34', stroke: '#3a2f2a', width: 2 },
        {
          d: oval(43.5, 31.5, 4.3, 3.6),
          fill: '#9fdcff',
          stroke: '#c9a227',
          width: 1.4,
          both: MID,
        },
      ];
    }
    case 'cap':
      return [
        { d: 'M32.5 38C32 27 40 22 50 22C60 22 68 27 67.5 38C60 35.5 40 35.5 32.5 38z', ...soft },
        { d: 'M50 22.5Q46 30 46 36.6M50 22.5Q54 30 54 36.6', stroke: c.topShade, width: 0.8 },
        {
          d: 'M32.5 38Q50 34.5 67.5 38Q66 42.5 50 42Q34 42.5 32.5 38z',
          fill: c.topShade,
          stroke: c.topLine,
          width: 1.2,
        },
        { d: oval(50, 22.4, 1.6), fill: c.topShade },
      ];
    case 'beanie':
      return [
        { d: 'M31.5 41C31 26 39 20 50 20C61 20 69 26 68.5 41z', ...soft },
        { d: 'M42 22.5L41 36M50 20.5L50 35M58 22.5L59 36', stroke: c.topShade, width: 0.8 },
        {
          d: 'M31 36Q50 32 69 36L69.4 42Q50 38 30.6 42z',
          fill: c.topLight,
          stroke: c.topLine,
          width: 1.2,
        },
        { d: oval(50, 18, 4.6), fill: c.topLight, stroke: c.topLine, width: 1.2 },
      ];
    case 'bow': {
      const ribbon = { fill: '#ff6fa8', stroke: '#b8326f', width: 1 };
      return [
        { d: 'M62 31C57 22.5 49.5 25 51.5 31C53.5 37 58 35.5 62 31z', ...ribbon },
        { d: 'M62 31C67 22.5 74.5 25 72.5 31C70.5 37 66 35.5 62 31z', ...ribbon },
        { d: oval(62, 31, 2.6, 2.3), ...ribbon },
      ];
    }
    case 'star':
      return [{ d: star(62, 32.5, 7), ...gold }];
  }
}

// --- The whole portrait ------------------------------------------------------------------------

export function portrait(spec: AvatarSpec, mood: PortraitMood): Portrait {
  const c = coloursOf(spec);
  const fairy = spec.kind === 'fairy';
  const hairdoShapes = hairdo(spec.hair, c);
  const lift = HAT_LIFT[spec.hair] ?? 0;
  const figure: Shape[] = [
    ...(fairy ? wings(spec.wings, c) : []),
    ...capeBehind(spec.cape, c),
    ...hairdoShapes.back,
    ...(spec.top === 'hoodie' ? [hood(c)] : []),
    { d: 'M44.5 60L55.5 60L56 77L44 77z', fill: c.skin, stroke: c.skinLine, width: 1.2 },
    { d: 'M44.6 64Q50 68 55.4 64L55.5 61L44.5 61z', fill: c.skinShade, opacity: 0.6 },
    ...top(spec.top, c),
    ...capeCollar(spec.cape, c),
    ...(spec.gear ? gear() : []),
    ...(fairy ? [] : babyDragon(spec, c)),
    ...ears(fairy, c),
    ...face(spec, c, mood),
    ...hairdoShapes.front,
  ];
  return {
    figure: drawAll(figure),
    hat: drawAll(hat(spec.hat, c)),
    hatLift: lift,
    top: Math.min(hairdoShapes.top, HAT_TOPS[spec.hat] + lift),
  };
}
