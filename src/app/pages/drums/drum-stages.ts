import { DRUM_ORDER, drumLevels } from './drum-levels';

export type Random = () => number;

/**
 * What a verse does beyond counting on or back by one step:
 * - `turn`: at an arrow sign the numbers turn round and count the other way;
 * - `gaps`: some mushrooms ahead already show their number, so a gap is closed from both sides;
 * - `middle`: a call that asks for the number between two others;
 * - `cycle`: two jumps take turns, a big one and a little one;
 * - `grow`, `shrink`: every jump is one bigger, or one smaller, than the last;
 * - `lanes`: two songs take turns, each on drums of its own colour.
 */
export type DrumTwist = 'turn' | 'gaps' | 'middle' | 'cycle' | 'grow' | 'shrink' | 'lanes';

/** One run of mushrooms: a path that counts on or back, or the call-and-response verse. */
export interface VerseSpec {
  readonly kind: 'path' | 'call';
  /** Signed steps; a path picks one, every call picks its own. */
  readonly steps: readonly number[];
  /** Where a path starts, or a call's first number, for the picked step. */
  readonly start: (random: Random, step: number) => number;
  /** Questions in the verse; a path stops early rather than leave the level's range. */
  readonly answers: number;
  /** Pom hops the first steps by himself first, so the child sees the pattern. */
  readonly demo: boolean;
  readonly twist?: DrumTwist;
  /** `turn`: the hops between two signs. `gaps`: the questions between two numbers that show. */
  readonly every?: number;
  /** `cycle`: the jump that takes turns with the first. `lanes`: the second song's step. */
  readonly other?: number;
  /** `lanes`: where the second song starts. */
  readonly otherStart?: (random: Random) => number;
}

/** One level of the mushroom drums. */
export interface DrumStage {
  /** The level's number in its address; its place among the levels is another matter. */
  readonly stage: number;
  /** The worked example on the level card: "7, 17, 27 …". */
  readonly example: string;
  /** The smallest and largest number on a mushroom. */
  readonly min: number;
  readonly max: number;
  /** Answer buttons per mushroom. */
  readonly choices: 3 | 4;
  readonly verses: readonly [VerseSpec, VerseSpec, VerseSpec];
  /** Steps for the drum solo. */
  readonly solo: readonly number[];
  /** Mastery needs three stars rather than two. */
  readonly strict?: boolean;
  /** The first number on the hundred chart, when it is not 1. */
  readonly first?: number;
  /** What one cell of the chart is worth, and the grain of the level's numbers: 10 up to 1,000. */
  readonly unit?: 10;
}

export const VERSES = 3;
export const SOLO_LENGTH = 4;
/** Calls in the call-and-response verse; every fourth asks for the number before. */
export const CALLS = 8;

export const int = (random: Random, min: number, max: number) =>
  min + Math.floor(random() * (max - min + 1));
export const pick = <T>(random: Random, items: readonly T[]): T =>
  items[int(random, 0, items.length - 1)];
/** A random multiple of `step` from `min` to `max`. */
const multiple = (random: Random, step: number, min: number, max: number) =>
  step * int(random, Math.ceil(min / step), Math.floor(max / step));
/** A number from `min` to `max` that is not a multiple of `step`. */
function offPattern(random: Random, step: number, min: number, max: number) {
  for (let tries = 0; tries < 50; tries++) {
    const value = int(random, min, max);
    if (value % step !== 0) return value;
  }
  return min + 1;
}

const fixed = (value: number) => () => value;

const path = (
  steps: readonly number[],
  start: VerseSpec['start'],
  answers: number,
  demo = true,
): VerseSpec => ({ kind: 'path', steps, start, answers, demo });
const call = (steps: readonly number[], start: VerseSpec['start']): VerseSpec => ({
  kind: 'call',
  steps,
  start,
  answers: CALLS,
  demo: true,
});
/** A path with a twist: eight questions, after enough hops by Pom to see it. */
const twisted = (
  twist: DrumTwist,
  steps: readonly number[],
  start: VerseSpec['start'],
  more: Partial<VerseSpec> = {},
): VerseSpec => ({ ...path(steps, start, 8), twist, ...more });

const level = (stage: number) => ({
  stage,
  example: String(drumLevels.find(({ id }) => id === `drums-${stage}`)!.example),
});

const STAGES: readonly DrumStage[] = [
  {
    ...level(1),
    min: 0,
    max: 100,
    choices: 3,
    verses: [
      path([10], fixed(0), 8),
      path([10], fixed(0), 10, false),
      call([10], (random) => multiple(random, 10, 0, 80)),
    ],
    solo: [10],
  },
  {
    ...level(2),
    min: 0,
    max: 100,
    choices: 3,
    verses: [
      path([5], fixed(0), 8),
      path([5], fixed(50), 8),
      call([5], (random) => multiple(random, 5, 0, 90)),
    ],
    solo: [5],
  },
  {
    ...level(3),
    min: 0,
    max: 60,
    choices: 3,
    verses: [
      path([2], fixed(0), 10),
      path([2], fixed(30), 10),
      call([2], (random) => multiple(random, 2, 0, 56)),
    ],
    solo: [2],
  },
  {
    ...level(4),
    min: 0,
    max: 99,
    choices: 4,
    verses: [
      path([10], (random) => int(random, 1, 9), 7),
      path([10], (random) => int(random, 1, 9), 9, false),
      call([10], (random) => offPattern(random, 10, 1, 79)),
    ],
    solo: [10],
  },
  {
    ...level(5),
    min: 0,
    max: 99,
    choices: 4,
    verses: [
      path([2], (random) => 2 * int(random, 0, 4) + 1, 10),
      path([2], (random) => 2 * int(random, 15, 30) + 1, 10, false),
      call([2], (random) => 2 * int(random, 0, 47) + 1),
    ],
    solo: [2],
  },
  {
    ...level(6),
    min: 0,
    max: 99,
    choices: 4,
    verses: [
      path([5], (random) => offPattern(random, 5, 1, 9), 10),
      path([5], (random) => offPattern(random, 5, 21, 44), 10, false),
      call([5], (random) => offPattern(random, 5, 1, 89)),
    ],
    solo: [5],
  },
  {
    ...level(7),
    min: 0,
    max: 99,
    choices: 4,
    verses: [
      path([-10], (random) => int(random, 91, 99), 7),
      path([-10], (random) => int(random, 91, 99), 9, false),
      call([-10], (random) => offPattern(random, 10, 21, 99)),
    ],
    solo: [-10],
  },
  {
    ...level(8),
    min: 0,
    max: 100,
    choices: 4,
    verses: [
      path([-2], (random) => multiple(random, 2, 40, 60), 10),
      path([-5], (random) => multiple(random, 5, 90, 100), 10),
      call([-2, -5], (random, step) => multiple(random, -step, 20, 100)),
    ],
    solo: [-2, -5],
  },
  {
    ...level(9),
    min: 0,
    max: 99,
    choices: 4,
    verses: [
      // Starts a few above a ten, so the run crosses back over it.
      path([-1], (random) => 10 * int(random, 3, 8) + int(random, 5, 7), 10),
      path([-10], (random) => int(random, 90, 99), 7),
      // Calls start just above a ten, or anywhere for tens.
      call([-1, -10], (random, step) =>
        step === -1 ? 10 * int(random, 2, 9) + int(random, 1, 2) : int(random, 30, 99),
      ),
    ],
    solo: [-1, -10],
  },
  {
    ...level(10),
    min: 0,
    max: 36,
    choices: 4,
    verses: [
      path([3], fixed(0), 10),
      path([-3], fixed(30), 8),
      call([3, -3], (random) => multiple(random, 3, 0, 30)),
    ],
    solo: [3],
  },
  {
    ...level(11),
    min: 0,
    max: 48,
    choices: 4,
    verses: [
      path([4], fixed(0), 10),
      path([-4], fixed(40), 8),
      call([4, -4], (random) => multiple(random, 4, 0, 40)),
    ],
    solo: [4],
  },
  {
    ...level(12),
    min: 0,
    max: 120,
    choices: 4,
    verses: [
      // Tens past 100 from an awkward start, the move behind 87 + 20.
      path(
        [10, 5],
        (random, step) =>
          step === 10 ? offPattern(random, 10, 11, 29) : offPattern(random, 5, 51, 64),
        8,
      ),
      path(
        [-2, -3, -4, -5, -10],
        (random, step) => (step === -10 ? int(random, 101, 119) : int(random, 60, 100)),
        10,
      ),
      call([2, 3, 4, 5, 10, -2, -3, -4, -5, -10], (random) => int(random, 20, 110)),
    ],
    solo: [10, 5, -10],
    strict: true,
  },
  // There and back: an arrow sign turns the numbers round.
  {
    ...level(13),
    min: 0,
    max: 100,
    choices: 3,
    verses: [
      twisted('turn', [10], fixed(0), { every: 5 }),
      twisted('turn', [5], (random) => multiple(random, 5, 10, 60), { every: 4 }),
      twisted('turn', [2, 5, 10], (random, step) => multiple(random, step, 10, 60), { every: 3 }),
    ],
    solo: [10, -10],
  },
  // Gaps: numbers on both sides, and the middle of two.
  {
    ...level(14),
    min: 0,
    max: 100,
    choices: 3,
    verses: [
      twisted('gaps', [5], fixed(0), { every: 1 }),
      twisted('gaps', [2], (random) => multiple(random, 2, 10, 40), { every: 2 }),
      { ...call([2, 5, 10], (random, step) => multiple(random, step, 0, 80)), twist: 'middle' },
    ],
    solo: [5, 2],
  },
  // Over the hundred: the chart shows 51 to 150.
  {
    ...level(15),
    min: 51,
    max: 150,
    choices: 4,
    first: 51,
    verses: [
      path([10], fixed(60), 8),
      path(
        [2, 5],
        (random, step) => multiple(random, step, step === 2 ? 88 : 75, step === 2 ? 94 : 85),
        8,
      ),
      call([1, 2, 5, 10], (random, step) =>
        step === 5 ? multiple(random, 5, 90, 120) : int(random, 101 - 2 * step, 119),
      ),
    ],
    solo: [10, 5],
  },
  // Big jump, little jump.
  {
    ...level(16),
    min: 0,
    max: 99,
    choices: 4,
    verses: [
      twisted('cycle', [10], (random) => int(random, 2, 8), { other: 1 }),
      twisted('cycle', [10], (random) => int(random, 3, 19), { other: -1 }),
      twisted('cycle', [-10], (random) => int(random, 71, 98), { other: 1 }),
    ],
    solo: [10, -10],
  },
  // Nines: ten on, one back, and a diagonal on the chart.
  {
    ...level(17),
    min: 0,
    max: 99,
    choices: 4,
    verses: [
      path([9], fixed(0), 9),
      path([-9], fixed(99), 8),
      call([9, -9], (random, step) => int(random, step > 0 ? 1 : 19, step > 0 ? 80 : 98)),
    ],
    solo: [9],
  },
  // Up to a thousand: hundreds go like tens, and every cell of the chart is worth ten.
  {
    ...level(18),
    min: 0,
    max: 1000,
    choices: 4,
    unit: 10,
    verses: [
      path([100], fixed(0), 8),
      path([100], (random) => multiple(random, 10, 10, 90), 8),
      call([100, 50, 20, 10, -100, -50], (random, step) =>
        step === 10
          ? 100 * int(random, 1, 9) - 10 * int(random, 0, 2)
          : step === 20
            ? 100 * int(random, 1, 8) - 20 * int(random, 0, 2)
            : multiple(random, Math.abs(step), step > 0 ? 0 : 200, step > 0 ? 800 : 1000),
      ),
    ],
    solo: [100, 50],
  },
  // The jumps grow, and shrink again.
  {
    ...level(19),
    min: 0,
    max: 100,
    choices: 4,
    verses: [
      twisted('grow', [1], fixed(1)),
      twisted('grow', [1], (random) => int(random, 5, 30)),
      // Seven questions: the last jump is one back.
      twisted('shrink', [-10], (random) => int(random, 60, 100), { answers: 7 }),
    ],
    solo: [5, 10],
  },
  // Two songs at once.
  {
    ...level(20),
    min: 0,
    max: 100,
    choices: 4,
    verses: [
      twisted('lanes', [10], fixed(10), { other: 1, otherStart: fixed(1) }),
      twisted('lanes', [5], (random) => multiple(random, 5, 0, 20), {
        other: -2,
        otherStart: (random) => multiple(random, 2, 60, 80),
      }),
      twisted('lanes', [-10], (random) => int(random, 81, 99), {
        other: 3,
        otherStart: fixed(0),
      }),
    ],
    solo: [10, 5],
  },
];

/** The levels in the order they are played. */
export const drumStages: readonly DrumStage[] = DRUM_ORDER.map((number) =>
  STAGES.find(({ stage }) => stage === number)!,
);

/** Rows of ten the level's chart needs. */
export const chartRows = ({ max, first, unit }: DrumStage) =>
  first || unit ? 10 : Math.ceil(Math.max(100, max) / 10);

export const TOTAL_STAGES = drumStages.length;

export function drumStage(id: string | null | undefined): DrumStage | undefined {
  const match = /^drums-([1-9]\d*)$/.exec(id ?? '');
  return match ? drumStages.find((stage) => stage.stage === Number(match[1])) : undefined;
}
