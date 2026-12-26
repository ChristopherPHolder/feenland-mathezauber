import { weaverLevels } from './weaver-levels';

// What the turns of every level are. It loads with the game, not with the level list; what makes
// and judges the turns is in `weaver-tasks.ts`.

/** How one turn of a level is made. Letters stand for beads: `AAB` is two of one, then another. */
export type Recipe =
  | {
      readonly kind: 'next';
      readonly shape: string;
      readonly blanks: number;
      /** Adds a bead to the basket that is not on the ribbon. */
      readonly extra?: boolean;
    }
  | {
      readonly kind: 'mend';
      readonly shape: string;
      /** The wrong bead is one the ribbon has nowhere else, so it stands out. */
      readonly stranger?: boolean;
    }
  | {
      /** Beads are missing anywhere along the ribbon. */
      readonly kind: 'holes';
      readonly shape: string;
      readonly blanks: number;
      /** The very first bead is missing too. */
      readonly start: boolean;
    }
  | { readonly kind: 'piece'; readonly shape: string }
  | {
      /** Two ribbons: the lower one follows the upper one in other beads. */
      readonly kind: 'twin';
      readonly shape: string;
      /** Beads of the lower ribbon that show; every letter is among them. */
      readonly shown: number;
      /** The same beads below, but each stands for another one. */
      readonly traded: boolean;
    }
  | {
      readonly kind: 'mirror';
      readonly half: number;
      readonly sides: 'right' | 'both';
      /** The mirror also swaps two of the beads. */
      readonly swap?: boolean;
    }
  | { readonly kind: 'bunch'; readonly form: BunchForm; readonly blanks: number }
  | {
      readonly kind: 'build';
      readonly steps: readonly number[];
      /** Every step gets this many tiles more on top than the step before it did. */
      readonly grow?: number;
    }
  | {
      readonly kind: 'tall';
      readonly steps: readonly number[];
      readonly target: number;
      readonly grow?: number;
    }
  | { readonly kind: 'rule'; readonly op: 'add'; readonly by: readonly number[] }
  | { readonly kind: 'rule'; readonly op: 'double' | 'halve' }
  | {
      /** Two jumps that take turns. */
      readonly kind: 'rule';
      readonly op: 'turns';
      readonly jumps: readonly (readonly [number, number])[];
    }
  | {
      /** The first jump, and how much bigger each jump is than the last. */
      readonly kind: 'rule';
      readonly op: 'grow';
      readonly jumps: readonly (readonly [number, number])[];
    }
  | { readonly kind: 'place'; readonly shape: string; readonly targets: readonly number[] }
  | {
      /** How often does bead A come up to a place? */
      readonly kind: 'count';
      readonly shape: string;
      readonly targets: readonly number[];
    }
  | {
      /** A star every so many beads on two ribbons: where do two stars meet? */
      readonly kind: 'meet';
      readonly every: readonly [number, number];
    };

/**
 * How the bunches of a ribbon change. `one`: a single bead between bunches of 1, 2, 3, 4.
 * `both`: every bunch is one bigger than the last. `pair`: both kinds once, then twice, then
 * three times. `less`: a single bead between bunches of 4, 3, 2, 1.
 */
export type BunchForm = 'one' | 'both' | 'pair' | 'less';

export type DemoKind =
  | 'next'
  | 'holes'
  | 'mend'
  | 'piece'
  | 'twin'
  | 'mirror'
  | 'swap'
  | 'bunch'
  | 'build'
  | 'rule'
  | 'turns'
  | 'double'
  | 'grow'
  | 'place'
  | 'count'
  | 'meet';

export interface WeaverStage {
  readonly stage: number;
  readonly turns: readonly Recipe[];
  readonly example: string;
  readonly demo: DemoKind;
  readonly masteryStars: 2 | 3;
}

const next = (shape: string, blanks: number, extra = false): Recipe => ({
  kind: 'next',
  shape,
  blanks,
  extra,
});
const mend = (shape: string, stranger = false): Recipe => ({ kind: 'mend', shape, stranger });
const piece = (shape: string): Recipe => ({ kind: 'piece', shape });
const mirror = (half: number, sides: 'right' | 'both' = 'right'): Recipe => ({
  kind: 'mirror',
  half,
  sides,
});
const build = (...steps: number[]): Recipe => ({ kind: 'build', steps });
const tall = (target: number, ...steps: number[]): Recipe => ({ kind: 'tall', steps, target });
const add = (...by: number[]): Recipe => ({ kind: 'rule', op: 'add', by });
const double: Recipe = { kind: 'rule', op: 'double' };
const halve: Recipe = { kind: 'rule', op: 'halve' };
const holes = (shape: string, blanks: number, start = false): Recipe => ({
  kind: 'holes',
  shape,
  blanks,
  start,
});
const twin = (shape: string, shown: number, traded = false): Recipe => ({
  kind: 'twin',
  shape,
  shown,
  traded,
});
const magic = (half: number, sides: 'right' | 'both' = 'right'): Recipe => ({
  kind: 'mirror',
  half,
  sides,
  swap: true,
});
const bunch = (form: BunchForm, blanks: number): Recipe => ({ kind: 'bunch', form, blanks });
const turns = (...jumps: (readonly [number, number])[]): Recipe => ({
  kind: 'rule',
  op: 'turns',
  jumps,
});
const grow = (...jumps: (readonly [number, number])[]): Recipe => ({
  kind: 'rule',
  op: 'grow',
  jumps,
});
const buildMore = (...steps: number[]): Recipe => ({ kind: 'build', steps, grow: 1 });
const tallMore = (target: number, ...steps: number[]): Recipe => ({
  kind: 'tall',
  steps,
  target,
  grow: 1,
});
const count = (shape: string, ...targets: number[]): Recipe => ({ kind: 'count', shape, targets });
const meet = (...every: [number, number]): Recipe => ({ kind: 'meet', every });
const place = (shape: string, ...targets: number[]): Recipe => ({ kind: 'place', shape, targets });

/** Six turns and the festival ribbon, which pays double; then the film and the stars to master. */
const ROUNDS: Readonly<
  Record<number, readonly [turns: readonly Recipe[], demo: DemoKind, masteryStars: 2 | 3]>
> = {
  1: [
    [
      next('AB', 2),
      next('AB', 2),
      next('AAB', 2),
      next('AB', 3),
      next('ABB', 2),
      next('AAB', 3),
      next('ABB', 3),
    ],
    'next',
    2,
  ],
  2: [
    [
      next('ABC', 2),
      next('AAB', 3, true),
      next('ABC', 3, true),
      next('AABB', 3, true),
      next('ABBC', 3, true),
      next('AABC', 3, true),
      next('ABAC', 3, true),
    ],
    'next',
    2,
  ],
  3: [
    [
      mend('AB', true),
      mend('AAB', true),
      mend('AB'),
      mend('ABC'),
      mend('ABB'),
      mend('AAB'),
      mend('ABC'),
    ],
    'mend',
    2,
  ],
  4: [
    [
      piece('AB'),
      piece('AAB'),
      piece('ABC'),
      piece('ABB'),
      piece('AB'),
      piece('ABC'),
      piece('AAB'),
    ],
    'piece',
    2,
  ],
  5: [
    [
      piece('AABB'),
      piece('ABAC'),
      mend('AABB'),
      piece('AABC'),
      piece('ABBC'),
      piece('AAB'),
      piece('ABAC'),
    ],
    'piece',
    2,
  ],
  6: [[mirror(2), mirror(3), mirror(3), mirror(3), mirror(4), mirror(3), mirror(4)], 'mirror', 2],
  7: [
    [
      mirror(3, 'both'),
      mirror(3, 'both'),
      mirror(4, 'both'),
      mirror(4),
      mirror(4, 'both'),
      mirror(4, 'both'),
      mirror(4, 'both'),
    ],
    'mirror',
    2,
  ],
  8: [[build(1), build(2), build(2), build(3), tall(5, 1, 2), build(2, 3), tall(6, 2)], 'build', 2],
  9: [[add(2), add(3), add(5, 10), add(-2), add(4), add(-3), add(6, -5)], 'rule', 2],
  10: [[double, add(3, 4), double, halve, add(-4, -5), halve, double], 'double', 2],
  11: [
    [
      place('AB', 9, 10),
      place('AAB', 10),
      place('ABC', 10),
      place('AB', 11, 12),
      place('ABC', 11, 12, 13),
      place('AABB', 13, 14, 15),
      place('AAB', 20),
    ],
    'place',
    2,
  ],
  12: [
    [
      piece('ABAC'),
      add(3, 4, -3),
      mend('ABC'),
      tall(10, 1, 2),
      mirror(4, 'both'),
      place('ABC', 20),
      tall(10, 2),
    ],
    'place',
    3,
  ],
  13: [
    [
      holes('AB', 2),
      holes('AAB', 2),
      holes('ABC', 3),
      holes('AB', 3, true),
      holes('ABB', 3, true),
      holes('AABB', 3),
      holes('ABAC', 4, true),
    ],
    'holes',
    2,
  ],
  14: [
    [
      twin('AABAAB', 3),
      twin('ABBABB', 3),
      twin('ABCABC', 3),
      twin('AABBAB', 3),
      twin('AABABB', 3, true),
      twin('ABCBAC', 3),
      twin('ABCCBAB', 3, true),
    ],
    'twin',
    2,
  ],
  15: [
    [magic(3), magic(3), magic(3), magic(3, 'both'), magic(4), magic(4, 'both'), magic(4, 'both')],
    'swap',
    2,
  ],
  16: [
    [
      bunch('one', 3),
      bunch('one', 4),
      bunch('both', 3),
      bunch('pair', 3),
      bunch('less', 4),
      bunch('both', 4),
      bunch('pair', 4),
    ],
    'bunch',
    2,
  ],
  17: [
    [
      turns([2, 5], [1, 4]),
      turns([3, 1], [5, 1]),
      turns([5, -2], [6, -1]),
      turns([10, 1], [10, 2]),
      turns([4, -1], [5, -3]),
      turns([-5, 2], [-6, 1]),
      turns([10, -3], [10, -5]),
    ],
    'turns',
    2,
  ],
  18: [
    [
      buildMore(1, 2),
      buildMore(1),
      grow([1, 1], [2, 1]),
      grow([1, 2], [3, 2]),
      tallMore(6, 1),
      grow([5, 1], [5, 2]),
      tallMore(6, 2),
    ],
    'grow',
    2,
  ],
  19: [
    [
      count('AB', 10, 12),
      count('ABC', 12, 15),
      count('AAB', 12),
      count('AB', 13, 15),
      count('AABB', 14, 18),
      count('ABAC', 18, 17),
      count('AAB', 20),
    ],
    'count',
    2,
  ],
  20: [
    [meet(2, 3), meet(2, 5), meet(3, 4), meet(2, 7), count('AABC', 18, 20), meet(4, 6), meet(3, 5)],
    'meet',
    2,
  ],
};

/** The levels in the order they are played, which the level list sets. */
export const weaverStages: readonly WeaverStage[] = weaverLevels.map(({ id, example }) => {
  const stage = Number(id.slice('weaver-'.length));
  const [turns, demo, masteryStars] = ROUNDS[stage];
  return { stage, example: typeof example === 'string' ? example : '', turns, demo, masteryStars };
});

export const ROUND_LENGTH = 7;

export function weaverStage(id: string | null | undefined): WeaverStage | undefined {
  return weaverStages.find((stage) => `weaver-${stage.stage}` === id);
}
export const weaverPosition = (stage: WeaverStage): number => weaverStages.indexOf(stage) + 1;
