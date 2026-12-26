import {
  type Random,
  type Point,
  type Spark,
  type PatternKind,
  jitter,
  type FireworkLevel,
  fireworkLevels,
  PACES,
  type FireworkPace,
} from './firework-stages';

// The levels are a file of their own: the menu knows them, the puzzles come with the game.
export * from './firework-stages';

/** A small, fast seeded generator, so tests can replay a round. */
export function seeded(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const int = (random: Random, min: number, max: number) =>
  min + Math.floor(random() * (max - min + 1));
const pick = <T>(random: Random, items: readonly T[]): T => items[int(random, 0, items.length - 1)];

// ---------------------------------------------------------------------------------------------
// Patterns
// ---------------------------------------------------------------------------------------------

/** How a burst's sparks look. Two-burst fireworks always use one of each. */
export type SparkShape = 'round' | 'star';

/** A rounded box around sparks, centred on (x, y) and turned by `angle` radians. */
export interface Box extends Point {
  readonly w: number;
  readonly h: number;
  readonly angle: number;
}

/**
 * One firework's spark pattern, in spark units (neighbouring sparks are one unit apart), centred
 * on the origin with y pointing up. Renderers scale it to fit their sky.
 */
export interface Pattern {
  readonly kind: PatternKind;
  readonly sparks: readonly Spark[];
  /** Empty places that belong to the structure: a ten-frame's free cells, a near double's gap. */
  readonly empty: readonly (Point & { readonly burst: 0 | 1 })[];
  /** Ten-frame borders, always drawn faintly: they are the structure the child reads. */
  readonly frames: readonly Box[];
  /** One outline per group of sparks: shown after a second miss and on the re-bloom. */
  readonly groups: readonly Box[];
  /** The parts of the number sentence shown after a right answer: [5, 3] reads 5 + 3 = 8. */
  readonly parts: readonly number[];
  /** How the parts belong together in the sentence; plus where nothing is said. */
  readonly sign?: '−' | '×';
  /** What the sentence comes to, where that is not the answer: 8 + 2 = 10 asks for the 2. */
  readonly total?: number;
  /** How many bursts there are to look at together. */
  readonly bursts: number;
  /** The spark shape of each burst. */
  readonly shapes: readonly SparkShape[];
  /** The number the child gives: the sparks, or for make-ten the empty spaces. */
  readonly answer: number;
  /** A firework that does not show everything at once (see `firework-story.ts`). */
  readonly story?: Story;
  /** Where the cloud hangs, for the stories with one. */
  readonly cloud?: Box;
  /** Where sparks land that fell out of the cloud, or start that fly into it: one per spark. */
  readonly drops?: readonly Point[];
  /** Burst 1 is only there to be looked past, so it is drawn paler. */
  readonly pale?: boolean;
  /** Index into the firework colours. */
  readonly hue: number;
  /** A missed firework brought back later in the round: the same number in a fresh picture. */
  readonly encore?: boolean;
}

/**
 * How a firework shows itself in more than one picture:
 * - `hidden`: a cloud covers burst 1 all along; the number of all sparks is given
 * - `turns`: burst 0 glows and fades, then a second rocket brings burst 1
 * - `out`: the whole picture glows, a cloud covers it, and burst 1 falls out of the cloud
 * - `in`: burst 0 glows, a cloud covers it, and burst 1 flies into the cloud
 */
export type Story = 'hidden' | 'turns' | 'out' | 'in';

/** Whether a firework has a second part: only then is there an answer to give. */
export const hasSecondPart = ({ story }: Pick<Pattern, 'story'>) => !!story && story !== 'hidden';

/** Firework colours on a dusk sky: warm golds, blues, greens and pinks, never a saturated red. */
export const HUES = ['#ffd45c', '#7cc8ff', '#7fe0a6', '#ff9ccf', '#c9a6ff', '#7fe6e0'] as const;

interface Local {
  points: { x: number; y: number; group: number }[];
  empty: { x: number; y: number }[];
  frames: Box[];
  /** Parts as counts per group, in group order. */
  groups: number;
}

const DICE: readonly (readonly (readonly [number, number, number])[])[] = [
  [],
  [[0, 0, 0]],
  [
    [-1, 1, 0],
    [1, -1, 0],
  ],
  [
    [-1, 1, 0],
    [0, 0, 0],
    [1, -1, 0],
  ],
  [
    [-1, 1, 0],
    [-1, -1, 0],
    [1, 1, 1],
    [1, -1, 1],
  ],
  [
    [-1, 1, 0],
    [-1, -1, 0],
    [1, 1, 2],
    [1, -1, 2],
    [0, 0, 1],
  ],
  [
    [-1, 1, 0],
    [-1, 0, 0],
    [-1, -1, 0],
    [1, 1, 1],
    [1, 0, 1],
    [1, -1, 1],
  ],
];

/** A dice face of 1–6 pips, grouped by column (5 reads 2 + 1 + 2), or as one group. */
function dice(n: number, oneGroup = false): Local {
  const points = DICE[n].map(([x, y, group]) => ({ x, y, group: oneGroup ? 0 : group }));
  return { points, empty: [], frames: [], groups: oneGroup ? 1 : groupCount(points) };
}

function groupCount(points: readonly { group: number }[]) {
  return points.reduce((most, p) => Math.max(most, p.group + 1), 0);
}

/** Rows of five, top row first, left to right: 7 is a full row of five and two below it. */
function rows(n: number, perRow = 5, tenGap = 0): Local {
  const points: Local['points'] = [];
  for (let index = 0; index < n; index++) {
    const row = Math.floor(index / perRow);
    // An optional extra gap after every two rows, so tens stand apart.
    points.push({
      x: (index % perRow) - (perRow - 1) / 2,
      y: -(row + Math.floor(row / 2) * tenGap),
      group: row,
    });
  }
  return { points, empty: [], frames: [], groups: Math.ceil(n / perRow) };
}

/** A ten-frame (two rows of five cells) with `n` sparks, filled row by row. */
function tenFrame(n: number, y = 0): Local {
  const points: Local['points'] = [];
  const empty: Local['empty'] = [];
  for (let index = 0; index < 10; index++) {
    const cell = { x: (index % 5) - 2, y: y + (index < 5 ? 0.5 : -0.5) };
    if (index < n) points.push({ ...cell, group: index < 5 ? 0 : 1 });
    else empty.push(cell);
  }
  return {
    points,
    empty,
    frames: [{ x: 0, y, w: 5.2, h: 2.2, angle: 0 }],
    groups: n > 5 ? 2 : 1,
  };
}

/** Small groups of 1–5 in arrangements that are not dice: lines, triangles, squares, clusters. */
function small(n: number, random: Random): Local {
  const choices: (() => Local)[] = [];
  const line = (count: number, gapAfter = -1, group2 = false) => ({
    points: Array.from({ length: count }, (_, i) => ({
      x:
        i - (count - 1) / 2 + (gapAfter >= 0 && i > gapAfter ? 0.6 : 0) - (gapAfter >= 0 ? 0.3 : 0),
      y: 0,
      group: group2 && i > gapAfter ? 1 : 0,
    })),
    empty: [],
    frames: [],
    groups: group2 ? 2 : 1,
  });
  if (n <= 3) choices.push(() => line(n));
  if (n === 3)
    choices.push(() => ({
      points: [
        { x: -0.6, y: -0.45, group: 0 },
        { x: 0.6, y: -0.45, group: 0 },
        { x: 0, y: 0.6, group: 0 },
      ],
      empty: [],
      frames: [],
      groups: 1,
    }));
  if (n === 4) {
    choices.push(() => ({
      points: [
        { x: -0.5, y: 0.5, group: 0 },
        { x: -0.5, y: -0.5, group: 0 },
        { x: 0.5, y: 0.5, group: 1 },
        { x: 0.5, y: -0.5, group: 1 },
      ],
      empty: [],
      frames: [],
      groups: 2,
    }));
    choices.push(() => line(4, 1, true));
  }
  if (n === 5) {
    // A little house: a square of four and one on top.
    choices.push(() => ({
      points: [
        { x: -0.5, y: -0.6, group: 0 },
        { x: 0.5, y: -0.6, group: 0 },
        { x: -0.5, y: 0.4, group: 0 },
        { x: 0.5, y: 0.4, group: 0 },
        { x: 0, y: 1.3, group: 1 },
      ],
      empty: [],
      frames: [],
      groups: 2,
    }));
    choices.push(() => line(5, 1, true));
  }
  if (n >= 2) choices.push(() => cluster(n, random));
  if (n === 1) choices.push(() => line(1));
  return pick(random, choices)();
}

/** A scattered cluster, split into two small heaps once there are more than three. */
function cluster(n: number, random: Random): Local {
  const sizes = n > 3 ? [Math.floor(n / 2), Math.ceil(n / 2)] : [n];
  const points: Local['points'] = [];
  sizes.forEach((size, group) => {
    const cx = sizes.length === 1 ? 0 : group === 0 ? -1.1 : 1.1;
    const start = random() * Math.PI * 2;
    for (let i = 0; i < size; i++) {
      if (size === 1) {
        points.push({ x: cx, y: 0, group });
        continue;
      }
      const angle = start + (i / size) * Math.PI * 2;
      const r = size === 2 ? 0.5 : 0.62;
      points.push({ x: cx + Math.cos(angle) * r, y: Math.sin(angle) * r, group });
    }
  });
  return { points, empty: [], frames: [], groups: sizes.length };
}

/** A full five and 1–5 more, as two rows or as a dice five beside a smaller dice face. */
function five(n: number, random: Random): Local {
  const extra = n - 5;
  if (extra === 0 || random() < 0.5) return rows(n);
  const left = dice(5, true);
  const right = dice(extra, true);
  return {
    points: [
      ...left.points.map((p) => ({ ...p, x: p.x - 1.7 })),
      ...right.points.map((p) => ({ ...p, x: p.x + 1.7, group: 1 })),
    ],
    empty: [],
    frames: [],
    groups: 2,
  };
}

/** What one side of a double looks like: a dice face up to 6, rows of five above. */
function doubleSide(n: number): Local {
  return n <= 6 ? dice(n, true) : rows(n);
}

/** Every group becomes one group (used when a whole burst is one part). */
function asOne(local: Local, group = 0): Local {
  return { ...local, points: local.points.map((p) => ({ ...p, group })), groups: 1 };
}

const DEG = Math.PI / 180;

interface Placed {
  sparks: Spark[];
  empty: (Point & { burst: 0 | 1 })[];
  frames: Box[];
  groups: Box[];
  cloud?: Box;
  drops?: Point[];
}

/** Rotates, mirrors and tags one burst's local pattern; outlines follow the sparks. */
function place(local: Local, burst: number, angle: number, mirror: boolean, groupBase = 0): Placed {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const move = (p: Point) => {
    const x = p.x * cos - p.y * sin;
    const y = p.x * sin + p.y * cos;
    return { x: mirror ? -x : x, y };
  };
  const turn = (box: Box): Box => ({
    ...box,
    ...move(box),
    angle: mirror ? -(box.angle + angle) : box.angle + angle,
  });
  const groups: Box[] = [];
  for (let group = 0; group < local.groups; group++) {
    const members = local.points.filter((p) => p.group === group);
    if (members.length) groups.push(turn(outline(members)));
  }
  return {
    sparks: local.points.map((p) => ({ ...move(p), burst, group: p.group + groupBase })),
    empty: local.empty.map((p) => ({ ...move(p), burst: burst as 0 | 1 })),
    frames: local.frames.map(turn),
    groups,
  };
}

/** The rounded box around some sparks, in their own (unturned) coordinates. */
function outline(points: readonly Point[]): Box {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const left = Math.min(...xs);
  const right = Math.max(...xs);
  const bottom = Math.min(...ys);
  const top = Math.max(...ys);
  return {
    x: (left + right) / 2,
    y: (top + bottom) / 2,
    w: right - left + 0.9,
    h: top - bottom + 0.9,
    angle: 0,
  };
}

/** Everything a placed burst covers: sparks, gaps and frames. */
function extent(placed: Placed) {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const p of [...placed.sparks, ...placed.empty]) {
    xs.push(p.x - 0.5, p.x + 0.5);
    ys.push(p.y - 0.5, p.y + 0.5);
  }
  for (const p of placed.drops ?? []) {
    xs.push(p.x - 0.5, p.x + 0.5);
    ys.push(p.y - 0.5, p.y + 0.5);
  }
  for (const box of [...placed.frames, ...(placed.cloud ? [placed.cloud] : [])]) {
    const c = Math.abs(Math.cos(box.angle));
    const s = Math.abs(Math.sin(box.angle));
    const hw = (box.w * c + box.h * s) / 2;
    const hh = (box.w * s + box.h * c) / 2;
    xs.push(box.x - hw, box.x + hw);
    ys.push(box.y - hh, box.y + hh);
  }
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    bottom: Math.min(...ys),
    top: Math.max(...ys),
  };
}

function shift(placed: Placed, dx: number, dy: number): Placed {
  const by = <T extends Point>(p: T): T => ({ ...p, x: p.x + dx, y: p.y + dy });
  return {
    sparks: placed.sparks.map(by),
    empty: placed.empty.map(by),
    frames: placed.frames.map(by),
    groups: placed.groups.map(by),
    cloud: placed.cloud && by(placed.cloud),
    drops: placed.drops?.map(by),
  };
}

/** The gap between two bursts, in spark units: wide enough that they never read as one. */
export const BURST_GAP = 1.8;

/** Everything of some placed bursts as one. */
function join(laid: readonly Placed[]): Placed {
  return {
    sparks: laid.flatMap((p) => p.sparks),
    empty: laid.flatMap((p) => p.empty),
    frames: laid.flatMap((p) => p.frames),
    groups: laid.flatMap((p) => p.groups),
    cloud: laid.find((p) => p.cloud)?.cloud,
    drops: laid.find((p) => p.drops)?.drops,
  };
}

/** Puts placed bursts side by side, in rows below each other, centred on the origin. */
function arrange(bursts: readonly Placed[], rows: readonly number[], gap: number): Placed {
  const laid: Placed[] = [];
  let next = 0;
  let y = 0;
  for (const count of rows) {
    const row = bursts.slice(next, next + count);
    next += count;
    const boxes = row.map(extent);
    const height = Math.max(...boxes.map((box) => box.top - box.bottom));
    const width =
      boxes.reduce((sum, box) => sum + box.right - box.left, 0) + gap * (row.length - 1);
    let x = -width / 2;
    row.forEach((burst, i) => {
      const box = boxes[i];
      laid.push(shift(burst, x - box.left, y - height / 2 - (box.top + box.bottom) / 2));
      x += box.right - box.left + gap;
    });
    y -= height + gap;
  }
  const all = join(laid);
  const box = extent(all);
  return shift(all, -(box.left + box.right) / 2, -(box.top + box.bottom) / 2);
}

const JITTER = 0.07;

interface Built {
  readonly kind: PatternKind;
  readonly bursts: readonly Placed[];
  readonly parts: readonly number[];
  readonly answer: number;
  /** How many bursts stand in each row, and how far apart; all in one row where not said. */
  readonly rows?: readonly number[];
  readonly gap?: number;
  /** Counts as this many bursts to look at, where that is not how many were placed. */
  readonly looks?: number;
  readonly shapes?: readonly SparkShape[];
  readonly sign?: Pattern['sign'];
  readonly total?: number;
  readonly story?: Story;
  readonly pale?: boolean;
}

const DICE_TURNS = [0, 45 * DEG, 90 * DEG];
const FRAME_TURNS = [0, 90 * DEG];

/** Builds one pattern of a kind, before colour and jitter. */
function build(kind: PatternKind, random: Random): Built {
  const turn = (choices: readonly number[]) => pick(random, choices);
  const flip = () => random() < 0.5;
  switch (kind) {
    case 'dice': {
      const n = int(random, 1, 6);
      const local = dice(n);
      return {
        kind,
        bursts: [place(local, 0, turn(DICE_TURNS), flip())],
        parts: partsOf(local),
        answer: n,
      };
    }
    case 'small': {
      const n = int(random, 1, 5);
      const local = small(n, random);
      return {
        kind,
        bursts: [place(local, 0, random() * Math.PI * 2, flip())],
        parts: partsOf(local),
        answer: n,
      };
    }
    case 'five': {
      const n = int(random, 5, 10);
      const local = five(n, random);
      return {
        kind,
        bursts: [place(local, 0, turn(FRAME_TURNS), flip())],
        parts: n > 5 ? [5, n - 5] : [5],
        answer: n,
      };
    }
    case 'tenFrame': {
      const n = int(random, 1, 10);
      return {
        kind,
        bursts: [place(tenFrame(n), 0, turn(FRAME_TURNS), false)],
        parts: n > 5 ? [5, n - 5] : [n],
        answer: n,
      };
    }
    case 'makeTen': {
      // A full frame (answer 0) now and then; mostly 1–9 empty spaces.
      const filled = random() < 0.08 ? 10 : int(random, 1, 9);
      return {
        kind,
        bursts: [place(tenFrame(filled), 0, turn(FRAME_TURNS), false)],
        parts: [filled, 10 - filled],
        answer: 10 - filled,
        total: 10,
      };
    }
    case 'twoDice': {
      const a = int(random, 1, 6);
      const b = int(random, a === 1 ? 2 : 1, 6);
      return {
        kind,
        bursts: [
          place(dice(a, true), 0, turn(DICE_TURNS), flip()),
          place(dice(b, true), 1, turn(DICE_TURNS), flip(), 1),
        ],
        parts: [a, b],
        answer: a + b,
      };
    }
    case 'tenAnd': {
      const frameRight = random() < 0.5;
      const n = frameRight ? int(random, 1, 10) : int(random, 1, 6);
      const right = frameRight ? asOne(tenFrame(n), 0) : dice(n, true);
      return {
        kind,
        bursts: [
          place(asOne(tenFrame(10)), 0, 0, false),
          place(right, 1, frameRight ? 0 : turn(DICE_TURNS), flip(), 1),
        ],
        parts: [10, n],
        answer: 10 + n,
      };
    }
    case 'double': {
      const n = int(random, 1, 10);
      const side = doubleSide(n);
      const angle = n <= 6 ? turn(DICE_TURNS) : turn(FRAME_TURNS);
      return {
        kind,
        bursts: [place(asOne(side), 0, angle, false), place(asOne(side, 0), 1, angle, true, 1)],
        parts: [n, n],
        answer: 2 * n,
      };
    }
    case 'nearMore':
    case 'nearLess': {
      const more = kind === 'nearMore';
      const n = more ? int(random, 1, 9) : int(random, 2, 10);
      const side = asOne(doubleSide(n));
      const changed = more ? withExtra(side, n) : withGap(side, n);
      const angle = n <= 6 ? 0 : turn(FRAME_TURNS);
      const changedRight = flip();
      const plain = place(side, 0, angle, false);
      const odd = place(changed, 1, angle, true, 1);
      const bursts = changedRight
        ? [plain, odd]
        : [place(changed, 0, angle, false), place(side, 1, angle, true, 2)];
      const m = more ? n + 1 : n - 1;
      return {
        kind,
        bursts,
        parts: changedRight ? [n, m] : [m, n],
        answer: n + m,
      };
    }
    case 'twenty': {
      const n = int(random, 11, 20);
      if (random() < 0.5) {
        const top = tenFrame(10, 1.35);
        const bottom = tenFrame(n - 10, -1.35);
        const local: Local = {
          points: [
            ...top.points.map((p) => ({ ...p, group: 0 })),
            ...bottom.points.map((p) => ({ ...p, group: 1 })),
          ],
          empty: [...top.empty, ...bottom.empty],
          frames: [...top.frames, ...bottom.frames],
          groups: 2,
        };
        return { kind, bursts: [place(local, 0, 0, false)], parts: [10, n - 10], answer: n };
      }
      // Rows of five with a gap after every ten.
      const local = rows(n, 5, 0.6);
      const points = local.points.map((p) => ({ ...p, group: p.group < 2 ? 0 : 1 }));
      return {
        kind,
        bursts: [place({ points, empty: [], frames: [], groups: 2 }, 0, 0, false)],
        parts: [10, n - 10],
        answer: n,
      };
    }
    case 'stars': {
      // A dice face of stars inside a ring of round sparks, or stars in a row of five of ten.
      const ring = random() < 0.6;
      const n = int(random, 1, ring ? 6 : 5);
      const face = ring ? place(dice(n, true), 0, turn(DICE_TURNS), flip()) : undefined;
      if (face) {
        const count = int(random, 6, 9);
        const start = random() * Math.PI * 2;
        const others = Array.from({ length: count }, (_, i) => {
          const a = start + (i / count) * Math.PI * 2;
          return { x: Math.cos(a) * 2.5, y: Math.sin(a) * 2.5, group: 1, burst: 1 };
        });
        return {
          kind,
          bursts: [{ ...face, sparks: [...face.sparks, ...others] }],
          parts: [n],
          answer: n,
          ...STARS_ONLY,
        };
      }
      const field = place(rows(10), 0, turn(FRAME_TURNS), flip());
      const starRow = int(random, 0, 1) * 5;
      const isStar = (i: number) => i >= starRow && i < starRow + n;
      const sparks = field.sparks.map((spark, i) => ({ ...spark, burst: isStar(i) ? 0 : 1 }));
      return {
        kind,
        bursts: [{ ...field, sparks, groups: [outline(sparks.filter((p) => !p.burst))] }],
        parts: [n],
        answer: n,
        ...STARS_ONLY,
      };
    }
    case 'hidden': {
      const total = int(random, 5, 10);
      const behind = int(random, 1, Math.min(6, total - 1));
      const seen = total - behind;
      // The cloud is always the same size, so it says nothing about what is behind it.
      const covered: Placed = {
        ...place(dice(behind, true), 1, turn(DICE_TURNS), flip(), 1),
        cloud: { x: 0, y: 0, w: 4.4, h: 3.8, angle: 0 },
      };
      const shown = place(asOne(seen < 5 ? dice(seen) : rows(seen)), 0, 0, flip());
      return {
        kind,
        bursts: flip() ? [shown, covered] : [covered, shown],
        parts: [seen, behind],
        answer: behind,
        total,
        gap: 1.3,
        looks: 1,
        story: 'hidden',
      };
    }
    case 'turns': {
      const a = int(random, 2, 9);
      const b = int(random, 1, 6);
      const first = asOne(doubleSide(a));
      return {
        kind,
        bursts: [
          place(first, 0, a <= 6 ? turn(DICE_TURNS) : 0, flip()),
          place(dice(b, true), 1, turn(DICE_TURNS), flip(), 1),
        ],
        parts: [a, b],
        answer: a + b,
        looks: 1,
        story: 'turns',
      };
    }
    case 'out': {
      const n = int(random, 5, 12);
      const gone = int(random, 1, 4);
      const picture = place(rows(n), 0, 0, false);
      const sparks = picture.sparks.map((spark, i) => ({ ...spark, burst: i < n - gone ? 0 : 1 }));
      // Only the sparks that stay are outlined, row by row.
      const left = sparks.filter((p) => !p.burst);
      const groups = [0, 1, 2].flatMap((row) => {
        const members = left.filter((p) => p.group === row);
        return members.length ? [outline(members)] : [];
      });
      return {
        kind,
        bursts: [clouded({ ...picture, sparks, groups }, gone, -1)],
        parts: [n, gone],
        answer: n - gone,
        sign: '−',
        story: 'out',
        shapes: ['round', 'round'],
      };
    }
    case 'in': {
      const n = int(random, 3, 9);
      const more = int(random, 1, 4);
      const both = join([
        place(asOne(rows(n)), 0, 0, false),
        shift(place(dice(more, true), 1, 0, flip(), 1), Math.min(n, 5) - 0.4, n > 5 ? -0.5 : 0),
      ]);
      return {
        kind,
        bursts: [clouded(both, more, 1)],
        parts: [n, more],
        answer: n + more,
        story: 'in',
      };
    }
    case 'longer': {
      const long = int(random, 3, 10);
      const short = int(random, Math.max(1, long - 6), long - 1);
      const longOnTop = flip();
      const row = (n: number, burst: number, y: number): Spark[] =>
        Array.from({ length: n }, (_, i) => ({ ...inFives(i), y, burst, group: burst }));
      const [top, bottom] = longOnTop ? [long, short] : [short, long];
      const both: Placed = {
        sparks: [...row(top, 0, 0.8), ...row(bottom, 1, -0.8)],
        empty: [],
        frames: [],
        groups: [],
      };
      // One outline round what stands in pairs, one round what sticks out.
      const extra = both.sparks.filter((p) => p.x > inFives(short - 1).x + 0.1);
      both.groups = [outline(both.sparks.filter((p) => !extra.includes(p))), outline(extra)];
      return {
        kind,
        bursts: [flip() ? mirrored(both) : both],
        parts: [long, short],
        answer: long - short,
        looks: 2,
        sign: '−',
      };
    }
    case 'three': {
      const a = int(random, 2, 8);
      const c = int(random, 1, 6);
      const sizes = [a, 10 - a, c];
      const order = pick(random, [
        [0, 1, 2],
        [0, 2, 1],
        [2, 0, 1],
        [1, 2, 0],
      ]);
      return {
        kind,
        bursts: order.map((which, i) => {
          const n = sizes[which];
          return place(asOne(doubleSide(n)), i, n <= 6 ? turn(FRAME_TURNS) : 0, flip(), i);
        }),
        rows: [2, 1],
        gap: 1.3,
        parts: sizes,
        answer: 10 + c,
      };
    }
    case 'equal': {
      const bursts = int(random, 2, 5);
      const n = int(random, 2, bursts === 5 ? 4 : 5);
      const angle = n === 4 ? 0 : turn(FRAME_TURNS);
      const face = dice(n, true);
      const close = {
        ...face,
        points: face.points.map((p) => ({ ...p, x: p.x * 0.85, y: p.y * 0.85 })),
      };
      const shape = pick(random, ['round', 'star'] as const);
      return {
        kind,
        bursts: Array.from({ length: bursts }, (_, i) => place(close, i, angle, false, i)),
        rows: bursts === 5 ? [3, 2] : bursts === 4 ? [2, 2] : [bursts],
        gap: 1.4,
        parts: [bursts, n],
        answer: bursts * n,
        sign: '×',
        shapes: Array.from({ length: bursts }, () => shape),
      };
    }
    case 'tens': {
      const tens = int(random, 2, 5);
      const ones = int(random, 1, 9);
      const n = tens * 10 + ones;
      const points = Array.from({ length: n }, (_, i) => ({
        ...inFives(i % 10),
        y: -Math.floor(i / 10) * 1.2,
        group: i < tens * 10 ? 0 : 1,
      }));
      // A frame round every full ten, so the rows are read and not counted.
      const frames = Array.from({ length: tens }, (_, row) => ({
        ...outline(points.slice(row * 10, row * 10 + 10)),
        h: 1.04,
      }));
      return {
        kind,
        bursts: [place({ points, empty: [], frames, groups: 2 }, 0, 0, false)],
        parts: [tens * 10, ones],
        answer: n,
      };
    }
  }
}

/** Stars among round sparks: only the stars count, and the round ones are paler. */
const STARS_ONLY = { shapes: ['star', 'round'], pale: true } as const;

/** Where spark `i` of a row of up to ten stands: a wider gap after the fifth. */
const inFives = (i: number) => ({ x: i + (i >= 5 ? 0.45 : 0), y: 0 });

/** A picture seen from behind. */
function mirrored(placed: Placed): Placed {
  const flip = <T extends Point>(p: T): T => ({ ...p, x: -p.x });
  return { ...placed, sparks: placed.sparks.map(flip), groups: placed.groups.map(flip) };
}

/**
 * A picture with the cloud that comes over it, and a row of `count` places below it (`side` -1) or
 * above it (1): where sparks land that fall out, or wait that fly in.
 */
function clouded(picture: Placed, count: number, side: 1 | -1): Placed {
  const box = extent(picture);
  const cloud = {
    x: (box.left + box.right) / 2,
    y: (box.top + box.bottom) / 2,
    w: Math.max(5.6, box.right - box.left + 1.2),
    h: Math.max(3.2, box.top - box.bottom + 1.2),
    angle: 0,
  };
  const y = cloud.y + side * (cloud.h / 2 + 0.7);
  const drops = Array.from({ length: count }, (_, i) => ({
    x: cloud.x + (i - (count - 1) / 2) * 1.3,
    y,
  }));
  return { ...picture, cloud, drops };
}

function partsOf(local: Local): number[] {
  return Array.from(
    { length: local.groups },
    (_, group) => local.points.filter((p) => p.group === group).length,
  ).filter((n) => n > 0);
}

/** A double side with one more spark in the next natural place: below a dice face, or in the row. */
function withExtra(side: Local, n: number): Local {
  const base = asOne(n <= 6 ? side : rows(n));
  // Below a dice face, clear of it, so it reads as "one more" and not as part of the face.
  const at =
    n <= 6 ? { x: 0, y: Math.min(...base.points.map((p) => p.y)) - 1.4 } : rows(n + 1).points[n];
  // The extra spark is its own group, so the outlines show the double and the one more.
  return { ...base, points: [...base.points, { ...at, group: 1 }], groups: 2 };
}

/** A double side with one spark missing, its place left as a hollow ring. */
function withGap(side: Local, n: number): Local {
  const points = [...side.points];
  // Take the centre pip of an odd dice face, or the last spark of the rows.
  const index =
    n <= 6 && n % 2 === 1 ? points.findIndex((p) => p.x === 0 && p.y === 0) : points.length - 1;
  const [gone] = points.splice(index, 1);
  return { ...side, points, empty: [...side.empty, { x: gone.x, y: gone.y }] };
}

/** A stable fingerprint, so the same picture never comes twice in a row. */
export function signature(pattern: Pattern): string {
  const r = (n: number) => Math.round(n * 2) / 2;
  return `${pattern.kind}:${pattern.answer}:${pattern.sparks
    .map((s) => `${r(s.x)},${r(s.y)}`)
    .sort()
    .join(';')}`;
}

export interface PatternOptions {
  readonly jitter?: boolean;
  readonly avoidHue?: number;
  /** The sky is wide and low: three bursts stand in one row, not in a triangle. */
  readonly wide?: boolean;
}

/** Makes one coloured, jittered pattern of a kind. */
export function createPattern(
  kind: PatternKind,
  options: PatternOptions = {},
  random: Random = Math.random,
): Pattern {
  const built = build(kind, random);
  const { gap = BURST_GAP } = built;
  const oneRow = [built.bursts.length];
  const inRows = (options.wide && kind === 'three') || !built.rows ? oneRow : built.rows;
  const placed = arrange(built.bursts, inRows, gap);
  const [one, other]: SparkShape[] = random() < 0.5 ? ['round', 'star'] : ['star', 'round'];
  let hue = int(random, 0, HUES.length - 1);
  if (hue === options.avoidHue) hue = (hue + 1 + int(random, 0, HUES.length - 2)) % HUES.length;
  return {
    kind: built.kind,
    sparks: options.jitter ? jitter(placed.sparks, random, JITTER) : placed.sparks,
    empty: placed.empty,
    frames: placed.frames,
    groups: placed.groups,
    parts: built.parts,
    sign: built.sign,
    total: built.total,
    bursts: built.looks ?? built.bursts.length,
    shapes: built.shapes ?? [one, other, one],
    story: built.story,
    cloud: placed.cloud,
    drops: placed.drops,
    pale: built.pale,
    answer: built.answer,
    hue,
  };
}

export const TOTAL_LEVELS = fireworkLevels.length;

export function fireworkLevel(id: string | null | undefined): FireworkLevel | undefined {
  const match = /^fireworks-([1-9]\d*)$/.exec(id ?? '');
  return match ? fireworkLevels.find((level) => level.level === Number(match[1])) : undefined;
}

/** Where a level sits in the list, counting from 1: the number a child sees. */
export function fireworkPosition(level: FireworkLevel): number {
  return fireworkLevels.indexOf(level) + 1;
}

/** The numbers on the spark pad, smallest first. */
export function padNumbers(level: FireworkLevel): number[] {
  const [low, high] = level.pad;
  return Array.from({ length: high - low + 1 }, (_, i) => low + i);
}

/** Twelve fireworks, then the grand finale. */
export const ROUND_LENGTH = 12;
export const FINALE = ROUND_LENGTH;

/**
 * A round's thirteen patterns: twelve fireworks and the grand finale last. The same picture never
 * comes twice in a row, and neither does the same answer or colour.
 */
export function createRound(
  level: FireworkLevel,
  random: Random = Math.random,
  wide = false,
): Pattern[] {
  const patterns: Pattern[] = [];
  for (let index = 0; index <= ROUND_LENGTH; index++) {
    const before = patterns.at(-1);
    let pattern: Pattern | undefined;
    for (let attempt = 0; attempt < 60; attempt++) {
      const kind = pick(random, level.kinds);
      const made = createPattern(
        kind,
        { jitter: level.jitter, avoidHue: before?.hue, wide },
        random,
      );
      pattern = made;
      if (!before) break;
      if (signature(made) === signature(before)) continue;
      if (made.answer === before.answer && attempt < 40) continue;
      break;
    }
    patterns.push(pattern!);
  }
  return patterns;
}

/** A firework answered after a miss or a peek comes back about this many fireworks later. */
export const ENCORE_GAP = 3;
/** At most this many encores in a round, so a hard round does not turn into repeats. */
export const MAX_ENCORES = 3;

/**
 * Brings a missed firework back: the same number in a fresh picture (new colour and jitter, and a
 * new arrangement where the kind has one) about ENCORE_GAP fireworks later, never in the finale and
 * never next to the same answer. Returns the same array when there is no room left.
 */
export function withEncore(
  patterns: readonly Pattern[],
  index: number,
  jitter: boolean,
  random: Random = Math.random,
  wide = false,
): readonly Pattern[] {
  const missed = patterns[index];
  const spots: number[] = [];
  for (let spot = index + 2; spot < FINALE; spot++) spots.push(spot);
  const target = index + ENCORE_GAP;
  spots.sort((a, b) => Math.abs(a - target) - Math.abs(b - target) || a - b);
  const at = spots.find(
    (spot) =>
      !patterns[spot].encore &&
      patterns[spot - 1].answer !== missed.answer &&
      patterns[spot + 1].answer !== missed.answer,
  );
  if (at === undefined) return patterns;
  let encore: Pattern | undefined;
  for (let attempt = 0; attempt < 400; attempt++) {
    const made = createPattern(
      missed.kind,
      { jitter, avoidHue: patterns[at - 1].hue, wide },
      random,
    );
    if (made.answer !== missed.answer) continue;
    encore = made;
    if (signature(made) !== signature(missed)) break;
  }
  if (!encore) return patterns;
  const brought: Pattern = { ...encore, encore: true };
  return patterns.map((pattern, i) => (i === at ? brought : pattern));
}

export function paceOf(id: FireworkPace) {
  return PACES.find((pace) => pace.id === id)!;
}

/** Two-burst fireworks hold a little longer: there are two pictures to see. */
export const TWO_BURST_EXTRA = 0.4;
/** Bigger pictures hold longer still: there is more to put together. */
const LOOK_EXTRA: Partial<Record<PatternKind, number>> = {
  hidden: 0.3,
  three: 0.8,
  equal: 0.7,
  tens: 1,
};
/** After a third miss the burst holds this long for the rest of that firework. */
export const SLOW_LOOK = 4;

/** The adaptive look time: shorter after a run of first looks, longer after a miss or a peek. */
export interface Look {
  readonly seconds: number;
  /** First-try right answers in a row since the look last got shorter. */
  readonly run: number;
}

const clampLook = (pace: FireworkPace, seconds: number) => {
  const { min, max } = paceOf(pace);
  return Math.round(Math.min(max, Math.max(min, seconds)) * 100) / 100;
};

/** The level's first look on a pace, to a tenth of a second: Gentle runs from 3 s down to 1.9 s. */
export function startLook(pace: FireworkPace, level: FireworkLevel): Look {
  const { base, min } = paceOf(pace);
  const seconds = Math.round((base - level.look * (base - min)) * 10) / 10;
  return { seconds: clampLook(pace, seconds), run: 0 };
}

/** Saying "I counted" is not an event: more time would reward counting one by one. */
export type LookEvent = 'firstLook' | 'miss' | 'peek' | 'right';

/** Moves the look time after something happened on a firework. */
export function adaptLook(pace: FireworkPace, look: Look, event: LookEvent): Look {
  switch (event) {
    case 'firstLook': {
      const run = look.run + 1;
      return run >= 3 ? { seconds: clampLook(pace, look.seconds - 0.2), run: 0 } : { ...look, run };
    }
    case 'miss':
    case 'peek':
      return { seconds: clampLook(pace, look.seconds + 0.3), run: 0 };
    case 'right':
      return { ...look, run: 0 };
  }
}

/** How long this burst of this firework holds. */
export function lookSeconds(look: Look, pattern: Pattern, misses: number): number {
  if (misses >= 3) return SLOW_LOOK;
  return look.seconds + (LOOK_EXTRA[pattern.kind] ?? (pattern.bursts === 2 ? TWO_BURST_EXTRA : 0));
}

// ---------------------------------------------------------------------------------------------
// Points, streaks and stars
// ---------------------------------------------------------------------------------------------

/** Five first looks in a row start the Big show: points double until a miss. */
export const BIG_SHOW = 5;
export const BASE_POINTS = 10;
export const FIRST_LOOK_BONUS = 10;
export const SPOTTER_BONUS = 5;
export const FINALE_TIMES = 3;

export function fireworkPoints(hit: { firstLook: boolean; bigShow: boolean; finale: boolean }) {
  const points = BASE_POINTS + (hit.firstLook ? FIRST_LOOK_BONUS : 0);
  return points * (hit.bigShow ? 2 : 1) * (hit.finale ? FINALE_TIMES : 1);
}

/** Stars reward care, not speed: first looks out of the twelve fireworks. Finishing earns one. */
export function roundStars(firstLooks: number): 1 | 2 | 3 {
  return firstLooks >= 10 ? 3 : firstLooks >= 7 ? 2 : 1;
}

export function isMastered(level: FireworkLevel, stars: number): boolean {
  return stars >= level.mastery;
}

// ---------------------------------------------------------------------------------------------
// Help after a miss, and "how did you see it?"
// ---------------------------------------------------------------------------------------------

export type HintKey =
  | 'lookAgain'
  | 'hintDice'
  | 'hintSmall'
  | 'hintFive'
  | 'hintEmpty'
  | 'hintTwo'
  | 'hintTen'
  | 'hintMirror'
  | 'hintDouble'
  | 'hintTens'
  | 'hintStars'
  | 'hintCloud'
  | 'hintTurns'
  | 'hintOut'
  | 'hintIn'
  | 'hintRows'
  | 'hintThree'
  | 'hintEqual'
  | 'hintRowsOfTen'
  | 'nearMore'
  | 'nearLess';

const KIND_HINTS: Readonly<Record<PatternKind, HintKey>> = {
  dice: 'hintDice',
  small: 'hintSmall',
  five: 'hintFive',
  tenFrame: 'hintFive',
  makeTen: 'hintEmpty',
  twoDice: 'hintTwo',
  tenAnd: 'hintTen',
  double: 'hintMirror',
  nearMore: 'hintDouble',
  nearLess: 'hintDouble',
  twenty: 'hintTens',
  stars: 'hintStars',
  hidden: 'hintCloud',
  turns: 'hintTurns',
  out: 'hintOut',
  in: 'hintIn',
  longer: 'hintRows',
  three: 'hintThree',
  equal: 'hintEqual',
  tens: 'hintRowsOfTen',
};

export type AskKey =
  | 'ask'
  | 'askEmpty'
  | 'askStars'
  | 'askHidden'
  | 'askTurns'
  | 'askOut'
  | 'askIn'
  | 'askLonger';

const ASKS: Partial<Record<PatternKind, AskKey>> = {
  makeTen: 'askEmpty',
  stars: 'askStars',
  hidden: 'askHidden',
  turns: 'askTurns',
  out: 'askOut',
  in: 'askIn',
  longer: 'askLonger',
};

/** What a firework asks: how many sparks, unless it asks something of its own. */
export function askFor(pattern: Pick<Pattern, 'kind'>): AskKey {
  return ASKS[pattern.kind] ?? 'ask';
}

/** The number sentence of a firework: 5 + 3 = 8, 8 − 3 = 5 or, with the times sign, 3 × 4 = 12. */
export function sentenceOf(pattern: Pattern, times = '×'): string {
  const { parts, sign, answer } = pattern;
  if (parts.length < 2) return String(answer);
  return `${parts.join(` ${sign === '×' ? times : (sign ?? '+')} `)} = ${pattern.total ?? answer}`;
}

/**
 * Flick's help after a miss, chosen by the pattern's structure and the try, never by the answer:
 * look again after the first miss, then a question about the structure. A near double answered
 * one off gets the double reminder.
 */
export function hintFor(pattern: Pattern, misses: number, given: number): HintKey {
  if (
    (pattern.kind === 'nearMore' || pattern.kind === 'nearLess') &&
    Math.abs(given - pattern.answer) === 1
  )
    return pattern.kind;
  if (misses <= 1) return 'lookAgain';
  return KIND_HINTS[pattern.kind];
}

/** One answer to "how did you see it?". */
export type Way =
  | { readonly kind: 'parts'; readonly parts: readonly number[] }
  | { readonly kind: 'double'; readonly n: number }
  | { readonly kind: 'doubleMore'; readonly n: number }
  | { readonly kind: 'doubleLess'; readonly n: number }
  | { readonly kind: 'takeAway'; readonly from: number; readonly n: number }
  | { readonly kind: 'upTo'; readonly from: number; readonly n: number }
  | { readonly kind: 'times'; readonly bursts: number; readonly n: number }
  | { readonly kind: 'tens'; readonly tens: number; readonly n: number }
  | { readonly kind: 'longer' }
  | { readonly kind: 'empty' }
  | { readonly kind: 'saw' }
  | { readonly kind: 'counted' };

/** "3 and 5" and "5 and 3" are the same way to see 8, so parts compare in any order. */
const wayKey = (way: Way) =>
  way.kind === 'parts'
    ? `parts:${[...way.parts].sort((a, b) => a - b).join('+')}`
    : JSON.stringify(way);

/**
 * Three or four honest ways to have seen a pattern, the pattern's own structure first and "I
 * counted" last. Any choice earns the same spotter bonus.
 */
export function waysToSee(pattern: Pattern, random: Random = Math.random): Way[] {
  const n = pattern.answer;
  const ways: Way[] = [];
  const add = (way: Way) => {
    if (!ways.some((w) => wayKey(w) === wayKey(way))) ways.push(way);
  };
  const [a, b] = pattern.parts;
  switch (pattern.kind) {
    case 'makeTen':
      add({ kind: 'empty' });
      add({ kind: 'takeAway', from: 10, n: a });
      add({ kind: 'parts', parts: [a, b] });
      break;
    case 'double':
      add({ kind: 'double', n: a });
      if (a > 5) add({ kind: 'parts', parts: [10, n - 10] });
      else add({ kind: 'parts', parts: [a, b] });
      break;
    case 'nearMore':
    case 'nearLess': {
      const small = Math.min(a, b);
      add({ kind: 'doubleMore', n: small });
      add({ kind: 'doubleLess', n: small + 1 });
      add({ kind: 'parts', parts: [a, b] });
      break;
    }
    case 'hidden':
      add({ kind: 'upTo', from: a, n: a + b });
      add({ kind: 'takeAway', from: a + b, n: a });
      add({ kind: 'parts', parts: [a, b] });
      break;
    case 'out':
      add({ kind: 'takeAway', from: a, n: b });
      add({ kind: 'upTo', from: b, n: a });
      break;
    case 'longer':
      add({ kind: 'longer' });
      add({ kind: 'takeAway', from: a, n: b });
      add({ kind: 'upTo', from: b, n: a });
      break;
    case 'three':
      add({ kind: 'parts', parts: [10, pattern.parts[2]] });
      add({ kind: 'parts', parts: pattern.parts });
      break;
    case 'equal':
      add({ kind: 'times', bursts: a, n: b });
      if (a === 2 || a === 4) add({ kind: 'double', n: n / 2 });
      add({ kind: 'parts', parts: Array.from({ length: a }, () => b) });
      break;
    case 'tens':
      add({ kind: 'tens', tens: a / 10, n: b });
      add({ kind: 'parts', parts: [a, b] });
      break;
    default:
      if (n <= 4 && pattern.bursts === 1) add({ kind: 'saw' });
      if (pattern.parts.length > 1) add({ kind: 'parts', parts: pattern.parts });
      if (n > 5 && n < 10) add({ kind: 'parts', parts: [5, n - 5] });
      if (n >= 6 && n <= 9) add({ kind: 'takeAway', from: 10, n: 10 - n });
      if (n > 10 && n < 20) add({ kind: 'parts', parts: [10, n - 10] });
      if (n === 20) add({ kind: 'double', n: 10 });
      if (n <= 4)
        add({ kind: 'parts', parts: [Math.ceil(n / 2), Math.floor(n / 2)].filter(Boolean) });
      if (n === 5) add({ kind: 'parts', parts: [4, 1] });
      if (pattern.parts.length === 1 && n > 4) add({ kind: 'saw' });
  }
  // Shuffled, so the pattern's own way is not always the first button.
  const mixed = ways.slice(0, 3);
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = int(random, 0, i);
    [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
  }
  return [...mixed, { kind: 'counted' }];
}
