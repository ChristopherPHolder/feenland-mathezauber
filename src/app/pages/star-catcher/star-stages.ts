import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';
import type { ConstellationId } from './star-constellations';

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
  | 'mystery'
  | 'section'
  | 'jumps'
  | 'times'
  | 'steps'
  | 'zoom'
  | 'frost'
  | 'fractions'
  | 'mix';

export interface StarStage {
  readonly stage: number;
  /** The topic the level sits in on the games hub. */
  readonly group: MessageKey;
  readonly trick: StarTrick;
  /** The worked example on the level card. */
  readonly example: string;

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

type Row = readonly [
  stage: number,
  trick: StarTrick,
  constellation: ConstellationId,
  example: string,
  max: number,
  tickStep: number,
  labels: 'all' | readonly number[],
  hintStep: number,
  window: number,
  golden: number,
  /** `s` for sums, `x` for the other item types mixed in, `m` for middle stars among them. */
  flags?: string,
];

const TO_100 = [0, 50, 100];

/** In the order they are played. */
const GROUPS: readonly (readonly [MessageKey, readonly Row[]])[] = [
  [
    'starSmall',
    [
      [1, 'count', 'heart', '0 ··· 7 ··· 10', 10, 1, 'all', 0, 0.1, 0.03],
      [2, 'middle', 'castle', '0 ··· 5 ··· 10', 10, 1, [0, 5, 10], 0, 0.1, 0.03],
      [3, 'teens', 'fish', '0 ··· 10 ·· 14 ··· 20', 20, 5, [0, 10, 20], 0, 0.08, 0.03],
    ],
  ],
  [
    'starHundred',
    [
      [4, 'tens', 'crown', '0 ··· 50 · 70 ··· 100', 100, 10, TO_100, 0, 0.08, 0.02],
      [5, 'squash', 'cat', '0 · 10 · 20 · 30 ··· 100', 100, 10, 'all', 0, 0.08, 0.02, 'x'],
      [6, 'nearTen', 'rocket', '59 · 60 · 61', 100, 10, TO_100, 0, 0.07, 0.02, 'xm'],
      [7, 'head', 'unicorn', '0 ········ 100', 100, 0, [0, 100], 10, 0.07, 0.02, 'xm'],
      [13, 'section', 'whale', '40 ··· 53 ··· 60', 0, 0, [], 0, 0.07, 0.02, 'x'],
    ],
  ],
  [
    'starSums',
    [
      [14, 'jumps', 'frog', '8 + 5', 20, 5, [0, 10, 20], 0, 0.06, 0.02, 's'],
      [8, 'sums20', 'butterfly', '8 + 5 → 13', 20, 0, [0, 10, 20], 5, 0.08, 0.03, 'sx'],
      [9, 'tensSums', 'dragon', '30 + 40 → 70', 100, 0, TO_100, 10, 0.07, 0.02, 'sx'],
      [10, 'estimate', 'boat', '38 + 25 → about 60', 100, 0, TO_100, 10, 0.08, 0.02, 'sx'],
      [15, 'times', 'snail', '6 × 7 → 42', 100, 0, TO_100, 10, 0.07, 0.02, 'sx'],
    ],
  ],
  [
    'starBig',
    [
      [11, 'thousand', 'moon', '0 ··· 500 ··· 1000', 1000, 100, [0, 500, 1000], 0, 0.08, 0.02, 'x'],
      [16, 'steps', 'house', '0 · · · · 100', 0, 0, [], 0, 0.07, 0.02, 'x'],
      [12, 'mystery', 'tree', '0 · 10 ··· ?', 0, 0, [0], 0, 0.08, 0.02, 'x'],
      [17, 'zoom', 'telescope', '0 ·· 347 ···· 1000', 1000, 100, [0, 500, 1000], 0, 0.08, 0.02],
    ],
  ],
  [
    'starStrange',
    [
      [18, 'frost', 'snowman', '−10 ·· −4 · 0 ··· 10', 10, 1, [-10, 0, 10], 0, 0.045, 0.02, 'x'],
      [19, 'fractions', 'key', '0 ··· 3/4 · 1', 0, 0, [], 0, 0.06, 0.02, 'x'],
      [20, 'mix', 'owl', '? ··· ? ··· ?', 0, 0, [], 0, 0.08, 0.02],
    ],
  ],
];

export const starStages: readonly StarStage[] = GROUPS.flatMap(([group, rows]) =>
  rows.map(
    ([
      stage,
      trick,
      constellation,
      example,
      max,
      tickStep,
      labels,
      hintStep,
      window,
      golden,
      flags = '',
    ]) => ({
      stage,
      group,
      trick,
      example,
      max,
      tickStep,
      labels,
      hintStep,
      window,
      golden,
      sums: flags.includes('s'),
      mixed: flags.includes('x'),
      middle: flags.includes('m'),
      constellation,
    }),
  ),
);

/** The skill report files these under what they practise; the other bridges under order. */
const SKILLS: Partial<Record<StarTrick, string>> = {
  times: 'times-tables',
  fractions: 'fractions',
};

export const starLevels: readonly Level[] = starStages.map((stage) => ({
  id: `star-catcher-${stage.stage}`,
  example: stage.example,
  title: `starCatcher${stage.stage}` as MessageKey,
  description: `starCatcher${stage.stage}Help` as MessageKey,
  skills: [SKILLS[stage.trick] ?? 'number-line', stage.trick],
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

/** The pictures of the night sky, one per level, in the order of the levels. */
export const ALL_CONSTELLATIONS: readonly ConstellationId[] = starStages.map(
  (stage) => stage.constellation,
);
