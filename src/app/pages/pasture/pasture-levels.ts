import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. What makes and judges the orders is in
// `pasture-tasks.ts`, which loads with the game.

/** What a dragon likes, besides its tiles and its fence. */
export type Wish = 'run' | 'nest' | 'nook';

/** How one order of a level is made. A pair is a range, both ends included. */
export type Recipe =
  /** Put grass on every patch of earth, then say how many tiles it took. */
  | { readonly kind: 'cover'; readonly tiles: readonly [number, number] }
  /** Any meadow of so many tiles. */
  | { readonly kind: 'free'; readonly tiles: readonly [number, number] }
  /** Roll out whole rows until the meadow has its tiles. */
  | {
      readonly kind: 'rolls';
      readonly wide: readonly [number, number];
      readonly rows: readonly [number, number];
    }
  /** How many tiles has this rectangle? Under a cloud only its rim shows. */
  | {
      readonly kind: 'rows';
      readonly wide: readonly [number, number];
      readonly rows: readonly [number, number];
      readonly cloud: boolean;
    }
  /** A rectangle of so many tiles; `other`: not the one on the picture. */
  | { readonly kind: 'rect'; readonly tiles: readonly number[]; readonly other?: boolean }
  /** Grass all the way round the pond. */
  | { readonly kind: 'ring'; readonly tiles: readonly [number, number]; readonly pond: 1 | 2 }
  /** How many tiles does this plot need? What lies in it needs none. */
  | {
      readonly kind: 'plot';
      readonly wide: readonly [number, number];
      readonly rows: readonly [number, number];
      readonly things: 1 | 2 | 3;
    }
  /** Build the fence piece by piece, then say how many there are. */
  | { readonly kind: 'steps'; readonly tiles: readonly [number, number]; readonly rect?: boolean }
  /** Part of the fence stands: how many pieces are missing? */
  | { readonly kind: 'missing'; readonly tiles: readonly [number, number]; readonly rect?: boolean }
  /** How many pieces of fence go round it, or how many tiles are in it? */
  | {
      readonly kind: 'measure';
      readonly ask: 'fence' | 'tiles';
      readonly shape: 'rect' | 'corner' | 'tee';
      readonly tiles: readonly [number, number];
      /** The lawn is mown: no tiles to count, but a number on every side. */
      readonly signs?: boolean;
    }
  /** The same tiles, another fence. */
  | {
      readonly kind: 'sameTiles';
      readonly tiles: number;
      readonly from: number;
      readonly to: number;
    }
  /** The same fence, more or fewer tiles. */
  | {
      readonly kind: 'sameFence';
      readonly fence: number;
      readonly from: number;
      readonly to: number;
    }
  /** Two meadows: which is bigger, or which fence is longer? */
  | {
      readonly kind: 'compare';
      readonly ask: 'tiles' | 'fence';
      /** `trap`: the bigger one has the shorter fence. `notch`: one is the other without a corner. */
      readonly pair: 'plain' | 'trap' | 'sameTiles' | 'sameFence' | 'notch';
    }
  /** Every tile used, and the shortest (or the longest) fence there can be. */
  | { readonly kind: 'best'; readonly tiles: number; readonly fence: 'least' | 'most' }
  /** Tiles, fence and wishes at once. */
  | {
      readonly kind: 'grand';
      readonly tiles: readonly [number, number];
      readonly wishes: readonly Wish[];
      readonly things: 0 | 1 | 2;
    };

export type DemoKind =
  | 'cover'
  | 'rows'
  | 'rect'
  | 'pond'
  | 'steps'
  | 'missing'
  | 'measure'
  | 'sameTiles'
  | 'sameFence'
  | 'compare'
  | 'signs'
  | 'best'
  | 'grand';

export interface PastureStage {
  readonly stage: number;
  readonly group: MessageKey;
  /** The dragons of a round; the last one's order, the big one, pays double. */
  readonly turns: readonly Recipe[];
  /** The orders before the last come in any order, so the answers do not follow a pattern. */
  readonly mixed?: boolean;
  readonly example: string;
  readonly demo: DemoKind;
  readonly masteryStars: 2 | 3;
}

type Span = readonly [number, number];
const cover = (...tiles: Span): Recipe => ({ kind: 'cover', tiles });
const free = (...tiles: Span): Recipe => ({ kind: 'free', tiles });
const rolls = (wide: Span, rows: Span): Recipe => ({ kind: 'rolls', wide, rows });
const rows = (wide: Span, high: Span, cloud = false): Recipe => ({
  kind: 'rows',
  wide,
  rows: high,
  cloud,
});
const rect = (...tiles: number[]): Recipe => ({ kind: 'rect', tiles });
const otherRect = (...tiles: number[]): Recipe => ({ kind: 'rect', tiles, other: true });
const ring = (pond: 1 | 2, ...tiles: Span): Recipe => ({ kind: 'ring', pond, tiles });
const plot = (wide: Span, high: Span, things: 1 | 2 | 3): Recipe => ({
  kind: 'plot',
  wide,
  rows: high,
  things,
});
const steps = (tiles: Span, rectangle = false): Recipe => ({
  kind: 'steps',
  tiles,
  rect: rectangle,
});
const missing = (tiles: Span, rectangle = false): Recipe => ({
  kind: 'missing',
  tiles,
  rect: rectangle,
});
const measure = (
  ask: 'fence' | 'tiles',
  shape: 'rect' | 'corner' | 'tee',
  tiles: Span,
  signs = false,
): Recipe => ({ kind: 'measure', ask, shape, tiles, signs });
const sameTiles = (tiles: number, from: number, to: number): Recipe => ({
  kind: 'sameTiles',
  tiles,
  from,
  to,
});
const sameFence = (fence: number, from: number, to: number): Recipe => ({
  kind: 'sameFence',
  fence,
  from,
  to,
});
const compare = (
  ask: 'tiles' | 'fence',
  pair: Extract<Recipe, { kind: 'compare' }>['pair'],
): Recipe => ({ kind: 'compare', ask, pair });
const best = (tiles: number, fence: 'least' | 'most' = 'least'): Recipe => ({
  kind: 'best',
  tiles,
  fence,
});
const grand = (tiles: Span, things: 0 | 1 | 2, ...wishes: Wish[]): Recipe => ({
  kind: 'grand',
  tiles,
  things,
  wishes,
});

export const pastureStages: readonly PastureStage[] = [
  {
    stage: 1,
    group: 'pastureLayTopic',
    turns: [cover(4, 5), free(5, 6), cover(6, 7), free(7, 8), cover(8, 9), cover(9, 11)],
    example: '▦▦▦',
    demo: 'cover',
    masteryStars: 2,
  },
  {
    stage: 2,
    group: 'pastureLayTopic',
    turns: [
      rows([3, 4], [2, 3]),
      rolls([3, 5], [2, 3]),
      rows([4, 5], [3, 3], true),
      rolls([4, 5], [3, 4]),
      rows([4, 5], [4, 5], true),
      rolls([6, 6], [2, 4]),
      rows([5, 6], [4, 5], true),
    ],
    example: '3 · 4 = 12',
    demo: 'rows',
    masteryStars: 2,
  },
  {
    stage: 3,
    group: 'pastureLayTopic',
    turns: [rect(6, 8), rect(9, 10), otherRect(6), rect(12, 15), otherRect(12), rect(16, 18, 20)],
    example: '12 = ? · ?',
    demo: 'rect',
    masteryStars: 2,
  },
  {
    stage: 4,
    group: 'pastureLayTopic',
    turns: [
      ring(1, 8, 9),
      plot([3, 4], [3, 4], 1),
      ring(1, 10, 11),
      plot([4, 5], [3, 4], 2),
      ring(2, 10, 11),
      plot([5, 6], [4, 4], 3),
      ring(2, 12, 14),
    ],
    example: '4 · 3 − 1 = 11',
    demo: 'pond',
    masteryStars: 2,
  },
  {
    stage: 5,
    group: 'pastureFenceTopic',
    turns: [
      steps([2, 3], true),
      steps([4, 4], true),
      steps([4, 5]),
      steps([6, 6], true),
      steps([7, 8]),
    ],
    example: '1 + 3 + 1 + 3 = 8',
    demo: 'steps',
    masteryStars: 2,
  },
  {
    stage: 6,
    group: 'pastureFenceTopic',
    turns: [
      missing([3, 4], true),
      missing([4, 6], true),
      missing([4, 6]),
      missing([6, 9], true),
      missing([6, 8]),
      missing([8, 12], true),
      missing([8, 10]),
    ],
    example: '8 − 5 = 3',
    demo: 'missing',
    masteryStars: 2,
  },
  {
    stage: 7,
    group: 'pastureFenceTopic',
    turns: [
      measure('fence', 'rect', [4, 6]),
      measure('fence', 'rect', [8, 10]),
      measure('fence', 'corner', [5, 8]),
      measure('fence', 'rect', [12, 16]),
      measure('fence', 'corner', [9, 13]),
      measure('fence', 'rect', [15, 20]),
      measure('fence', 'rect', [18, 25]),
    ],
    example: '3 + 4 + 3 + 4 = 14',
    demo: 'measure',
    masteryStars: 2,
  },
  {
    stage: 8,
    group: 'pastureTwoTopic',
    turns: [
      sameTiles(4, 10, 8),
      sameTiles(6, 10, 14),
      sameTiles(8, 18, 12),
      sameTiles(9, 12, 16),
      sameTiles(12, 24, 14),
    ],
    example: '12 → 14, 16, 26',
    demo: 'sameTiles',
    masteryStars: 2,
  },
  {
    stage: 9,
    group: 'pastureTwoTopic',
    turns: [
      sameFence(10, 4, 6),
      sameFence(12, 5, 8),
      sameFence(12, 9, 6),
      sameFence(14, 6, 11),
      sameFence(16, 7, 15),
    ],
    example: '12 → 5, 8, 9',
    demo: 'sameFence',
    masteryStars: 2,
  },
  {
    stage: 10,
    group: 'pastureTwoTopic',
    turns: [
      compare('tiles', 'plain'),
      compare('fence', 'sameTiles'),
      compare('tiles', 'trap'),
      compare('fence', 'sameFence'),
      compare('tiles', 'sameTiles'),
      compare('fence', 'plain'),
      compare('tiles', 'sameFence'),
      compare('fence', 'trap'),
    ],
    mixed: true,
    example: '12 > 8, 14 < 18',
    demo: 'compare',
    masteryStars: 2,
  },
  {
    stage: 11,
    group: 'pastureMasterTopic',
    turns: [
      compare('fence', 'notch'),
      measure('tiles', 'corner', [8, 12]),
      measure('fence', 'corner', [8, 12]),
      compare('tiles', 'notch'),
      measure('tiles', 'corner', [13, 18]),
      measure('fence', 'corner', [13, 18]),
      measure('tiles', 'corner', [18, 24]),
    ],
    example: '3 · 4 + 2 · 2 = 16',
    demo: 'measure',
    masteryStars: 2,
  },
  {
    stage: 12,
    group: 'pastureMasterTopic',
    turns: [
      measure('tiles', 'rect', [8, 15], true),
      measure('tiles', 'corner', [8, 13], true),
      measure('fence', 'rect', [10, 20], true),
      measure('tiles', 'corner', [12, 18], true),
      measure('tiles', 'tee', [8, 16], true),
      measure('tiles', 'corner', [16, 25], true),
    ],
    example: '5 · 2 + 3 · 2 = 16',
    demo: 'signs',
    masteryStars: 2,
  },
  {
    stage: 13,
    group: 'pastureMasterTopic',
    turns: [best(4), best(6), best(5, 'most'), best(9), best(8), best(12)],
    example: '9 → 12',
    demo: 'best',
    masteryStars: 2,
  },
  {
    stage: 14,
    group: 'pastureMasterTopic',
    turns: [
      grand([6, 8], 0, 'run'),
      grand([8, 9], 1, 'nest'),
      grand([8, 10], 1, 'nook'),
      grand([10, 12], 1, 'run'),
      grand([12, 14], 2, 'run', 'nook'),
    ],
    example: '12 → 18',
    demo: 'grand',
    masteryStars: 3,
  },
];

export const TOTAL_STAGES = pastureStages.length;

export function pastureStage(id: string | null | undefined): PastureStage | undefined {
  return pastureStages.find((stage) => `pasture-${stage.stage}` === id);
}
export const pasturePosition = (stage: PastureStage): number => pastureStages.indexOf(stage) + 1;

/** Levels that ask for tiles or for a fence, and nothing else, count for that skill alone. */
const SKILLS: Readonly<Record<string, readonly string[]>> = {
  pastureLayTopic: ['area'],
  pastureFenceTopic: ['perimeter'],
  pastureTwoTopic: ['area-perimeter'],
  pastureMasterTopic: ['area-perimeter'],
};

/** The game's levels in the catalog. */
export const pastureLevels: readonly Level[] = pastureStages.map((stage) => ({
  id: `pasture-${stage.stage}`,
  title: `pasture${stage.stage}` as MessageKey,
  description: `pasture${stage.stage}Help` as MessageKey,
  skills: stage.stage === 12 ? ['area'] : SKILLS[stage.group],
  format: 'dragon-meadows',
  group: stage.group,
  example: stage.example,
}));
