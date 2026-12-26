import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The levels as the menu knows them. This file is part of the start download: the trays each
// level asks for and the rules of a round are in `bakery-levels.ts`, which comes with the game.

/**
 * What a level is about. Most tricks come down to "cut the tray into trays you know", so the
 * level only decides which cut glows and which cut earns the trick bonus. `half` and `twoLess`
 * add several ghost rows, `fill` and `shape` build a tray for a number of cookies, `bite` is a
 * tray a mouse has been at, `tenRows` and `cross` go past ten rows.
 */
export type BakeryTrick =
  | 'read'
  | 'turn'
  | 'oneMore'
  | 'double'
  | 'half'
  | 'ghost'
  | 'twoLess'
  | 'fill'
  | 'shape'
  | 'fiveSplit'
  | 'square'
  | 'free'
  | 'bite'
  | 'tenRows'
  | 'cross';

/** How the tray is drawn: real cookies, cookies with labelled sides, or a bare area model. */
export type TrayLook = 'cookies' | 'blocks' | 'area';

export interface BakeryStage {
  /** The number in the level's id, never renumbered; its place in the list is what a child sees. */
  readonly stage: number;
  /** The topic the level sits in on the games hub. */
  readonly group: MessageKey;
  readonly trick: BakeryTrick;
  /** The times table the trick is about (3 for "×3 = ×2 + a row"); 0 when it is any. */
  readonly table: number;
  /** The worked example on the level card. */
  readonly example: string;
  readonly look: TrayLook;
  /** False where there is no knife: the child reads the tray, builds it, or it has a bite in it. */
  readonly cut: boolean;
  /** How many cuts a tray may take; doubling twice and cutting both ways need more than one. */
  readonly maxCuts: number;
  /** "Can you do it another way?" after a baked tray. */
  readonly anotherWay: boolean;
  /**
   * Orders start on the number pad: say the fact from memory, and cut only when it does not
   * come. The master baker's level, where the tricks have to turn into known facts.
   */
  readonly recall: boolean;
  /** Stars the round needs to count as mastered. */
  readonly masteryStars: 2 | 3;
}

type Row = readonly [stage: number, trick: BakeryTrick, table: number, example: string];

/** In the order they are played. */
const GROUPS: readonly (readonly [MessageKey, TrayLook, readonly Row[]])[] = [
  [
    'bakeryFriendly',
    'cookies',
    [
      [1, 'read', 0, '3 × 5 = 15'],
      [2, 'turn', 0, '5 × 7 = 7 × 5'],
    ],
  ],
  [
    'bakeryOneMore',
    'cookies',
    [
      [3, 'oneMore', 3, '3 × 6 = 2 × 6 + 6'],
      [4, 'oneMore', 6, '6 × 7 = 5 × 7 + 7'],
    ],
  ],
  [
    'bakeryDoubling',
    'cookies',
    [
      [5, 'double', 4, '4 × 7 = 2 × 7 + 2 × 7'],
      [6, 'double', 8, '8 × 6 = 4 × 6 + 4 × 6'],
      [7, 'double', 6, '6 × 7 = 3 × 7 + 3 × 7'],
    ],
  ],
  [
    'bakeryFill',
    'blocks',
    [
      [15, 'fill', 0, '? × 4 = 24'],
      [16, 'shape', 0, '? × ? = 24'],
    ],
  ],
  [
    'bakeryOneLess',
    'blocks',
    [
      [13, 'half', 5, '5 × 8 = 80 − 40'],
      [8, 'ghost', 9, '9 × 6 = 10 × 6 − 6'],
      [14, 'twoLess', 8, '8 × 6 = 60 − 12'],
    ],
  ],
  [
    'bakeryBig',
    'blocks',
    [
      [9, 'fiveSplit', 7, '7 × 8 = 5 × 8 + 2 × 8'],
      [17, 'square', 0, '7 × 6 = 6 × 6 + 6'],
      [10, 'free', 0, '8 × 4 = 5 × 4 + 3 × 4'],
      [18, 'bite', 0, '6 × 7 − 2 × 3'],
    ],
  ],
  [
    'bakeryChallenge',
    'area',
    [
      [11, 'free', 0, '7 × 9 = 7 × 5 + 7 × 4'],
      [12, 'free', 0, '8 × 7 = 5 × 7 + 3 × 7'],
    ],
  ],
  [
    'bakeryGiant',
    'area',
    [
      [19, 'tenRows', 0, '14 × 6 = 60 + 24'],
      [20, 'cross', 0, '13 × 12 = 156'],
    ],
  ],
];

const NO_KNIFE: readonly BakeryTrick[] = ['read', 'turn', 'fill', 'shape', 'bite'];
const TWO_WAYS: readonly BakeryTrick[] = ['fiveSplit', 'square', 'free', 'shape', 'tenRows'];

export const bakeryStages: readonly BakeryStage[] = GROUPS.flatMap(([group, look, rows]) =>
  rows.map(([stage, trick, table, example]) => {
    const cut = !NO_KNIFE.includes(trick);
    return {
      stage,
      group,
      trick,
      table,
      example,
      // The trays of the first doubling levels show their cookies, the last one its sides.
      look: stage === 7 || stage === 19 ? 'blocks' : look,
      cut,
      maxCuts: stage === 6 ? 3 : trick === 'cross' ? 2 : cut ? 1 : 0,
      anotherWay: TWO_WAYS.includes(trick),
      recall: stage === 12,
      masteryStars: stage === 12 ? 3 : 2,
    };
  }),
);

export const TOTAL_STAGES = bakeryStages.length;

/** The skill report files how many rows a tray needs under sharing, and trays past ten apart. */
const SKILLS: Partial<Record<BakeryTrick, readonly string[]>> = {
  fill: ['remainder', 'times-tables'],
  tenRows: ['partial-products', 'long-times'],
  cross: ['partial-products', 'long-times'],
};

export const bakeryLevels: readonly Level[] = bakeryStages.map((stage) => ({
  id: `bakery-${stage.stage}`,
  example: stage.example,
  title: `bakery${stage.stage}` as MessageKey,
  description: `bakery${stage.stage}Help` as MessageKey,
  skills: SKILLS[stage.trick] ?? ['times-tables', 'derived-facts', stage.trick],
  format: 'bakery',
  group: stage.group,
}));

export function bakeryStage(id: string | null | undefined): BakeryStage | undefined {
  const match = /^bakery-([1-9]\d*)$/.exec(id ?? '');
  return match ? bakeryStages.find((stage) => stage.stage === Number(match[1])) : undefined;
}

export function bakeryPosition(stage: BakeryStage): number {
  return bakeryStages.indexOf(stage) + 1;
}
