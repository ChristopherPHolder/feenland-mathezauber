/**
 * The flat pictures of the fair as plain path data: balls, ice creams, disguises, lanterns, the
 * guests, Rosa and the twenty parts of the fair. Each fits a box from -50 to 50 (y down). The
 * buttons, the flat scene and the film all draw the same pieces (`fair-art-view.ts`).
 */
import type { Kit, Word } from './fair-tasks';
import { partOf } from './fair-tasks';
import {
  GUEST_LOOKS,
  GUESTS,
  ICE,
  KINDS,
  LOOKS,
  PART_COLORS,
  type FairPart,
  type Flavor,
  type Guest,
  type Kind,
  type PartId,
} from './fair-things';

export interface Piece {
  readonly d: string;
  readonly fill?: string;
  readonly stroke?: string;
  readonly w?: number;
  readonly t?: string;
  readonly o?: number;
}
export type Art = readonly Piece[];

/** Moves, scales and turns a picture. */
export const at = (art: Art, x: number, y: number, scale = 1, turn = 0): Art =>
  art.map((piece) => ({
    ...piece,
    t: `translate(${x} ${y}) rotate(${turn}) scale(${scale})${piece.t ? ` ${piece.t}` : ''}`,
  }));

const oval = (x: number, y: number, rx: number, ry = rx) =>
  `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
const box = (x: number, y: number, w: number, h: number, r = 0) =>
  r
    ? `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${2 * r - w}q${-r} 0 ${-r} ${-r}v${2 * r - h}q0 ${-r} ${r} ${-r}Z`
    : `M${x} ${y}h${w}v${h}h${-w}Z`;
const fill = (d: string, color: string, more: Partial<Piece> = {}): Piece => ({
  d,
  fill: color,
  ...more,
});
const line = (d: string, color: string, w: number, more: Partial<Piece> = {}): Piece => ({
  d,
  stroke: color,
  w,
  ...more,
});
const outlined = (d: string, color: string, edge: string, w = 3): Piece => ({
  d,
  fill: color,
  stroke: edge,
  w,
});

// ---- Balls and words ---------------------------------------------------------------------------------

export function ballArt(kind: Kind): Art {
  const { color, shade, ink, symbol } = LOOKS[kind];
  return [
    outlined(oval(0, 0, 46), color, shade, 5),
    fill(symbol, ink, { t: 'scale(0.54)' }),
    fill(oval(-19, -29, 10, 5), '#ffffff', { o: 0.75, t: 'rotate(-34 -19 -29)' }),
  ];
}
/** Any ball at all: a quarter of each colour. */
export const ANY_BALL: Art = [
  ...KINDS.map((kind, n) =>
    fill('M0 0V-46A46 46 0 0 1 46 0Z', LOOKS[kind].color, { t: `rotate(${n * 90})` }),
  ),
  line(oval(0, 0, 46), '#3a2350', 5),
  fill(oval(-19, -29, 10, 5), '#ffffff', { o: 0.75, t: 'rotate(-34 -19 -29)' }),
];
/** A glass bag with one ball in it, for "just as likely as from the other bag". */
export const pouchArt = (kind: Kind): Art => [
  outlined(
    'M-15 -28Q-46 -16 -47 12Q-45 47 0 48Q45 47 47 12Q46 -16 15 -28Z',
    '#dff0ff',
    '#7d9cc6',
    4,
  ),
  line('M-18 -31H18', '#d9417f', 7),
  outlined('M0 -33L-15 -47L-17 -35ZM0 -33L15 -47L17 -35Z', '#d9417f', '#8f2452', 2),
  ...at(ballArt(kind), 0, 13, 0.62),
];
export function symbolArt(kind: Kind): Art {
  const { ink, symbol } = LOOKS[kind];
  return [fill(symbol, ink)];
}

/** A bag with five balls: none, some or all of them are the wished-for kind. */
export function wordArt(word: Word): Art {
  const good = word === 'certain' ? 5 : word === 'possible' ? 3 : 0;
  const spots = [
    [-13, 25],
    [13, 25],
    [-25, 3],
    [0, 3],
    [25, 3],
  ];
  const order = [3, 0, 4, 2, 1];
  return [
    outlined(
      'M-16 -30Q-46 -14 -44 12Q-40 44 0 44Q40 44 44 12Q46 -14 16 -30Z',
      '#eaf4ff',
      '#4a5f86',
      4,
    ),
    line('M-20 -32H20', '#d9417f', 7),
    outlined('M0 -34L-15 -47L-17 -36ZM0 -34L15 -47L17 -36Z', '#d9417f', '#8f2452', 2),
    ...spots.map(([x, y], n) =>
      order.indexOf(n) < good
        ? outlined(oval(x, y, 10.5), '#e8508d', '#7d1f47', 3)
        : outlined(oval(x, y, 10), '#ffffff', '#93a3bd', 3),
    ),
    // The wished-for ones wear a heart, so they are no colour of the game's own balls.
    ...spots
      .filter((_, n) => order.indexOf(n) < good)
      .map(([x, y]) =>
        fill('M0 6Q-8 0 -6 -4Q-3 -7 0 -3Q3 -7 6 -4Q8 0 0 6Z', '#ffffff', {
          t: `translate(${x} ${y})`,
        }),
      ),
  ];
}

// ---- Ice cream --------------------------------------------------------------------------------------

/** Each flavour has a pattern of its own as well as its colour. */
function scoop(flavor: Flavor): Art {
  const { color, swirl, speck } = ICE[flavor];
  const body = fill(
    'M-25 8Q-27 -26 0 -27Q27 -26 25 8Q21 15 15 9Q9 17 3 10Q-3 17 -9 10Q-16 15 -25 8Z',
    color,
    { stroke: swirl, w: 3 },
  );
  switch (flavor) {
    case 'vanilla':
      return [body, line('M-22 -2Q0 10 23 -6M-20 -13Q0 -2 20 -17M-11 -23Q2 -16 12 -24', swirl, 4)];
    case 'berry':
      return [
        body,
        ...[
          [-13, -11],
          [3, -17],
          [14, -7],
          [-3, -3],
          [-17, 2],
          [10, 4],
        ].map(([x, y]) => fill(`M${x} ${y - 4}q4 5 0 8q-4 -3 0 -8Z`, speck)),
      ];
    case 'choco':
      return [body, line('M-21 -8L-12 -18L-5 -5L4 -20L11 -5L20 -14', speck, 4)];
    case 'mint':
      return [
        body,
        ...[
          [-14, -9],
          [2, -18],
          [14, -9],
          [-2, -4],
          [-13, 3],
          [11, 3],
        ].map(([x, y]) => fill(`M${x - 4} ${y + 3}l4 -7l5 6Z`, speck)),
      ];
    case 'plum':
      return [
        body,
        ...[
          [-13, -10],
          [2, -17],
          [14, -5],
          [-1, -3],
          [-17, 2],
        ].map(([x, y]) => fill(oval(x, y, 3.6), speck)),
      ];
  }
}
const waffle: Art = [
  outlined('M-20 6H20L3 47Q0 51 -3 47Z', '#e9ad5c', '#a86a2a', 3),
  line('M-12 8L9 32M2 8L14 21M12 8L-9 32M-2 8L-14 21', '#c5863c', 2.4),
];

const TOPPING_ART: Readonly<Record<'cherry' | 'wafer' | 'parasol', Art>> = {
  cherry: [
    line('M0 -4Q2 -18 13 -22', '#3f7d35', 3.4),
    outlined(oval(0, 4, 10.5), PART_COLORS.cherry, '#84102a', 2.6),
    fill(oval(-4, 0, 3, 2.2), '#ffffff', { o: 0.8 }),
  ],
  wafer: [
    outlined(box(-6, -20, 12, 36, 4), PART_COLORS.wafer, '#8f5a1e', 2.6),
    line('M-6 -11H6M-6 -2H6M-6 7H6', '#a86a2a', 2),
  ],
  parasol: [
    line('M0 -14V16', '#8a5a2b', 3.4),
    outlined(
      'M-21 -7Q0 -34 21 -7Q14 -12 7 -7Q0 -12 -7 -7Q-14 -12 -21 -7Z',
      '#33a7c9',
      '#14627b',
      2.6,
    ),
    line('M0 -23L-7 -7M0 -23L7 -7', '#fff4c9', 3),
  ],
};

// ---- Disguises --------------------------------------------------------------------------------------

const FACE: Art = [
  outlined('M-26 -8L-31 -31L-8 -22ZM26 -8L31 -31L8 -22Z', '#8b8d9c', '#4b4c5a', 3),
  outlined('M-32 6Q-30 -24 0 -24Q30 -24 32 6Q26 32 0 33Q-26 32 -32 6Z', '#a3a5b4', '#4b4c5a', 3),
  fill('M-31 4Q-18 -12 -2 3Q0 5 2 3Q18 -12 31 4Q20 18 6 12Q0 9 -6 12Q-20 18 -31 4Z', '#4a4757'),
  fill(oval(0, 17, 14, 11), '#f3f1f6'),
  fill(oval(-13, 3, 5.4), '#ffffff'),
  fill(oval(13, 3, 5.4), '#ffffff'),
  fill(oval(-12.4, 3.6, 3.1), '#201a28'),
  fill(oval(12.4, 3.6, 3.1), '#201a28'),
  fill(oval(0, 12, 5, 3.6), '#201a28'),
  line('M-6 20Q0 26 6 20', '#4b4c5a', 2.6),
];
const WEAR: Readonly<
  Record<'tophat' | 'beanie' | 'crown' | 'roundGlasses' | 'starGlasses' | 'scarf' | 'bowtie', Art>
> = {
  tophat: [
    outlined(box(-15, -50, 30, 27, 3), PART_COLORS.tophat, '#1e1a3c', 2.6),
    fill(box(-15, -33, 30, 6), '#ff7fa8'),
    outlined(box(-25, -26, 50, 6, 3), PART_COLORS.tophat, '#1e1a3c', 2.6),
  ],
  beanie: [
    outlined('M-24 -20Q-22 -46 0 -46Q22 -46 24 -20Z', PART_COLORS.beanie, '#9a3f10', 2.6),
    outlined(box(-27, -26, 54, 9, 4), '#fff1d6', '#9a3f10', 2.6),
    outlined(oval(0, -46, 7), '#fff1d6', '#9a3f10', 2.4),
  ],
  crown: [
    outlined(
      'M-22 -20L-25 -45L-12 -33L0 -49L12 -33L25 -45L22 -20Z',
      PART_COLORS.crown,
      '#96650a',
      2.6,
    ),
    fill(`${oval(-11, -26, 3)}${oval(0, -27, 3.4)}${oval(11, -26, 3)}`, '#d9417f'),
  ],
  roundGlasses: [
    line(`${oval(-13, 3, 10)}${oval(13, 3, 10)}M-3 3H3M-23 2L-31 -2M23 2L31 -2`, '#1f4fa8', 3.6),
  ],
  starGlasses: [
    { ...at([outlined(LOOKS.red.symbol, '#ffffff55', '#e02f7b', 13)], -13, 3, 0.31)[0] },
    { ...at([outlined(LOOKS.red.symbol, '#ffffff55', '#e02f7b', 13)], 13, 3, 0.31)[0] },
    line('M-24 0L-31 -3M24 0L31 -3', '#e02f7b', 3.6),
  ],
  scarf: [
    outlined('M-25 27Q0 41 25 27L27 38Q0 52 -27 38Z', PART_COLORS.scarf, '#14592c', 2.6),
    outlined('M8 40L21 37L24 50H11Z', PART_COLORS.scarf, '#14592c', 2.6),
    line('M-14 33L-15 43M0 35V46M13 33L14 43', '#c9f0c0', 3),
  ],
  bowtie: [
    outlined('M0 39L-18 29V49ZM0 39L18 29V49Z', PART_COLORS.bowtie, '#6d1226', 2.6),
    outlined(oval(0, 39, 5), '#ff8ba0', '#6d1226', 2.4),
  ],
};

// ---- Lanterns -----------------------------------------------------------------------------------------

export function lanternArt(kind: Kind): Art {
  const { color, shade } = LOOKS[kind];
  return [
    outlined(box(-13, -44, 26, 9, 3), '#7a4f2c', '#432812', 3),
    outlined(box(-13, 33, 26, 9, 3), '#7a4f2c', '#432812', 3),
    outlined(oval(0, -1, 38, 36), color, shade, 4),
    line('M-20 -31Q-34 0 -20 29M20 -31Q34 0 20 29', shade, 2.4, { o: 0.55 }),
    ...at(symbolArt(kind), 0, -1, 0.42),
  ];
}

/** How much wider a row of lanterns is than one thing on the shelf. */
export const ROW_WIDE = 1.5;

const isKind = (part: PartId): part is Kind => KINDS.includes(part as Kind);
const isGuest = (part: PartId): part is Guest => GUESTS.includes(part as Guest);
const isFlavor = (part: PartId): part is Flavor => part in ICE;
const isTopping = (part: PartId): part is keyof typeof TOPPING_ART => part in TOPPING_ART;

/** Two seats in a swan boat. */
export const SEATS = [-15, 35] as const;
const boatArt = (guests: readonly (PartId | null)[]): Art => [
  line('M-55 24Q-72 6 -64 -14Q-58 -30 -46 -20', '#ffffff', 13),
  fill(oval(-52, -22, 9, 8), '#ffffff'),
  fill('M-46 -26L-29 -19L-46 -15Z', '#ff9a4a'),
  fill(oval(-51, -24, 2), '#241a30'),
  ...SEATS.flatMap((x, n) => {
    const guest = guests[n];
    return guest && isGuest(guest)
      ? at(guestArt(guest), x, -7, 0.62)
      : [line(oval(x, -8, 19), '#8a7bb8', 3)];
  }),
  outlined('M-66 16H62Q60 47 26 48H-34Q-62 46 -66 16Z', '#ffffff', '#c3aee6', 3),
  fill('M-34 23Q-8 15 26 25Q4 44 -20 38Q-32 34 -34 23Z', '#ffd3e4'),
];

/** One part on its own, for the buttons and the menu. */
export function partArt(part: PartId): Art {
  if (isKind(part)) return lanternArt(part);
  if (isGuest(part)) return guestArt(part);
  if (isFlavor(part)) return at(scoop(part), 0, 10, 1.6);
  if (isTopping(part)) return at(TOPPING_ART[part], 0, 4, 2);
  const wear = WEAR[part];
  if (part === 'tophat' || part === 'beanie' || part === 'crown') return at(wear, 0, 60, 1.7);
  if (part === 'scarf' || part === 'bowtie') return at(wear, 0, -66, 1.7);
  return at(wear, 0, -5, 1.5);
}

/** A finished thing, or one that still misses parts (null). */
export function comboArt(kit: Kit, combo: readonly (number | null)[]): Art {
  const parts = combo.map((choice, place) => (choice === null ? null : partOf(kit, place, choice)));
  if (kit.what === 'cones') {
    const [flavor, topping] = parts;
    return at(
      [
        ...waffle,
        ...(topping && isTopping(topping) ? at(TOPPING_ART[topping], 0, -33) : []),
        ...(flavor && isFlavor(flavor) ? scoop(flavor) : []),
      ],
      0,
      6,
      0.88,
    );
  }
  if (kit.what === 'clothes')
    return [...FACE, ...parts.flatMap((part) => (part && part in WEAR ? wear(part) : []))];
  if (kit.what === 'boats') return boatArt(parts);
  const step = (100 * ROW_WIDE - 16) / kit.places;
  return [
    line(`M${-50 * ROW_WIDE} -34H${50 * ROW_WIDE}`, '#c98a4a', 6),
    fill(oval(-50 * ROW_WIDE, -34, 6), '#ffd76a'),
    fill(oval(50 * ROW_WIDE, -34, 6), '#ffd76a'),
    ...parts.flatMap((part, n) => {
      const x = (n - (kit.places - 1) / 2) * step;
      const size = Math.min(1, step / 88);
      return part && isKind(part)
        ? at(lanternArt(part), x, -32 + 46 * size, size)
        : [line(`M${x} -34v14`, '#8a5a2b', 3)];
    }),
  ];
}
const wear = (part: PartId): Art => WEAR[part as keyof typeof WEAR];

// ---- Rosa and her guests ------------------------------------------------------------------------------

/** A guest from the front, head and shoulders. */
export function guestArt(guest: Guest): Art {
  const look = GUEST_LOOKS[guest];
  const { fur, pale, dark, nose, shirt } = look;
  const edge = '#2a203c';
  const ears: Record<typeof look.ears, Art> = {
    pointed: [
      outlined('M-31 -14L-30 -45L-6 -30ZM31 -14L30 -45L6 -30Z', fur, edge),
      fill('M-26 -20L-26 -36L-14 -28ZM26 -20L26 -36L14 -28Z', dark),
    ],
    long: [
      outlined(`${oval(-14, -34, 8, 20)}${oval(14, -34, 8, 20)}`, fur, edge),
      fill(`${oval(-14, -34, 3.6, 14)}${oval(14, -34, 3.6, 14)}`, dark),
    ],
    round: [
      outlined(`${oval(-24, -27, 10)}${oval(24, -27, 10)}`, fur, edge),
      fill(`${oval(-24, -27, 5)}${oval(24, -27, 5)}`, dark),
    ],
    big: [
      outlined(`${oval(-28, -25, 16)}${oval(28, -25, 16)}`, fur, edge),
      fill(`${oval(-28, -25, 10)}${oval(28, -25, 10)}`, dark),
    ],
    eyes: [outlined(`${oval(-16, -28, 13)}${oval(16, -28, 13)}`, fur, edge)],
    tufts: [outlined('M-32 -8L-32 -42L-8 -28ZM32 -8L32 -42L8 -28Z', dark, edge)],
    floppy: [outlined('M-33 -8Q-40 -36 -14 -30ZM33 -8Q40 -36 14 -30Z', dark, edge)],
  };
  const spikes: Art =
    look.mark === 'spikes'
      ? [
          outlined(
            `M${Array.from({ length: 13 }, (_, n) => {
              const a = ((-200 + n * 18.4) * Math.PI) / 180;
              const r = n % 2 ? 36 : 46;
              return `${Math.round(Math.cos(a) * r)} ${Math.round(-6 + Math.sin(a) * r * 0.95)}`;
            }).join('L')}Z`,
            dark,
            edge,
          ),
        ]
      : [];
  const eyeY = look.ears === 'eyes' ? -30 : -7;
  const eyeX = look.ears === 'eyes' ? 16 : 12;
  const white = look.mark === 'beak' || look.ears === 'eyes' ? 9 : 0;
  const mark: Record<typeof look.mark, Art> = {
    muzzle: [fill(oval(0, 8, 16, 12), pale), fill(oval(0, 3, 6, 4.4), nose)],
    whiskers: [
      fill(oval(0, 8, 13, 9), pale),
      fill(oval(0, 3, 4.4, 3.4), nose),
      line('M-18 6L-32 3M-18 10L-31 12M18 6L32 3M18 10L31 12', dark, 2),
    ],
    snout: [
      outlined(oval(0, 6, 14, 10), pale, nose, 2.4),
      fill(`${oval(-5, 6, 2.4, 3.6)}${oval(5, 6, 2.4, 3.6)}`, nose),
    ],
    beak: [outlined('M-8 0L8 0L0 15Z', nose, '#8a5a10', 2.4), line('M-14 20Q0 27 14 20', pale, 3)],
    mouth: [line('M-17 4Q0 18 17 4', nose, 3.4), fill(oval(0, 22, 18, 6), pale)],
    spikes: [fill(oval(0, 8, 14, 10), pale), fill(oval(0, 1, 6, 5), nose)],
  };
  return [
    outlined('M-30 50Q-28 24 0 24Q28 24 30 50Z', shirt, edge),
    ...ears[look.ears],
    ...spikes,
    outlined(oval(0, 0, 32, 29), fur, edge),
    ...(white ? [fill(`${oval(-eyeX, eyeY, white)}${oval(eyeX, eyeY, white)}`, '#ffffff')] : []),
    ...mark[look.mark],
    fill(`${oval(-eyeX, eyeY, 4.6)}${oval(eyeX, eyeY, 4.6)}`, '#241a30'),
    fill(`${oval(-eyeX + 1.6, eyeY - 1.8, 1.5)}${oval(eyeX + 1.6, eyeY - 1.8, 1.5)}`, '#ffffff'),
    ...(look.mark === 'mouth' || look.mark === 'beak'
      ? []
      : [line('M-5 13Q0 18 5 13', '#241a30', 2.4)]),
  ];
}

/** Rosa behind her counter, in her straw hat and striped apron. */
export const ROSA_ART: Art = [
  outlined('M-34 50Q-34 12 0 10Q34 12 34 50Z', '#a3a5b4', '#3c3b49', 2.4),
  outlined('M-20 50V22Q0 14 20 22V50Z', '#fff3ea', '#b23b68', 2),
  line('M-12 21V50M-4 19V50M4 19V50M12 21V50', '#e8588a', 3.4),
  ...at(FACE, 0, -14, 0.92),
  outlined('M-38 -31Q0 -46 38 -31Q0 -22 -38 -31Z', '#f2c766', '#8d6420', 2.4),
  outlined('M-19 -34Q-17 -52 0 -52Q17 -52 19 -34Q0 -29 -19 -34Z', '#f7d582', '#8d6420', 2.4),
  line('M-19 -36Q0 -31 19 -36', '#d9417f', 4),
];

export const BALLOON_COLORS = ['#ff6f8f', '#ffc83d', '#58b6f0', '#7fd06a', '#b98af5'] as const;

export function balloonArt(index: number): Art {
  const color = BALLOON_COLORS[index % BALLOON_COLORS.length];
  return [
    line('M0 14Q6 30 0 48', '#f4ecff', 2.4),
    fill('M-4 18L4 18L0 11Z', color),
    outlined(oval(0, -12, 20, 24), color, '#ffffff88', 2),
    fill(oval(-7, -21, 4, 7), '#ffffff', { o: 0.7 }),
  ];
}
export const LAMP_ART: Art = [
  line('M0 -30V-18', '#8a5a2b', 3),
  outlined('M-12 -18H12L16 12H-16Z', '#ffd765', '#8a5a10', 3),
  fill('M0 -11Q8 -2 0 7Q-8 -2 0 -11Z', '#ff8a2a'),
  outlined(box(-14, 12, 28, 6, 2), '#7a4f2c', '#432812', 2),
];

// ---- The fair -----------------------------------------------------------------------------------------

const stripes = (x: number, y: number, w: number, h: number, count: number, a: string, b: string) =>
  Array.from({ length: count }, (_, n) =>
    fill(box(x + (n * w) / count, y, w / count + 0.4, h), n % 2 ? b : a),
  );
/** Rounded boxes, ovals and lines, for the flat scene to draw with. */
export { box, fill, line, outlined, oval };
const bulbs = (points: readonly (readonly [number, number])[], r = 2.4): Piece =>
  fill(points.map(([x, y]) => oval(x, y, r)).join(''), '#fff2a8');

/** The parts of the fair with their lamps on. Dark ones get dimmed by the page. */
export const PARK_ART: Readonly<Record<FairPart, Art>> = {
  gate: [
    ...[-38, 26].flatMap((x) => [
      ...stripes(x, -18, 12, 66, 3, '#e8588a', '#fff3ea'),
      fill(`M${x - 3} -18h18l-9 -17Z`, '#ffc83d'),
    ]),
    line('M-32 -14Q0 -56 32 -14', '#7f5fd0', 13),
    bulbs([
      [-27, -21],
      [-18, -29],
      [-7, -34],
      [7, -34],
      [18, -29],
      [27, -21],
    ]),
  ],
  balloons: [
    line(
      'M0 48Q-8 20 -20 -8M0 48Q0 10 2 -20M0 48Q8 22 22 -4M0 48Q-4 24 -8 6M0 48Q6 24 12 8',
      '#e9defb',
      1.6,
    ),
    ...at(balloonArt(0).slice(1), -21, -10, 0.72),
    ...at(balloonArt(1).slice(1), 2, -21, 0.78),
    ...at(balloonArt(2).slice(1), 23, -6, 0.72),
    ...at(balloonArt(4).slice(1), -8, 10, 0.62),
    ...at(balloonArt(3).slice(1), 12, 11, 0.62),
    fill(box(-9, 40, 18, 9, 3), '#d99a4e'),
  ],
  tent: [
    ...Array.from({ length: 6 }, (_, n) =>
      fill(`M0 -40L${-46 + n * 15.4} 4L${-46 + (n + 1) * 15.4} 4Z`, n % 2 ? '#fff3ea' : '#e2404e'),
    ),
    ...stripes(-40, 4, 80, 44, 8, '#fff3ea', '#e2404e'),
    fill('M-9 48Q-9 18 0 14Q9 18 9 48Z', '#6b1f3a'),
    line('M0 -40V-50', '#8a5a2b', 2.4),
    fill('M0 -50L15 -45L0 -41Z', '#ffc83d'),
    bulbs([
      [-40, 5],
      [-24, 5],
      [-8, 5],
      [8, 5],
      [24, 5],
      [40, 5],
    ]),
  ],
  carousel: [
    fill(box(-42, 38, 84, 10, 4), '#b8558f'),
    line('M-30 -8V38M-10 -8V38M10 -8V38M30 -8V38', '#ffd765', 3),
    ...[-30, 10].map((x) =>
      fill(`M${x - 11} 24q2 -9 11 -7l5 -8l5 6l-3 5q2 8 -2 12h-3v-6h-7v6h-4Z`, '#ffffff'),
    ),
    ...[-10, 30].map((x) =>
      fill(`M${x - 11} 17q2 -9 11 -7l5 -8l5 6l-3 5q2 8 -2 12h-3v-6h-7v6h-4Z`, '#ffc9dc'),
    ),
    ...Array.from({ length: 6 }, (_, n) =>
      fill(
        `M0 -44L${-46 + n * 15.4} -14L${-46 + (n + 1) * 15.4} -14Z`,
        n % 2 ? '#fff3c4' : '#8a63cf',
      ),
    ),
    fill(box(-46, -15, 92, 9, 3), '#e8588a'),
    bulbs([
      [-38, -10.5],
      [-23, -10.5],
      [-8, -10.5],
      [8, -10.5],
      [23, -10.5],
      [38, -10.5],
    ]),
    fill(oval(0, -46, 4), '#ffd765'),
  ],
  candy: [
    fill(box(-34, 10, 68, 38, 4), '#5aa9e6'),
    fill(box(-28, -14, 56, 24), '#ffeec2'),
    ...stripes(-40, -28, 80, 15, 8, '#ff8fb8', '#fff3ea'),
    line('M0 -28V-34', '#c98a4a', 3),
    fill(`${oval(0, -40, 13, 10)}${oval(-9, -37, 8, 7)}${oval(9, -37, 8, 7)}`, '#ffb3d6'),
    ...[-16, 0, 16].flatMap((x) => [
      line(`M${x} 10V-2`, '#c98a4a', 2),
      fill(oval(x, -6, 7), x ? '#a8dcff' : '#ffb3d6'),
    ]),
    bulbs([
      [-34, 14],
      [-17, 14],
      [0, 14],
      [17, 14],
      [34, 14],
    ]),
  ],
  ferris: [
    line('M0 -6L-20 48M0 -6L20 48M-27 48H27', '#8a7be0', 5),
    line(oval(0, -6, 36), '#ff8fb8', 4),
    line(
      Array.from({ length: 4 }, (_, n) => {
        const a = (n * Math.PI) / 4;
        const [x, y] = [Math.cos(a) * 36, Math.sin(a) * 36];
        return `M${-x} ${-6 - y}L${x} ${-6 + y}`;
      }).join(''),
      '#ffd9e8',
      2,
    ),
    ...Array.from({ length: 8 }, (_, n) => {
      const a = (n * Math.PI) / 4;
      return fill(
        box(Math.cos(a) * 36 - 6, -6 + Math.sin(a) * 36 - 2, 12, 9, 3),
        BALLOON_COLORS[n % 5],
      );
    }),
    fill(oval(0, -6, 5), '#ffd765'),
    bulbs(
      Array.from({ length: 8 }, (_, n) => {
        const a = ((n + 0.5) * Math.PI) / 4;
        return [Math.cos(a) * 36, -6 + Math.sin(a) * 36] as const;
      }),
    ),
  ],
  slide: [
    ...stripes(-14, -28, 28, 76, 4, '#ffc83d', '#f06a4a'),
    fill('M-19 -28L0 -49L19 -28Z', '#8a63cf'),
    line('M-14 -18Q34 -12 12 4Q-32 14 -16 24Q30 30 34 45H44', '#fff3ea', 9),
    line('M-14 -18Q34 -12 12 4Q-32 14 -16 24Q30 30 34 45H44', '#5aa9e6', 5),
    bulbs([
      [-14, -28],
      [0, -28],
      [14, -28],
    ]),
  ],
  icecream: [
    fill(box(-32, 2, 64, 30, 5), '#fff3ea'),
    ...stripes(-32, 14, 64, 8, 8, '#7fd6bd', '#fff3ea'),
    outlined(oval(-17, 38, 10), '#ffd765', '#8a5a2b', 3),
    outlined(oval(17, 38, 10), '#ffd765', '#8a5a2b', 3),
    line('M-26 2V-24M26 2V-24', '#c98a4a', 3),
    fill(
      'M-40 -20Q0 -52 40 -20Q30 -26 20 -20Q10 -26 0 -20Q-10 -26 -20 -20Q-30 -26 -40 -20Z',
      '#ff8fb8',
    ),
    ...at([...waffle, ...scoop('berry')], 0, -6, 0.42),
    bulbs([
      [-30, -22],
      [-10, -22],
      [10, -22],
      [30, -22],
    ]),
  ],
  train: [
    fill(box(-8, 6, 28, 24, 4), '#58b6f0'),
    fill(box(24, 10, 22, 20, 4), '#ffc83d'),
    fill('M-44 30V4H-34V-12H-14V30Z', '#e2404e'),
    fill(box(-31, -7, 13, 11, 2), '#fff2a8'),
    fill(box(-43, -10, 6, 14, 2), '#8a63cf'),
    fill(box(-37, -17, 26, 6, 3), '#ffc83d'),
    outlined(
      `${oval(-37, 33, 7)}${oval(-20, 33, 7)}${oval(-2, 33, 6)}${oval(14, 33, 6)}${oval(35, 33, 6)}`,
      '#fff3ea',
      '#6b3a5e',
      3,
    ),
    line('M-50 41H50', '#a07a5a', 3),
    fill(`${oval(-40, -18, 5)}${oval(-34, -27, 7)}${oval(-24, -36, 8)}`, '#ffffff', { o: 0.75 }),
    bulbs([
      [0, 11],
      [12, 11],
      [30, 15],
      [40, 15],
    ]),
  ],
  theatre: [
    fill(box(-32, -24, 64, 72, 3), '#7a4fc0'),
    fill(box(-24, -12, 48, 30), '#2a1a4a'),
    fill('M-24 -12H-12Q-10 6 -24 18ZM24 -12H12Q10 6 24 18Z', '#e2404e'),
    fill('M-24 -12H24V-5Q16 1 8 -5Q0 1 -8 -5Q-16 1 -24 -5Z', '#ff8fb8'),
    fill(oval(-4, 6, 7), '#ffd9b0'),
    fill('M-11 3L-4 -9L4 2Z', '#58b6f0'),
    fill('M-11 18Q-4 9 4 18Z', '#ffc83d'),
    ...stripes(-32, 18, 64, 30, 8, '#ffc83d', '#e8588a'),
    fill('M-37 -24L0 -47L37 -24Z', '#ffc83d'),
    bulbs([
      [-24, -25],
      [-8, -25],
      [8, -25],
      [24, -25],
    ]),
  ],
  lanterns: [
    fill('M-7 48Q-3 18 -5 -6H5Q3 18 8 48Z', '#8a5f3f'),
    fill(`${oval(0, -24, 28, 22)}${oval(-24, -10, 18, 15)}${oval(24, -10, 18, 15)}`, '#3f9a68'),
    ...(
      [
        [-28, -2, 'red'],
        [-13, 6, 'yellow'],
        [1, -4, 'blue'],
        [15, 7, 'green'],
        [30, -1, 'yellow'],
        [-14, -22, 'blue'],
        [14, -23, 'red'],
      ] as const
    ).flatMap(([x, y, kind]) => at(lanternArt(kind).slice(0, 3), x, y, 0.2)),
  ],
  fireworks: [
    ...(
      [
        [-19, -14, 25, '#ffc83d'],
        [21, -23, 20, '#ff8fb8'],
        [11, 18, 17, '#8fdcff'],
      ] as const
    ).flatMap(([x, y, r, color]) => [
      line(
        Array.from({ length: 10 }, (_, n) => {
          const a = (n * Math.PI) / 5;
          const from = r * 0.34;
          return `M${x + Math.cos(a) * from} ${y + Math.sin(a) * from}L${x + Math.cos(a) * r} ${y + Math.sin(a) * r}`;
        }).join(''),
        color,
        3,
      ),
      fill(oval(x, y, 3), '#ffffff'),
    ]),
    line('M-19 48Q-23 30 -19 14M12 48V38', '#ffe9b0', 2),
  ],
  crystal: [
    ...Array.from({ length: 6 }, (_, n) =>
      fill(
        `M0 -44L${-40 + n * 13.4} 48L${-40 + (n + 1) * 13.4} 48Z`,
        n % 2 ? '#3f7fc4' : '#6b4fc0',
      ),
    ),
    fill('M-20 48Q-16 6 0 -6Q16 6 20 48Z', '#22163f'),
    fill('M-10 48L-7 34H7L10 48Z', '#c98a4a'),
    outlined(oval(0, 21, 14), '#a8f0ff', '#ffffff', 2),
    fill(LOOKS.red.symbol, '#ffffff', { t: 'translate(0 21) scale(0.15)' }),
    fill('M9 -46A9 9 0 1 1 -3 -57A7.4 7.4 0 0 0 9 -46Z', '#ffd765', { t: 'translate(-3 7)' }),
    bulbs([
      [-20, 6],
      [-10, -16],
      [10, -16],
      [20, 6],
    ]),
  ],
  swings: [
    fill(box(-22, 40, 44, 8, 3), '#b8558f'),
    ...stripes(-6, -26, 12, 66, 3, '#ffc83d', '#fff3ea'),
    line('M-34 -20L-44 14M-16 -18L-20 20M16 -18L20 20M34 -20L44 14', '#e9defb', 1.8),
    ...[
      [-44, 14],
      [-20, 20],
      [20, 20],
      [44, 14],
    ].flatMap(([x, y], n) => [
      fill(box(x - 5, y, 10, 4, 2), '#7f5fd0'),
      fill(oval(x, y - 5, 5), BALLOON_COLORS[n]),
    ]),
    fill('M-42 -20Q0 -52 42 -20Q0 -8 -42 -20Z', '#e8588a'),
    fill('M-14 -34Q0 -40 14 -34L20 -14Q0 -11 -20 -14Z', '#fff3ea'),
    fill(oval(0, -40, 5), '#ffd765'),
    bulbs([
      [-34, -20],
      [-20, -16],
      [0, -14],
      [20, -16],
      [34, -20],
    ]),
  ],
  popcorn: [
    fill(box(-26, 26, 52, 10, 3), '#e2404e'),
    outlined(`${oval(-14, 40, 8)}`, '#ffd765', '#8a5a2b', 3),
    outlined(`${oval(14, 40, 8)}`, '#ffd765', '#8a5a2b', 3),
    fill(box(-24, -18, 48, 44, 2), '#e6f6ff'),
    ...[-16, -6, 4, 14].flatMap((x, n) =>
      [18, 8, n % 2 ? -1 : 3].map((y) =>
        fill(oval(x + (y % 5), y, 6), y > 10 ? '#fff0b0' : '#fffaf0'),
      ),
    ),
    line('M-24 -18V26M24 -18V26', '#c92f44', 4),
    ...stripes(-30, -32, 60, 14, 6, '#e2404e', '#fff3ea'),
    fill('M-16 -32Q0 -50 16 -32Z', '#e2404e'),
    bulbs([
      [-24, -18],
      [-8, -18],
      [8, -18],
      [24, -18],
    ]),
  ],
  pirate: [
    line('M0 -40L-26 48M0 -40L26 48', '#8a7be0', 5),
    line('M-3 -38L-20 14M3 -38L30 -2', '#ffd765', 2.6),
    fill('M-44 6Q-24 26 40 -14Q42 16 8 30Q-28 40 -44 6Z', '#a8602c'),
    line('M-36 14Q-10 26 36 -2', '#ffd765', 3),
    ...[-20, -4, 12].map((x, n) => fill(oval(x, 14 - n * 5, 6), BALLOON_COLORS[n + 1])),
    fill(oval(0, -40, 6), '#ffd765'),
    bulbs([
      [-7, -14],
      [-15, 12],
      [7, -14],
      [15, 40],
      [-24, 41],
    ]),
  ],
  teacups: [
    fill(oval(0, 38, 46, 10), '#7f5fd0'),
    fill(oval(0, 35, 42, 8), '#a98fe6'),
    ...(
      [
        [-25, 10, '#ff8fb8'],
        [24, 12, '#7fd6bd'],
        [0, 19, '#ffc83d'],
      ] as const
    ).flatMap(([x, y, color]) => [
      fill(oval(x, y + 17, 17, 4), '#fff3ea'),
      line(`M${x + 13} ${y + 3}q11 0 5 9`, color, 4),
      fill(
        `M${x - 15} ${y - 2}H${x + 15}Q${x + 13} ${y + 16} ${x} ${y + 16}Q${x - 13} ${y + 16} ${x - 15} ${y - 2}Z`,
        color,
      ),
      fill(oval(x, y + 6, 3.4), '#ffffff'),
    ]),
    fill('M-6 -2H6L4 -26H-4Z', '#fff3ea'),
    fill('M-14 -26Q-14 -44 0 -44Q14 -44 14 -26Q0 -20 -14 -26Z', '#e8588a'),
    line('M13 -36Q26 -36 24 -24', '#e8588a', 5),
    bulbs([
      [-34, 41],
      [-12, 44],
      [12, 44],
      [34, 41],
    ]),
  ],
  cans: [
    fill(box(-36, 18, 72, 30, 3), '#2f9f86'),
    fill(box(-32, -24, 64, 42), '#22163f'),
    ...(
      [
        [-14, 6, '#e2404e'],
        [0, 6, '#ffc83d'],
        [14, 6, '#58b6f0'],
        [-7, -8, '#7fd06a'],
        [7, -8, '#ff8fb8'],
        [0, -22, '#ffffff'],
      ] as const
    ).flatMap(([x, y, color]) => [
      fill(box(x - 6, y, 12, 13, 2), color),
      fill(box(x - 6, y + 4, 12, 3), '#00000030'),
    ]),
    ...stripes(-40, -40, 80, 16, 8, '#2f9f86', '#fff3ea'),
    fill(`${oval(-20, 14, 5)}${oval(24, 14, 5)}`, '#ff9a4a'),
    bulbs([
      [-34, -23],
      [-17, -23],
      [17, -23],
      [34, -23],
    ]),
  ],
  pretzels: [
    fill(box(-32, 14, 64, 34, 4), '#c9743a'),
    fill(box(-27, 20, 54, 10, 2), '#ffe3b0'),
    line('M-28 14V-20M28 14V-20', '#fff3ea', 4),
    ...stripes(-38, -28, 76, 13, 8, '#ffc83d', '#c9743a'),
    line(
      'M0 -1Q-8 -12 -17 -5Q-23 3 -10 10Q2 14 9 1M0 -1Q8 -12 17 -5Q23 3 10 10Q-2 14 -9 1',
      '#8a4a1c',
      5.6,
    ),
    fill([-15, -8, 8, 15].map((x) => oval(x, x % 2 ? 6 : 10, 1.3)).join(''), '#ffffff'),
    line('M0 -46Q-9 -53 -14 -44Q-13 -36 0 -33Q13 -36 14 -44Q9 -53 0 -46', '#d98a3f', 5),
    bulbs([
      [-30, -15],
      [-10, -15],
      [10, -15],
      [30, -15],
    ]),
  ],
  swans: [
    fill(oval(0, 26, 48, 20), '#2d6fb5'),
    fill(oval(0, 24, 43, 16), '#58b6f0'),
    line('M-30 34q6 -4 12 0M10 38q6 -4 12 0M-6 14q6 -4 12 0', '#dff4ff', 2),
    ...at(boatArt(['bunny', 'fox']), -16, 6, 0.42),
    ...at(boatArt(['bear', 'frog']), 20, 20, 0.42),
    bulbs([
      [-46, 28],
      [-32, 40],
      [-12, 45],
      [12, 45],
      [32, 40],
      [46, 28],
    ]),
  ],
};
