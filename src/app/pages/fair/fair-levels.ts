import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. What makes and judges the turns is in
// `fair-tasks.ts`, which loads with the game.

/** What a bag is like, so that one word fits: see `makeWord` for each. */
export type WordShape =
  | 'all'
  | 'absent'
  | 'either'
  | 'notOnly'
  | 'notIn'
  | 'most'
  | 'one'
  | 'notSome';
export type OrderShape = 'certain' | 'impossible' | 'more' | 'likely' | 'same' | 'most';
export type WaysThing = 'cones' | 'clothes' | 'lanterns';

/** How one turn of a level is made. */
export type Recipe =
  | { readonly kind: 'word'; readonly words: 2 | 3; readonly shape: WordShape }
  | {
      readonly kind: 'more';
      readonly kinds: 2 | 3;
      /** How many balls more; 0 asks for "the same". */
      readonly gap: number;
    }
  | { readonly kind: 'bags'; readonly shape: 'count' | 'others' | 'trap' | 'sure' | 'same' }
  | {
      readonly kind: 'fill';
      readonly order: OrderShape;
      /** Exactly this many balls; without it any number will do. */
      readonly size?: number;
    }
  | {
      readonly kind: 'wheel';
      readonly fields: number;
      readonly friends: 2 | 3;
      /** Fields that are nobody's and stay as they are. */
      readonly fixed?: number;
      readonly order?: 'same' | 'likely';
    }
  | { readonly kind: 'dice'; readonly dice: 1 | 2; readonly pair: 'far' | 'near' | 'same' }
  | {
      readonly kind: 'ways';
      readonly what: WaysThing;
      /** Choices per part; for lanterns: how many hooks, and how many lanterns to choose from. */
      readonly sizes: readonly number[];
      /** How many are on the shelf already. */
      readonly given: number;
      /** No empty places show: the child says when all are there. */
      readonly open?: boolean;
    }
  | { readonly kind: 'count'; readonly what: WaysThing; readonly sizes: readonly number[] };

export type DemoKind =
  | 'word'
  | 'more'
  | 'bags'
  | 'fill'
  | 'wheel'
  | 'dice'
  | 'ways'
  | 'row'
  | 'count';

export interface FairStage {
  readonly stage: number;
  readonly group: MessageKey;
  /** The guests of a round; the last one, the big wish, pays double. */
  readonly turns: readonly Recipe[];
  /** The turns before the last come in any order, so the answers do not follow a pattern. */
  readonly mixed?: boolean;
  readonly example: string;
  readonly demo: DemoKind;
  readonly masteryStars: 2 | 3;
}

const word = (words: 2 | 3, shape: WordShape): Recipe => ({ kind: 'word', words, shape });
const more = (gap: number, kinds: 2 | 3 = 2): Recipe => ({ kind: 'more', gap, kinds });
const bags = (shape: Extract<Recipe, { kind: 'bags' }>['shape']): Recipe => ({
  kind: 'bags',
  shape,
});
const fill = (order: OrderShape, size?: number): Recipe => ({ kind: 'fill', order, size });
const wheel = (
  fields: number,
  friends: 2 | 3 = 2,
  extra: { fixed?: number; order?: 'same' | 'likely' } = {},
): Recipe => ({ kind: 'wheel', fields, friends, ...extra });
const dice = (count: 1 | 2, pair: 'far' | 'near' | 'same'): Recipe => ({
  kind: 'dice',
  dice: count,
  pair,
});
const ways = (what: WaysThing, sizes: readonly number[], given: number, open = false): Recipe => ({
  kind: 'ways',
  what,
  sizes,
  given,
  open,
});
const count = (what: WaysThing, ...sizes: number[]): Recipe => ({ kind: 'count', what, sizes });

export const fairStages: readonly FairStage[] = [
  {
    stage: 1,
    group: 'fairBagTopic',
    turns: [
      word(2, 'all'),
      word(2, 'absent'),
      word(2, 'either'),
      word(2, 'absent'),
      word(2, 'notOnly'),
      word(2, 'notIn'),
      word(2, 'either'),
    ],
    mixed: true,
    example: '●●● → ●',
    demo: 'word',
    masteryStars: 2,
  },
  {
    stage: 2,
    group: 'fairBagTopic',
    turns: [
      word(3, 'most'),
      word(3, 'all'),
      word(3, 'one'),
      word(3, 'absent'),
      word(3, 'either'),
      word(3, 'notSome'),
      word(3, 'most'),
    ],
    mixed: true,
    example: '●●●▲ → ●',
    demo: 'word',
    masteryStars: 2,
  },
  {
    stage: 3,
    group: 'fairBagTopic',
    turns: [more(4), more(2), more(0), more(2, 3), more(1), more(0, 3), more(1, 3)],
    example: '●●●▲▲',
    demo: 'more',
    masteryStars: 2,
  },
  {
    stage: 4,
    group: 'fairBagTopic',
    turns: [
      bags('count'),
      bags('others'),
      bags('trap'),
      bags('sure'),
      bags('same'),
      bags('trap'),
      bags('trap'),
    ],
    example: '●●▲ | ●▲▲',
    demo: 'bags',
    masteryStars: 2,
  },
  {
    stage: 5,
    group: 'fairPlayTopic',
    turns: [
      fill('certain'),
      fill('impossible'),
      fill('more'),
      fill('same', 6),
      fill('likely', 7),
      fill('same', 9),
      fill('most', 8),
    ],
    example: '● = ▲',
    demo: 'fill',
    masteryStars: 2,
  },
  {
    stage: 6,
    group: 'fairPlayTopic',
    turns: [
      wheel(6),
      wheel(8),
      wheel(6, 3),
      wheel(8, 2, { fixed: 2 }),
      wheel(8, 2, { order: 'likely' }),
      wheel(9, 3),
      wheel(9, 2, { fixed: 3 }),
    ],
    example: '●▲●▲●▲',
    demo: 'wheel',
    masteryStars: 2,
  },
  {
    stage: 7,
    group: 'fairPlayTopic',
    turns: [
      dice(1, 'same'),
      dice(2, 'far'),
      dice(2, 'far'),
      dice(2, 'same'),
      dice(2, 'near'),
      dice(2, 'same'),
      dice(2, 'near'),
    ],
    example: '⚅ + ⚀ = 7',
    demo: 'dice',
    masteryStars: 2,
  },
  {
    stage: 8,
    group: 'fairWaysTopic',
    turns: [
      ways('cones', [2, 2], 3),
      ways('cones', [2, 2], 2),
      ways('cones', [2, 2], 0),
      ways('cones', [2, 3], 4),
      ways('cones', [2, 2], 0),
    ],
    example: '2 · 2',
    demo: 'ways',
    masteryStars: 2,
  },
  {
    stage: 9,
    group: 'fairWaysTopic',
    turns: [
      ways('cones', [3, 2], 5),
      ways('cones', [3, 2], 4),
      ways('cones', [3, 3], 8),
      ways('cones', [2, 3], 3),
      ways('cones', [3, 2], 0),
    ],
    example: '3 · 2',
    demo: 'ways',
    masteryStars: 2,
  },
  {
    stage: 10,
    group: 'fairWaysTopic',
    turns: [
      ways('clothes', [2, 2, 2], 7),
      ways('clothes', [2, 2, 2], 6),
      ways('clothes', [3, 2, 2], 10),
      ways('clothes', [2, 2, 2], 5),
      ways('clothes', [2, 2, 2], 2),
    ],
    example: '2 · 2 · 2',
    demo: 'ways',
    masteryStars: 2,
  },
  {
    stage: 11,
    group: 'fairWaysTopic',
    turns: [
      ways('lanterns', [2, 2], 0),
      ways('lanterns', [3, 3], 4),
      ways('lanterns', [2, 3], 3),
      ways('lanterns', [3, 3], 3, true),
      ways('lanterns', [3, 3], 1, true),
    ],
    example: '●▲■ ▲●■',
    demo: 'row',
    masteryStars: 2,
  },
  {
    stage: 12,
    group: 'fairWaysTopic',
    turns: [
      count('cones', 2, 3),
      count('cones', 3, 3),
      count('cones', 4, 2),
      count('clothes', 2, 2, 2),
      count('lanterns', 3, 3),
      count('cones', 5, 3),
      count('clothes', 3, 2, 2),
    ],
    example: '4 · 3 = ?',
    demo: 'count',
    masteryStars: 3,
  },
];

export const TOTAL_STAGES = fairStages.length;

export function fairStage(id: string | null | undefined): FairStage | undefined {
  return fairStages.find((stage) => `fair-${stage.stage}` === id);
}
export const fairPosition = (stage: FairStage): number => fairStages.indexOf(stage) + 1;

/** The game's levels in the catalog. */
export const fairLevels: readonly Level[] = fairStages.map((stage) => ({
  id: `fair-${stage.stage}`,
  title: `fair${stage.stage}` as MessageKey,
  description: `fair${stage.stage}Help` as MessageKey,
  skills: [stage.group === 'fairWaysTopic' ? 'combinations' : 'chance'],
  format: 'wishing-fair',
  group: stage.group,
  example: stage.example,
}));
