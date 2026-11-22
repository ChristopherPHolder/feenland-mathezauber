import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

/**
 * The Meadow Count: Fern the ranger counts the creatures crossing the meadow. The child keeps a
 * tally, turns it into a picture chart or a bar chart, and answers Fern's questions about it.
 *
 * Everything here is pure: the levels, the sheets of a round, the questions (built from the
 * child's own tally), the answer check and its help, points and stars. The page and the scenes
 * only draw what it says.
 */

export type Random = () => number;

/** The creatures that cross the meadow and go on the chart. */
export type Species = 'frog' | 'snail' | 'butterfly' | 'hedgehog' | 'ladybird' | 'rabbit';
/** Everything that can cross the path: the moon moth is rare and never goes on a chart. */
export type Visitor = Species | 'moth';

export const SPECIES: readonly Species[] = [
  'frog',
  'snail',
  'butterfly',
  'hedgehog',
  'ladybird',
  'rabbit',
];
/** The field guide: a sticker for every species counted, the moon moth last. */
export const STICKERS: readonly Visitor[] = [...SPECIES, 'moth'];

/** How a sheet's numbers are shown: tally marks, a picture chart or a bar chart. */
export type ChartKind = 'tally' | 'picture' | 'bar';
/**
 * `together` and `fewer` are the two-step questions: how many more two creatures together are
 * than a third, and how many fewer the third is than the two together.
 */
export type QuestionKind =
  | 'howMany'
  | 'most'
  | 'least'
  | 'more'
  | 'pair'
  | 'total'
  | 'together'
  | 'fewer';
/** How many creatures one picture stands for, or the step between the bar axis labels. */
export type ChartScale = 1 | 2 | 5 | 10;

/** One page of Fern's notebook: a count (or Fern's finished sheet), a chart and questions. */
export interface SheetPlan {
  /** The child counts the creatures crossing; false: Fern hands over a finished sheet. */
  readonly count: boolean;
  readonly chart: ChartKind;
  /** The child draws the chart from the tally before the questions. */
  readonly draw: boolean;
  /** How many creatures one picture stands for, or the step between the bar axis labels. */
  readonly scale: ChartScale;
  /** Fern draws the chart from the tally with one row wrong, and the child finds and fixes it. */
  readonly fix?: boolean;
  /** Categories on the sheet. */
  readonly kinds: number;
  /** Smallest and biggest number per category. */
  readonly min: number;
  readonly max: number;
  /** Numbers on Fern's finished sheets are multiples of this. */
  readonly step?: number;
  readonly questions: readonly QuestionKind[];
}

export interface MeadowStage {
  readonly stage: number;
  /** The topic the level sits in on the games hub. */
  readonly group: MessageKey;
  /** The worked example on the level card. */
  readonly example: string;
  readonly sheets: readonly SheetPlan[];
  /** Species the level picks from, first ones first. */
  readonly species: readonly Species[];
  /** Stars the round needs to count as mastered. */
  readonly masteryStars: 2 | 3;
}

/** Three first-try answers in a row bring out the fireflies: points double until a slip. */
export const FIREFLY_STREAK = 3;
/** About one count in four, the moon moth flutters past. */
export const MOTH_CHANCE = 0.28;

const count = (
  chart: ChartKind,
  scale: ChartScale,
  kinds: number,
  min: number,
  max: number,
  questions: readonly QuestionKind[],
): SheetPlan => ({
  count: true,
  chart,
  draw: chart !== 'tally',
  scale,
  kinds,
  min,
  max,
  questions,
});
const read = (
  chart: ChartKind,
  scale: ChartScale,
  kinds: number,
  min: number,
  max: number,
  questions: readonly QuestionKind[],
  step = 1,
): SheetPlan => ({
  count: false,
  chart,
  draw: false,
  scale,
  kinds,
  min,
  max,
  step,
  questions,
});
/** Fern's mix-up: she draws this sheet's chart herself, with one row wrong. */
const fix = (plan: SheetPlan): SheetPlan => ({ ...plan, draw: plan.chart !== 'tally', fix: true });

export const meadowStages: readonly MeadowStage[] = [
  {
    stage: 1,
    group: 'meadowTallyTopic',
    example: '5 + 2 = 7',
    species: ['frog', 'snail', 'butterfly'],
    masteryStars: 2,
    sheets: [
      count('tally', 1, 3, 2, 6, ['howMany', 'most', 'howMany']),
      count('tally', 1, 3, 2, 7, ['howMany', 'least', 'howMany']),
      read('tally', 1, 3, 3, 9, ['howMany', 'most', 'howMany']),
    ],
  },
  {
    stage: 2,
    group: 'meadowTallyTopic',
    example: '5 + 5 + 2 = 12',
    species: ['frog', 'snail', 'butterfly', 'hedgehog'],
    masteryStars: 2,
    sheets: [
      count('tally', 1, 3, 2, 7, ['howMany', 'most', 'pair']),
      read('tally', 1, 4, 4, 14, ['howMany', 'howMany', 'most']),
      read('tally', 1, 4, 5, 17, ['howMany', 'least', 'howMany']),
    ],
  },
  {
    stage: 3,
    group: 'meadowPictureTopic',
    example: '🐸🐸🐸 = 3',
    species: ['frog', 'snail', 'butterfly', 'hedgehog'],
    masteryStars: 2,
    sheets: [
      count('picture', 1, 3, 2, 7, ['howMany', 'most', 'howMany']),
      count('picture', 1, 3, 2, 7, ['least', 'howMany', 'pair']),
      read('picture', 1, 4, 2, 9, ['howMany', 'most', 'howMany']),
    ],
  },
  {
    stage: 4,
    group: 'meadowPictureTopic',
    example: '🐸 = 2',
    species: ['frog', 'snail', 'butterfly', 'hedgehog', 'ladybird'],
    masteryStars: 2,
    sheets: [
      count('picture', 2, 3, 3, 9, ['howMany', 'most', 'howMany']),
      count('picture', 2, 3, 3, 9, ['howMany', 'least', 'pair']),
      read('picture', 2, 4, 4, 16, ['howMany', 'howMany', 'most']),
    ],
  },
  {
    stage: 5,
    group: 'meadowBarTopic',
    example: '0 · 1 · 2 · 3 · 4',
    species: ['frog', 'snail', 'butterfly', 'hedgehog', 'ladybird', 'rabbit'],
    masteryStars: 2,
    sheets: [
      count('bar', 1, 3, 2, 8, ['howMany', 'most', 'howMany']),
      count('bar', 1, 3, 2, 8, ['howMany', 'least', 'pair']),
      read('bar', 1, 4, 2, 10, ['howMany', 'most', 'howMany']),
    ],
  },
  {
    stage: 6,
    group: 'meadowBarTopic',
    example: '7 > 5 > 2',
    species: ['frog', 'snail', 'butterfly', 'hedgehog', 'ladybird', 'rabbit'],
    masteryStars: 2,
    sheets: [
      count('bar', 1, 4, 2, 6, ['most', 'least', 'howMany']),
      read('bar', 1, 4, 2, 10, ['least', 'howMany', 'most', 'howMany']),
      read('bar', 1, 5, 2, 12, ['most', 'howMany', 'least', 'howMany']),
    ],
  },
  {
    stage: 7,
    group: 'meadowBarTopic',
    example: '0 · 5 · 10 · 15',
    species: ['frog', 'snail', 'butterfly', 'hedgehog', 'ladybird', 'rabbit'],
    masteryStars: 2,
    sheets: [
      count('bar', 2, 3, 3, 10, ['howMany', 'most', 'howMany']),
      read('bar', 2, 4, 3, 20, ['howMany', 'least', 'howMany']),
      read('bar', 5, 4, 5, 40, ['howMany', 'most', 'howMany'], 5),
    ],
  },
  {
    stage: 8,
    group: 'meadowQuestionTopic',
    example: '7 − 4 = 3',
    species: ['frog', 'snail', 'butterfly', 'hedgehog', 'ladybird', 'rabbit'],
    masteryStars: 2,
    sheets: [
      count('bar', 1, 3, 2, 9, ['more', 'howMany', 'more']),
      count('bar', 1, 3, 2, 9, ['most', 'more', 'more']),
      read('bar', 2, 4, 3, 18, ['more', 'least', 'more']),
    ],
  },
  {
    stage: 9,
    group: 'meadowQuestionTopic',
    example: '4 + 6 = 10',
    species: ['frog', 'snail', 'butterfly', 'hedgehog', 'ladybird', 'rabbit'],
    masteryStars: 2,
    sheets: [
      count('bar', 1, 3, 2, 7, ['pair', 'howMany', 'total']),
      count('bar', 1, 3, 2, 7, ['total', 'more', 'pair']),
      read('bar', 2, 3, 3, 16, ['pair', 'total', 'more']),
    ],
  },
  // Fern's mix-up and the two-step questions come before Ranger master, which mixes them in.
  {
    stage: 11,
    group: 'meadowQuestionTopic',
    example: '✗ → ✓',
    species: ['frog', 'snail', 'butterfly', 'hedgehog', 'ladybird', 'rabbit'],
    masteryStars: 2,
    sheets: [
      fix(count('picture', 2, 3, 3, 9, ['howMany', 'most', 'more'])),
      fix(read('bar', 2, 4, 3, 16, ['howMany', 'least', 'more'])),
      fix(read('picture', 2, 4, 2, 12, ['most', 'howMany', 'pair'])),
    ],
  },
  {
    stage: 12,
    group: 'meadowQuestionTopic',
    example: '40 + 30 − 50',
    species: ['frog', 'snail', 'butterfly', 'hedgehog', 'ladybird', 'rabbit'],
    masteryStars: 2,
    sheets: [
      count('bar', 2, 3, 3, 9, ['more', 'together', 'fewer']),
      read('bar', 5, 4, 5, 40, ['together', 'howMany', 'fewer'], 5),
      read('bar', 10, 4, 10, 100, ['howMany', 'together', 'fewer'], 10),
    ],
  },
  {
    stage: 10,
    group: 'meadowQuestionTopic',
    example: '★★★',
    species: ['frog', 'snail', 'butterfly', 'hedgehog', 'ladybird', 'rabbit'],
    masteryStars: 3,
    sheets: [
      count('picture', 2, 3, 3, 9, ['most', 'more', 'total']),
      count('bar', 2, 4, 2, 7, ['pair', 'together', 'least']),
      fix(read('bar', 5, 4, 5, 20, ['howMany', 'fewer', 'more'], 5)),
    ],
  },
];

export const TOTAL_STAGES = meadowStages.length;

export const meadowLevels: readonly Level[] = meadowStages.map((stage) => ({
  id: `meadow-${stage.stage}`,
  example: stage.example,
  title: `meadow${stage.stage}` as MessageKey,
  description: `meadow${stage.stage}Help` as MessageKey,
  skills: ['data', ...new Set(stage.sheets.map((sheet) => sheet.chart))],
  format: 'meadow',
  group: stage.group,
}));

export function meadowStage(id: string | null | undefined): MeadowStage | undefined {
  const match = /^meadow-([1-9]\d*)$/.exec(id ?? '');
  return match ? meadowStages.find((stage) => stage.stage === Number(match[1])) : undefined;
}

export function meadowPosition(stage: MeadowStage): number {
  return meadowStages.indexOf(stage) + 1;
}

/** A small seeded random, so tests and screenshots can replay one round. */
export function seeded(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const int = (random: Random, min: number, max: number) =>
  min + Math.floor(random() * (max - min + 1));

export function shuffle<T>(random: Random, items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** A sheet as it is played: which creatures, and the true number of each. */
export interface Sheet {
  readonly plan: SheetPlan;
  readonly kinds: readonly Species[];
  /** How many of each crossed (count sheets) or Fern's numbers (finished sheets). */
  readonly values: readonly number[];
  /** Count sheets: the order the creatures cross in, as indexes into `kinds`. */
  readonly order: readonly number[];
  /** Count sheets: after this many creatures the moon moth flutters past; -1 when it stays away. */
  readonly moth: number;
}

/** Most creatures a count may have, so a count stays under a minute at the normal pace. */
const COUNT_LIMIT = 21;

/**
 * Numbers for a sheet: within the plan's range, with one clear biggest and one clear smallest,
 * all different where the range allows it, and a count short enough to play.
 */
export function sheetValues(plan: SheetPlan, random: Random): number[] {
  const step = plan.step ?? 1;
  const low = Math.ceil(plan.min / step);
  const high = Math.floor(plan.max / step);
  for (let attempt = 0; attempt < 200; attempt++) {
    const values = Array.from({ length: plan.kinds }, () => int(random, low, high) * step);
    const sorted = [...values].sort((a, b) => a - b);
    const distinct = new Set(values).size === values.length;
    const clear = sorted[0] < sorted[1] && sorted.at(-1)! > sorted.at(-2)!;
    const total = values.reduce((sum, n) => sum + n, 0);
    if ((distinct || high - low + 1 < plan.kinds) && clear && (!plan.count || total <= COUNT_LIMIT))
      return values;
  }
  // A plain fallback the range always allows: evenly spread numbers.
  return Array.from({ length: plan.kinds }, (_, i) =>
    Math.min(plan.max, plan.min + i * Math.max(1, Math.floor((plan.max - plan.min) / plan.kinds))),
  );
}

/** The crossing order: every creature once, shuffled, never four of a kind in a row. */
export function crossingOrder(values: readonly number[], random: Random): number[] {
  const all = values.flatMap((n, kind) => Array.from({ length: n }, () => kind));
  let order = shuffle(random, all);
  for (let attempt = 0; attempt < 20 && hasRun(order, 4); attempt++) order = shuffle(random, all);
  return order;
}

const hasRun = (order: readonly number[], length: number) =>
  order.some(
    (kind, i) => i + length <= order.length && order.slice(i, i + length).every((k) => k === kind),
  );

/** The three sheets of a round, in order: the level's counts, then Fern's finished sheet. */
export function createRound(stage: MeadowStage, random: Random = Math.random): Sheet[] {
  return stage.sheets.map((plan, index) => {
    // The first sheet keeps to the level's first species, so the start feels familiar.
    const pool = index === 0 ? stage.species.slice(0, Math.max(plan.kinds, 3)) : stage.species;
    const kinds = shuffle(random, pool).slice(0, plan.kinds);
    const values = sheetValues(plan, random);
    const order = plan.count ? crossingOrder(values, random) : [];
    const moth =
      plan.count && random() < MOTH_CHANCE ? int(random, 2, Math.max(2, order.length - 3)) : -1;
    return { plan, kinds, values, order, moth };
  });
}

/** One of Fern's questions, worked out from the numbers on the chart. */
export interface Question {
  readonly kind: QuestionKind;
  /** The category asked about (howMany, more, pair; together and fewer: the first of the two). */
  readonly a: number;
  /** The second category (more: the smaller one; pair; together and fewer: the second). */
  readonly b: number;
  /** together and fewer: the creature the two together are compared with. */
  readonly c?: number;
  /** The number to type, or for most/least the category to pick. */
  readonly answer: number;
}

const unique = (values: readonly number[], target: number) =>
  values.filter((value) => value === target).length === 1;

/**
 * Fern's questions for a sheet, from the numbers the chart shows: the child's own tally on a
 * count. A question the numbers can't answer cleanly (a tie for most, two equal bars for "how
 * many more") turns into "how many" about a category not asked yet.
 */
export function makeQuestions(
  kinds: readonly QuestionKind[],
  values: readonly number[],
  random: Random,
): Question[] {
  const n = values.length;
  const asked = new Set<number>();
  const fresh = () => {
    const free = shuffle(
      random,
      values.map((_, i) => i).filter((i) => !asked.has(i)),
    );
    const pick = free[0] ?? int(random, 0, n - 1);
    asked.add(pick);
    return pick;
  };
  const howMany = (): Question => {
    const a = fresh();
    return { kind: 'howMany', a, b: -1, answer: values[a] };
  };
  return kinds.map((kind) => {
    switch (kind) {
      case 'most':
      case 'least': {
        const target = kind === 'most' ? Math.max(...values) : Math.min(...values);
        if (!unique(values, target)) return howMany();
        const a = values.indexOf(target);
        return { kind, a, b: -1, answer: a };
      }
      case 'more': {
        const pairs = values
          .flatMap((x, i) => values.map((y, j) => [i, j, x - y] as const))
          .filter(([, , gap]) => gap > 0);
        if (!pairs.length) return howMany();
        const [a, b, gap] = pairs[int(random, 0, pairs.length - 1)];
        asked.add(a);
        asked.add(b);
        return { kind, a, b, answer: gap };
      }
      case 'pair': {
        const [a, b] = shuffle(
          random,
          values.map((_, i) => i),
        );
        asked.add(a);
        asked.add(b);
        return { kind, a, b, answer: values[a] + values[b] };
      }
      case 'total':
        return { kind, a: -1, b: -1, answer: values.reduce((sum, value) => sum + value, 0) };
      case 'together':
      case 'fewer': {
        const triples = twoStepTriples(values);
        if (!triples.length) return howMany();
        const [a, b, c] = triples[int(random, 0, triples.length - 1)];
        [a, b, c].forEach((i) => asked.add(i));
        return { kind, a, b, c, answer: values[a] + values[b] - values[c] };
      }
      default:
        return howMany();
    }
  });
}

/**
 * Every way to ask a two-step question about a chart: two creatures (a before b) together against
 * a third, c, where the two together are more than c.
 */
export function twoStepTriples(values: readonly number[]): [number, number, number][] {
  const n = values.length;
  const triples: [number, number, number][] = [];
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++)
      for (let c = 0; c < n; c++)
        if (c !== a && c !== b && values[a] + values[b] > values[c]) triples.push([a, b, c]);
  return triples;
}

/** What a wrong answer lights up, and the hint that goes with it. Never the number itself. */
export interface Help {
  readonly key:
    | 'helpHowMany'
    | 'helpHowManyTally'
    | 'helpHowManyPicture'
    | 'helpPictureKey'
    | 'helpHalfPicture'
    | 'helpBarScale'
    | 'helpMost'
    | 'helpLeast'
    | 'helpMore'
    | 'helpMoreAdded'
    | 'helpMoreBigger'
    | 'helpPair'
    | 'helpTotal'
    | 'helpTwoStep'
    | 'helpTwoStepAdded'
    | 'helpTwoStepForgot';
  /** Categories to light on the chart. */
  readonly highlight: readonly number[];
  /** Show the gap marker between two bars (how many more). */
  readonly gap: boolean;
  /** helpTwoStepForgot: the creature left out of the "together" step. */
  readonly forgot?: number;
}

/**
 * The help for a wrong answer. It says where to look and how to work it out, and lights the bars
 * or rows that matter; it never shows the result. The classic slips on a scaled chart (counting
 * the pictures or the lines instead of reading the key or the numbers, leaving out the half
 * picture) and on "how many more" (adding, or typing the bigger number) each get their own rule.
 */
export function questionHelp(
  question: Question,
  chart: ChartKind,
  given: number,
  values: readonly number[],
  scale = 1,
): Help {
  switch (question.kind) {
    case 'howMany': {
      const value = values[question.a];
      const highlight = [question.a];
      if (chart === 'tally') return { key: 'helpHowManyTally', highlight, gap: false };
      if (chart === 'picture') {
        const { whole, half } = pictureCount(value, scale);
        const pictures = whole + (half ? 1 : 0);
        const key =
          scale > 1 && (given === pictures || given === whole) && given !== value
            ? 'helpPictureKey'
            : half && given === whole * scale
              ? 'helpHalfPicture'
              : 'helpHowManyPicture';
        return { key, highlight, gap: false };
      }
      const lines = value / scale;
      const counted =
        scale > 1 && given !== value && (given === Math.floor(lines) || given === Math.ceil(lines));
      return { key: counted ? 'helpBarScale' : 'helpHowMany', highlight, gap: false };
    }
    case 'most':
      return { key: 'helpMost', highlight: [], gap: false };
    case 'least':
      return { key: 'helpLeast', highlight: [], gap: false };
    case 'more':
      return {
        // Adding the two, or typing the bigger number, are the classic slips: say so without
        // giving the gap.
        key:
          given === values[question.a] + values[question.b]
            ? 'helpMoreAdded'
            : given === values[question.a]
              ? 'helpMoreBigger'
              : 'helpMore',
        highlight: [question.a, question.b],
        gap: true,
      };
    case 'pair':
      return { key: 'helpPair', highlight: [question.a, question.b], gap: false };
    case 'together':
    case 'fewer': {
      // Step one done but not step two, or one of the two creatures left out: name the step,
      // never its result.
      const [a, b, c] = [values[question.a], values[question.b], values[question.c ?? -1] ?? 0];
      const highlight = [question.a, question.b, question.c ?? -1].filter((i) => i >= 0);
      if (given === a + b) return { key: 'helpTwoStepAdded', highlight, gap: false };
      if (given === Math.abs(a - c) && given !== question.answer)
        return { key: 'helpTwoStepForgot', highlight, gap: false, forgot: question.b };
      if (given === Math.abs(b - c) && given !== question.answer)
        return { key: 'helpTwoStepForgot', highlight, gap: false, forgot: question.a };
      return { key: 'helpTwoStep', highlight, gap: false };
    }
    default:
      return { key: 'helpTotal', highlight: values.map((_, i) => i), gap: false };
  }
}

/**
 * One more question like a missed one, so the rule gets used right after the hint: the same kind
 * about other creatures where the chart has them (most and least swap, a missed total asks for a
 * pair). Never the same question again.
 */
export function encoreQuestion(
  missed: Question,
  values: readonly number[],
  random: Random,
): Question {
  const others = (taken: readonly number[]) =>
    shuffle(
      random,
      values.map((_, i) => i).filter((i) => !taken.includes(i)),
    );
  switch (missed.kind) {
    case 'howMany': {
      const a = others([missed.a])[0] ?? missed.a;
      return { kind: 'howMany', a, b: -1, answer: values[a] };
    }
    case 'most':
    case 'least': {
      const kind = missed.kind === 'most' ? 'least' : 'most';
      const [question] = makeQuestions([kind], values, random);
      return question;
    }
    case 'more': {
      const pairs = values
        .flatMap((x, i) => values.map((y, j) => [i, j, x - y] as const))
        .filter(([i, j, gap]) => gap > 0 && !(i === missed.a && j === missed.b));
      if (!pairs.length) return encoreQuestion({ ...missed, kind: 'howMany' }, values, random);
      const [a, b, gap] = pairs[int(random, 0, pairs.length - 1)];
      return { kind: 'more', a, b, answer: gap };
    }
    case 'together':
    case 'fewer': {
      const triples = twoStepTriples(values).filter(
        ([a, b, c]) => !(a === missed.a && b === missed.b && c === missed.c),
      );
      if (!triples.length) return encoreQuestion({ ...missed, kind: 'howMany' }, values, random);
      const [a, b, c] = triples[int(random, 0, triples.length - 1)];
      return { kind: missed.kind, a, b, c, answer: values[a] + values[b] - values[c] };
    }
    default: {
      const pairs = values
        .flatMap((_, i) => values.map((__, j) => [i, j] as const))
        .filter(
          ([i, j]) =>
            i < j &&
            !(
              missed.kind === 'pair' &&
              [missed.a, missed.b].includes(i) &&
              [missed.a, missed.b].includes(j)
            ),
        );
      const [a, b] = pairs[int(random, 0, pairs.length - 1)] ?? [0, 1];
      return { kind: 'pair', a, b, answer: values[a] + values[b] };
    }
  }
}

/** Points for each thing the child gets right; fireflies double answers and charts. */
export const POINTS = {
  counted: 2,
  chart: 15,
  chartLater: 5,
  answer: 10,
  answerLater: 4,
  moth: 20,
  page: 10,
} as const;

export function answerPoints(firstTry: boolean, fireflies: boolean, chart = false): number {
  const base = chart
    ? firstTry
      ? POINTS.chart
      : POINTS.chartLater
    : firstTry
      ? POINTS.answer
      : POINTS.answerLater;
  return base * (fireflies && firstTry ? 2 : 1);
}

/**
 * Stars from how many answers and charts were right first time: all but one for three, seven in
 * ten for two.
 */
export function roundStars(firstTries: number, tries: number): 1 | 2 | 3 {
  if (tries <= 0) return 1;
  if (tries - firstTries <= 1) return 3;
  return firstTries / tries >= 0.7 ? 2 : 1;
}

export function isMastered(stage: MeadowStage, stars: number): boolean {
  return stars >= stage.masteryStars;
}

/** The highest number on a chart's axis: the plan's biggest number, up to the next scale step. */
export function axisTop(plan: SheetPlan, values: readonly number[] = []): number {
  const top = Math.max(plan.max, ...values);
  return Math.ceil(top / plan.scale) * plan.scale;
}

/** Tally marks for a number: full bundles of five and the marks left over. */
export function tallyGroups(n: number): number[] {
  const groups = Array.from({ length: Math.floor(n / 5) }, () => 5);
  if (n % 5) groups.push(n % 5);
  return groups;
}

/** Pictures for a number on a picture chart: whole pictures, and whether a half one follows. */
export function pictureCount(n: number, scale: number): { whole: number; half: boolean } {
  return { whole: Math.floor(n / scale), half: scale > 1 && n % scale >= scale / 2 };
}

/** Snaps a value set on a picture chart: whole pictures, plus a half when the scale allows it. */
export function pictureValue(whole: number, half: boolean, scale: number): number {
  return whole * scale + (half && scale > 1 ? scale / 2 : 0);
}

/**
 * Fern's chart with one mistake, for the child to find: one row a step off (one picture, or one
 * line of the axis, too many or too few), never below 0 or past the top of the chart.
 */
export function mixUp(
  values: readonly number[],
  plan: SheetPlan,
  random: Random,
  top = axisTop(plan, values),
): number[] {
  const step = plan.scale > 1 ? plan.scale : random() < 0.5 ? 1 : 2;
  const options = values.flatMap((value, index) =>
    [value + step, value - step]
      .filter((wrong) => wrong >= 0 && wrong <= top)
      .map((wrong) => [index, wrong] as const),
  );
  const [index, wrong] = options[int(random, 0, options.length - 1)];
  return values.map((value, i) => (i === index ? wrong : value));
}

/** The categories whose drawn bar or row differs from the tally. */
export function chartMistakes(drawn: readonly number[], tally: readonly number[]): number[] {
  return tally.map((value, i) => (drawn[i] === value ? -1 : i)).filter((i) => i >= 0);
}
