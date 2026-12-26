// How the rounds of each level are made. The level list for the catalog is in `fair-levels.ts`; this
// file loads with the game.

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
export type WaysThing = 'cones' | 'clothes' | 'lanterns' | 'boats';

/** Two balls at once: two of a colour, one of each of two colours, or at least one of a colour. */
export type PairShape =
  | 'twoSure'
  | 'twoSome'
  | 'twoNever'
  | 'mixSure'
  | 'mixSome'
  | 'mixNever'
  | 'oneSure'
  | 'oneSome';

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
  /** Balls that came out of one of two bags: from which one? */
  | { readonly kind: 'which'; readonly shape: 'plain' | 'trap' | 'both' }
  | { readonly kind: 'pair'; readonly shape: PairShape }
  /** How many balls to take out to be certain of `need` balls of a colour, or of two alike. */
  | { readonly kind: 'sure'; readonly colors: 2 | 3; readonly need: 1 | 2 | 'twins' }
  /** Fill a bag of another size so that a colour has the same chance as in the bag beside it. */
  | { readonly kind: 'twin'; readonly shape: 'grow' | 'shrink' | 'stretch' }
  /** A wheel with wide and narrow fields. */
  | { readonly kind: 'spin'; readonly shape: 'plain' | 'trap' | 'same' }
  /** One die, and groups of its numbers. */
  | { readonly kind: 'faces'; readonly shape: 'far' | 'near' | 'same' }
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
      /** Choices per part; for lanterns and boats: how many places, and how many to choose from. */
      readonly sizes: readonly number[];
      /** How many are on the shelf already. */
      readonly given: number;
      /** No empty places show: the child says when all are there. */
      readonly open?: boolean;
      /** How many ice creams nobody may have. */
      readonly bans?: number;
    }
  | { readonly kind: 'count'; readonly what: WaysThing; readonly sizes: readonly number[] };

export type DemoKind =
  | 'word'
  | 'more'
  | 'which'
  | 'pair'
  | 'sure'
  | 'bags'
  | 'fill'
  | 'twin'
  | 'wheel'
  | 'spin'
  | 'faces'
  | 'dice'
  | 'ways'
  | 'ban'
  | 'row'
  | 'boats'
  | 'count';

export interface FairStage {
  readonly stage: number;
  /** The guests of a round; the last one, the big wish, pays double. */
  readonly turns: readonly Recipe[];
  /** The turns before the last come in any order, so the answers do not follow a pattern. */
  readonly mixed?: boolean;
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
const ways = (
  what: WaysThing,
  sizes: readonly number[],
  given: number,
  open = false,
  bans = 0,
): Recipe => ({ kind: 'ways', what, sizes, given, open, bans });
const ban = (sizes: readonly number[], given: number, bans = 1): Recipe =>
  ways('cones', sizes, given, false, bans);
const which = (shape: 'plain' | 'trap' | 'both'): Recipe => ({ kind: 'which', shape });
const pair = (shape: PairShape): Recipe => ({ kind: 'pair', shape });
const sure = (need: 1 | 2 | 'twins', colors: 2 | 3 = 2): Recipe => ({ kind: 'sure', need, colors });
const twin = (shape: 'grow' | 'shrink' | 'stretch'): Recipe => ({ kind: 'twin', shape });
const spin = (shape: 'plain' | 'trap' | 'same'): Recipe => ({ kind: 'spin', shape });
const faces = (shape: 'far' | 'near' | 'same'): Recipe => ({ kind: 'faces', shape });
const count = (what: WaysThing, ...sizes: number[]): Recipe => ({ kind: 'count', what, sizes });

/** In the order they are played. */
export const fairStages: readonly FairStage[] = [
  {
    stage: 1,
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
    demo: 'word',
    masteryStars: 2,
  },
  {
    stage: 2,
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
    demo: 'word',
    masteryStars: 2,
  },
  {
    stage: 13,
    turns: [
      which('plain'),
      which('plain'),
      which('trap'),
      which('both'),
      which('trap'),
      which('both'),
      which('trap'),
    ],
    demo: 'which',
    masteryStars: 2,
  },
  {
    stage: 3,
    turns: [more(4), more(2), more(0), more(2, 3), more(1), more(0, 3), more(1, 3)],
    demo: 'more',
    masteryStars: 2,
  },
  {
    stage: 4,
    turns: [
      bags('count'),
      bags('others'),
      bags('trap'),
      bags('sure'),
      bags('same'),
      bags('trap'),
      bags('trap'),
    ],
    demo: 'bags',
    masteryStars: 2,
  },
  {
    stage: 14,
    turns: [
      pair('twoSome'),
      pair('twoNever'),
      pair('mixSome'),
      pair('twoSure'),
      pair('mixNever'),
      pair('mixSure'),
      pair('oneSure'),
    ],
    demo: 'pair',
    masteryStars: 2,
  },
  {
    stage: 15,
    turns: [sure(1), sure(1), sure(1, 3), sure(2), sure(1, 3), sure('twins'), sure('twins', 3)],
    demo: 'sure',
    masteryStars: 2,
  },
  {
    stage: 5,
    turns: [
      fill('certain'),
      fill('impossible'),
      fill('more'),
      fill('same', 6),
      fill('likely', 7),
      fill('same', 9),
      fill('most', 8),
    ],
    demo: 'fill',
    masteryStars: 2,
  },
  {
    stage: 16,
    turns: [
      twin('grow'),
      twin('grow'),
      twin('shrink'),
      twin('grow'),
      twin('shrink'),
      twin('stretch'),
    ],
    demo: 'twin',
    masteryStars: 2,
  },
  {
    stage: 6,
    turns: [
      wheel(6),
      wheel(8),
      wheel(6, 3),
      wheel(8, 2, { fixed: 2 }),
      wheel(8, 2, { order: 'likely' }),
      wheel(9, 3),
      wheel(9, 2, { fixed: 3 }),
    ],
    demo: 'wheel',
    masteryStars: 2,
  },
  {
    stage: 17,
    turns: [
      spin('plain'),
      spin('trap'),
      spin('same'),
      spin('trap'),
      spin('trap'),
      spin('same'),
      spin('trap'),
    ],
    demo: 'spin',
    masteryStars: 2,
  },
  {
    stage: 18,
    turns: [
      faces('far'),
      faces('same'),
      faces('far'),
      faces('near'),
      faces('same'),
      faces('near'),
      faces('near'),
    ],
    demo: 'faces',
    masteryStars: 2,
  },
  {
    stage: 7,
    turns: [
      dice(1, 'same'),
      dice(2, 'far'),
      dice(2, 'far'),
      dice(2, 'same'),
      dice(2, 'near'),
      dice(2, 'same'),
      dice(2, 'near'),
    ],
    demo: 'dice',
    masteryStars: 2,
  },
  {
    stage: 8,
    turns: [
      ways('cones', [2, 2], 3),
      ways('cones', [2, 2], 2),
      ways('cones', [2, 2], 0),
      ways('cones', [2, 3], 4),
      ways('cones', [2, 2], 0),
    ],
    demo: 'ways',
    masteryStars: 2,
  },
  {
    stage: 9,
    turns: [
      ways('cones', [3, 2], 5),
      ways('cones', [3, 2], 4),
      ways('cones', [3, 3], 8),
      ways('cones', [2, 3], 3),
      ways('cones', [3, 2], 0),
    ],
    demo: 'ways',
    masteryStars: 2,
  },
  {
    stage: 19,
    turns: [ban([2, 3], 3), ban([3, 2], 2), ban([3, 3], 5), ban([3, 2], 0), ban([3, 3], 3, 2)],
    demo: 'ban',
    masteryStars: 2,
  },
  {
    stage: 10,
    turns: [
      ways('clothes', [2, 2, 2], 7),
      ways('clothes', [2, 2, 2], 6),
      ways('clothes', [3, 2, 2], 10),
      ways('clothes', [2, 2, 2], 5),
      ways('clothes', [2, 2, 2], 2),
    ],
    demo: 'ways',
    masteryStars: 2,
  },
  {
    stage: 11,
    turns: [
      ways('lanterns', [2, 2], 0),
      ways('lanterns', [3, 3], 4),
      ways('lanterns', [2, 3], 3),
      ways('lanterns', [3, 3], 3, true),
      ways('lanterns', [3, 3], 1, true),
    ],
    demo: 'row',
    masteryStars: 2,
  },
  {
    stage: 20,
    turns: [
      ways('boats', [2, 3], 1),
      ways('boats', [2, 4], 3),
      ways('boats', [2, 4], 1),
      ways('boats', [2, 4], 2, true),
      ways('boats', [2, 5], 5),
    ],
    demo: 'boats',
    masteryStars: 2,
  },
  {
    stage: 12,
    turns: [
      count('cones', 2, 3),
      count('cones', 3, 3),
      count('cones', 4, 2),
      count('clothes', 2, 2, 2),
      count('lanterns', 3, 3),
      count('cones', 5, 3),
      count('clothes', 3, 2, 2),
    ],
    demo: 'count',
    masteryStars: 3,
  },
];

export const TOTAL_STAGES = fairStages.length;

export function fairStage(id: string | null | undefined): FairStage | undefined {
  return fairStages.find((stage) => `fair-${stage.stage}` === id);
}
export const fairPosition = (stage: FairStage): number => fairStages.indexOf(stage) + 1;
