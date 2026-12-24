import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. What makes and judges the turns is in
// `weaver-tasks.ts`, which loads with the game.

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
  | { readonly kind: 'piece'; readonly shape: string }
  | { readonly kind: 'mirror'; readonly half: number; readonly sides: 'right' | 'both' }
  | { readonly kind: 'build'; readonly steps: readonly number[]; readonly shown?: number }
  | { readonly kind: 'tall'; readonly steps: readonly number[]; readonly target: number }
  | { readonly kind: 'rule'; readonly op: 'add'; readonly by: readonly number[] }
  | { readonly kind: 'rule'; readonly op: 'double' | 'halve' }
  | { readonly kind: 'place'; readonly shape: string; readonly targets: readonly number[] };

export type DemoKind = 'next' | 'mend' | 'piece' | 'mirror' | 'build' | 'rule' | 'double' | 'place';

export interface WeaverStage {
  readonly stage: number;
  readonly group: MessageKey;
  /** Six turns and the festival ribbon, which pays double. */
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
const place = (shape: string, ...targets: number[]): Recipe => ({ kind: 'place', shape, targets });

export const weaverStages: readonly WeaverStage[] = [
  {
    stage: 1,
    group: 'weaverRepeat',
    turns: [
      next('AB', 2),
      next('AB', 2),
      next('AAB', 2),
      next('AB', 3),
      next('ABB', 2),
      next('AAB', 3),
      next('ABB', 3),
    ],
    example: '● ▲ ● ▲ ● ?',
    demo: 'next',
    masteryStars: 2,
  },
  {
    stage: 2,
    group: 'weaverRepeat',
    turns: [
      next('ABC', 2),
      next('AAB', 3, true),
      next('ABC', 3, true),
      next('AABB', 3, true),
      next('ABBC', 3, true),
      next('AABC', 3, true),
      next('ABAC', 3, true),
    ],
    example: '● ▲ ■ ● ▲ ■ ?',
    demo: 'next',
    masteryStars: 2,
  },
  {
    stage: 3,
    group: 'weaverRepeat',
    turns: [
      mend('AB', true),
      mend('AAB', true),
      mend('AB'),
      mend('ABC'),
      mend('ABB'),
      mend('AAB'),
      mend('ABC'),
    ],
    example: '● ▲ ● ● ● ▲',
    demo: 'mend',
    masteryStars: 2,
  },
  {
    stage: 4,
    group: 'weaverPiece',
    turns: [
      piece('AB'),
      piece('AAB'),
      piece('ABC'),
      piece('ABB'),
      piece('AB'),
      piece('ABC'),
      piece('AAB'),
    ],
    example: '[● ● ▲] ● ● ▲',
    demo: 'piece',
    masteryStars: 2,
  },
  {
    stage: 5,
    group: 'weaverPiece',
    turns: [
      piece('AABB'),
      piece('ABAC'),
      mend('AABB'),
      piece('AABC'),
      piece('ABBC'),
      piece('AAB'),
      piece('ABAC'),
    ],
    example: '[● ▲ ● ■] ● ▲',
    demo: 'piece',
    masteryStars: 2,
  },
  {
    stage: 6,
    group: 'weaverMirror',
    turns: [mirror(2), mirror(3), mirror(3), mirror(3), mirror(4), mirror(3), mirror(4)],
    example: '● ▲ | ▲ ?',
    demo: 'mirror',
    masteryStars: 2,
  },
  {
    stage: 7,
    group: 'weaverMirror',
    turns: [
      mirror(3, 'both'),
      mirror(3, 'both'),
      mirror(4, 'both'),
      mirror(4),
      mirror(4, 'both'),
      mirror(4, 'both'),
      mirror(4, 'both'),
    ],
    example: '● ? ■ | ? ▲ ●',
    demo: 'mirror',
    masteryStars: 2,
  },
  {
    stage: 8,
    group: 'weaverGrow',
    turns: [build(1), build(2), build(2), build(3), tall(5, 1, 2), build(2, 3), tall(6, 2)],
    example: '1, 3, 5, ?',
    demo: 'build',
    masteryStars: 2,
  },
  {
    stage: 9,
    group: 'weaverGrow',
    turns: [add(2), add(3), add(5, 10), add(-2), add(4), add(-3), add(6, -5)],
    example: '4, 7, 10, 13, ?',
    demo: 'rule',
    masteryStars: 2,
  },
  {
    stage: 10,
    group: 'weaverGrow',
    turns: [double, add(3, 4), double, halve, add(-4, -5), halve, double],
    example: '3, 6, 12, 24, ?',
    demo: 'double',
    masteryStars: 2,
  },
  {
    stage: 11,
    group: 'weaverFar',
    turns: [
      place('AB', 9, 10),
      place('AAB', 10),
      place('ABC', 10),
      place('AB', 11, 12),
      place('ABC', 11, 12, 13),
      place('AABB', 13, 14, 15),
      place('AAB', 20),
    ],
    example: '● ▲ ● ▲ … 10?',
    demo: 'place',
    masteryStars: 2,
  },
  {
    stage: 12,
    group: 'weaverFar',
    turns: [
      piece('ABAC'),
      add(3, 4, -3),
      mend('ABC'),
      tall(10, 1, 2),
      mirror(4, 'both'),
      place('ABC', 20),
      tall(10, 2),
    ],
    example: '3, 5, 7 … 10?',
    demo: 'place',
    masteryStars: 3,
  },
];

export const TOTAL_STAGES = weaverStages.length;
export const ROUND_LENGTH = 7;

export function weaverStage(id: string | null | undefined): WeaverStage | undefined {
  return weaverStages.find((stage) => `weaver-${stage.stage}` === id);
}
export const weaverPosition = (stage: WeaverStage): number => weaverStages.indexOf(stage) + 1;

/** The game's levels in the catalog. */
export const weaverLevels: readonly Level[] = weaverStages.map((stage) => ({
  id: `weaver-${stage.stage}`,
  title: `weaver${stage.stage}` as MessageKey,
  description: `weaver${stage.stage}Help` as MessageKey,
  skills: ['patterns'],
  format: 'pattern-weaver',
  group: stage.group,
  example: stage.example,
}));
