import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';
import { CONSTELLATIONS, ConstellationId } from './star-constellations';

// The levels as the menu knows them. This file is part of the start download, so nothing that
// makes puzzles belongs here.

/** The mental maths trick a level practises; it also picks the trick card and the help. */
export type StarTrick =
  | 'count'
  | 'middle'
  | 'teens'
  | 'tens'
  | 'squash'
  | 'nearTen'
  | 'head'
  | 'sums20'
  | 'tensSums'
  | 'estimate'
  | 'thousand'
  | 'mystery';

export interface StarStage {
  readonly stage: number;
  /** The topic the level sits in on the games hub. */
  readonly group: MessageKey;
  readonly trick: StarTrick;
  /** The worked example on the level card. */
  readonly example: string;
  /** The bridge's far end; a mystery bridge picks its own per star. */
  readonly max: number;
  /** Gap between posts; 0 for posts only where there are labels. */
  readonly tickStep: number;
  /** Which posts carry their number: every post, or these values. */
  readonly labels: 'all' | readonly number[];
  /** Gap between the faded posts a landmark card brings back; 0 for none. */
  readonly hintStep: number;
  /** Half the catch window, as a share of the bridge. */
  readonly window: number;
  /** Half the golden window, as a share of the bridge. */
  readonly golden: number;
  /** Stars carry sums and differences instead of plain numbers. */
  readonly sums: boolean;
  /** Mix in the other item types (where did it land, which is further, middle star). */
  readonly mixed: boolean;
  /** Middle stars are one of the mixed types. */
  readonly middle: boolean;
  readonly constellation: ConstellationId;
}

export const starStages: readonly StarStage[] = [
  {
    stage: 1,
    group: 'starSmall',
    trick: 'count',
    example: '0 ··· 7 ··· 10',
    max: 10,
    tickStep: 1,
    labels: 'all',
    hintStep: 0,
    window: 0.1,
    golden: 0.03,
    sums: false,
    mixed: false,
    middle: false,
    constellation: 'heart',
  },
  {
    stage: 2,
    group: 'starSmall',
    trick: 'middle',
    example: '0 ··· 5 ··· 10',
    max: 10,
    tickStep: 1,
    labels: [0, 5, 10],
    hintStep: 0,
    window: 0.1,
    golden: 0.03,
    sums: false,
    mixed: false,
    middle: false,
    constellation: 'castle',
  },
  {
    stage: 3,
    group: 'starSmall',
    trick: 'teens',
    example: '0 ··· 10 ·· 14 ··· 20',
    max: 20,
    tickStep: 5,
    labels: [0, 10, 20],
    hintStep: 0,
    window: 0.08,
    golden: 0.03,
    sums: false,
    mixed: false,
    middle: false,
    constellation: 'fish',
  },
  {
    stage: 4,
    group: 'starHundred',
    trick: 'tens',
    example: '0 ··· 50 · 70 ··· 100',
    max: 100,
    tickStep: 10,
    labels: [0, 50, 100],
    hintStep: 0,
    window: 0.08,
    golden: 0.02,
    sums: false,
    mixed: false,
    middle: false,
    constellation: 'crown',
  },
  {
    stage: 5,
    group: 'starHundred',
    trick: 'squash',
    example: '0 · 10 · 20 · 30 ··· 100',
    max: 100,
    tickStep: 10,
    labels: 'all',
    hintStep: 0,
    window: 0.08,
    golden: 0.02,
    sums: false,
    mixed: true,
    middle: false,
    constellation: 'cat',
  },
  {
    stage: 6,
    group: 'starHundred',
    trick: 'nearTen',
    example: '59 · 60 · 61',
    max: 100,
    tickStep: 10,
    labels: [0, 50, 100],
    hintStep: 0,
    window: 0.07,
    golden: 0.02,
    sums: false,
    mixed: true,
    middle: true,
    constellation: 'rocket',
  },
  {
    stage: 7,
    group: 'starHundred',
    trick: 'head',
    example: '0 ········ 100',
    max: 100,
    tickStep: 0,
    labels: [0, 100],
    hintStep: 10,
    window: 0.07,
    golden: 0.02,
    sums: false,
    mixed: true,
    middle: true,
    constellation: 'unicorn',
  },
  {
    stage: 8,
    group: 'starSums',
    trick: 'sums20',
    example: '8 + 5 → 13',
    max: 20,
    tickStep: 0,
    labels: [0, 10, 20],
    hintStep: 5,
    window: 0.08,
    golden: 0.03,
    sums: true,
    mixed: true,
    middle: false,
    constellation: 'butterfly',
  },
  {
    stage: 9,
    group: 'starSums',
    trick: 'tensSums',
    example: '30 + 40 → 70',
    max: 100,
    tickStep: 0,
    labels: [0, 50, 100],
    hintStep: 10,
    window: 0.07,
    golden: 0.02,
    sums: true,
    mixed: true,
    middle: false,
    constellation: 'dragon',
  },
  {
    stage: 10,
    group: 'starSums',
    trick: 'estimate',
    example: '38 + 25 → about 60',
    max: 100,
    tickStep: 0,
    labels: [0, 50, 100],
    hintStep: 10,
    window: 0.08,
    golden: 0.02,
    sums: true,
    mixed: true,
    middle: false,
    constellation: 'boat',
  },
  {
    stage: 11,
    group: 'starBig',
    trick: 'thousand',
    example: '0 ··· 500 ··· 1000',
    max: 1000,
    tickStep: 100,
    labels: [0, 500, 1000],
    hintStep: 0,
    window: 0.08,
    golden: 0.02,
    sums: false,
    mixed: true,
    middle: false,
    constellation: 'moon',
  },
  {
    stage: 12,
    group: 'starBig',
    trick: 'mystery',
    example: '0 · 10 ··· ?',
    max: 0,
    tickStep: 0,
    labels: [0],
    hintStep: 0,
    window: 0.08,
    golden: 0.02,
    sums: false,
    mixed: true,
    middle: false,
    constellation: 'tree',
  },
];

export const starLevels: readonly Level[] = starStages.map((stage) => ({
  id: `star-catcher-${stage.stage}`,
  example: stage.example,
  title: `starCatcher${stage.stage}` as MessageKey,
  description: `starCatcher${stage.stage}Help` as MessageKey,
  skills: ['number-line', stage.trick],
  format: 'star-catcher',
  group: stage.group,
}));

/* ------------------------------------------------------------------------------------------ */
/* Pace                                                                                         */
/* ------------------------------------------------------------------------------------------ */

/** How long a star takes to fall to the bridge, plain number and sum. */
export const STAR_PACES = [
  { id: 'off', label: 'paceOff', plain: 0, sums: 0 },
  { id: 'relaxed', label: 'paceRelaxed', plain: 20, sums: 30 },
  { id: 'normal', label: 'paceNormal', plain: 12, sums: 20 },
  { id: 'fast', label: 'paceFast', plain: 7, sums: 12 },
] as const;

export type StarPace = (typeof STAR_PACES)[number]['id'];

export function parseStarPace(value: unknown): StarPace {
  return STAR_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}

export const ALL_CONSTELLATIONS = CONSTELLATIONS.map((item) => item.id);
