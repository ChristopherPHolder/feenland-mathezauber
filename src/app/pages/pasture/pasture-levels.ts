import type { MessageKey } from '../../core/messages';
import { stagesFrom } from '../../core/level-cards';
import { pastureLevels } from './pasture-cards';
export { pastureLevels, TOTAL_STAGES } from './pasture-cards';

// The level list is in the start bundle, for the catalog. What makes and judges the orders is in
// `pasture-tasks.ts`, which loads with the game.

/** What a dragon likes, besides its tiles and its fence. */
export type Wish = 'run' | 'nest' | 'nook';

/** Which way the brook runs: up the hill, or across it. */
export type Line = 'up' | 'across';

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
  /** Lay the other half: the brook down the middle is a mirror. */
  | { readonly kind: 'mirror'; readonly half: readonly [number, number]; readonly line: Line }
  /** The other half is under the clouds, and just the same. How many tiles in all? */
  | { readonly kind: 'double'; readonly half: readonly [number, number]; readonly line: Line }
  /** Slanted corners: two half tiles make a whole one. */
  | {
      readonly kind: 'halves';
      readonly shape: 'roof' | 'peak' | 'free';
      readonly tiles: readonly [number, number];
      readonly halves: 2 | 4;
    }
  /** At a stone wall: how many pieces of fence for the other sides? */
  | {
      readonly kind: 'wall';
      readonly shape: 'rect' | 'corner';
      readonly tiles: readonly [number, number];
    }
  /** So many tiles and so little fence that the meadow has to lean on the wall. */
  | { readonly kind: 'lean'; readonly tiles: readonly [number, number] }
  /** The small meadow again, with every side twice as long. */
  | { readonly kind: 'giant'; readonly small: number }
  /** Only the first row shows. How many rows, when all the tiles or all the fence is known? */
  | {
      readonly kind: 'hidden';
      readonly know: 'tiles' | 'fence';
      readonly wide: readonly [number, number];
      readonly rows: readonly [number, number];
    }
  /** So much fence, and as much grass inside as there can be. */
  | { readonly kind: 'biggest'; readonly fence: number; readonly wall?: boolean }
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
  | 'grand'
  | 'mirror'
  | 'halves'
  | 'wall'
  | 'giant'
  | 'hidden'
  | 'biggest';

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

const mirror = (line: Line, ...half: Span): Recipe => ({ kind: 'mirror', line, half });
const double = (line: Line, ...half: Span): Recipe => ({ kind: 'double', line, half });
const halves = (shape: 'roof' | 'peak' | 'free', cut: 2 | 4, ...tiles: Span): Recipe => ({
  kind: 'halves',
  shape,
  halves: cut,
  tiles,
});
const wall = (shape: 'rect' | 'corner', ...tiles: Span): Recipe => ({ kind: 'wall', shape, tiles });
const lean = (...tiles: Span): Recipe => ({ kind: 'lean', tiles });
const giant = (small: number): Recipe => ({ kind: 'giant', small });
const hidden = (know: 'tiles' | 'fence', wide: Span, high: Span): Recipe => ({
  kind: 'hidden',
  know,
  wide,
  rows: high,
});
const biggest = (fence: number, atWall = false): Recipe => ({
  kind: 'biggest',
  fence,
  wall: atWall,
});

export const pastureStages = stagesFrom<PastureStage>(pastureLevels, [
  {
    stage: 1,
    turns: [cover(4, 5), free(5, 6), cover(6, 7), free(7, 8), cover(8, 9), cover(9, 11)],
    demo: 'cover',
    masteryStars: 2,
  },
  {
    stage: 2,
    turns: [
      rows([3, 4], [2, 3]),
      rolls([3, 5], [2, 3]),
      rows([4, 5], [3, 3], true),
      rolls([4, 5], [3, 4]),
      rows([4, 5], [4, 5], true),
      rolls([6, 6], [2, 4]),
      rows([5, 6], [4, 5], true),
    ],
    demo: 'rows',
    masteryStars: 2,
  },
  {
    stage: 3,
    turns: [rect(6, 8), rect(9, 10), otherRect(6), rect(12, 15), otherRect(12), rect(16, 18, 20)],
    demo: 'rect',
    masteryStars: 2,
  },
  {
    stage: 4,
    turns: [
      ring(1, 8, 9),
      plot([3, 4], [3, 4], 1),
      ring(1, 10, 11),
      plot([4, 5], [3, 4], 2),
      ring(2, 10, 11),
      plot([5, 6], [4, 4], 3),
      ring(2, 12, 14),
    ],
    demo: 'pond',
    masteryStars: 2,
  },
  {
    stage: 5,
    turns: [
      steps([2, 3], true),
      steps([4, 4], true),
      steps([4, 5]),
      steps([6, 6], true),
      steps([7, 8]),
    ],
    demo: 'steps',
    masteryStars: 2,
  },
  {
    stage: 6,
    turns: [
      missing([3, 4], true),
      missing([4, 6], true),
      missing([4, 6]),
      missing([6, 9], true),
      missing([6, 8]),
      missing([8, 12], true),
      missing([8, 10]),
    ],
    demo: 'missing',
    masteryStars: 2,
  },
  {
    stage: 7,
    turns: [
      measure('fence', 'rect', [4, 6]),
      measure('fence', 'rect', [8, 10]),
      measure('fence', 'corner', [5, 8]),
      measure('fence', 'rect', [12, 16]),
      measure('fence', 'corner', [9, 13]),
      measure('fence', 'rect', [15, 20]),
      measure('fence', 'rect', [18, 25]),
    ],
    demo: 'measure',
    masteryStars: 2,
  },
  {
    stage: 8,
    turns: [
      sameTiles(4, 10, 8),
      sameTiles(6, 10, 14),
      sameTiles(8, 18, 12),
      sameTiles(9, 12, 16),
      sameTiles(12, 24, 14),
    ],
    demo: 'sameTiles',
    masteryStars: 2,
  },
  {
    stage: 9,
    turns: [
      sameFence(10, 4, 6),
      sameFence(12, 5, 8),
      sameFence(12, 9, 6),
      sameFence(14, 6, 11),
      sameFence(16, 7, 15),
    ],
    demo: 'sameFence',
    masteryStars: 2,
  },
  {
    stage: 10,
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
    demo: 'compare',
    masteryStars: 2,
  },
  {
    stage: 11,
    turns: [
      compare('fence', 'notch'),
      measure('tiles', 'corner', [8, 12]),
      measure('fence', 'corner', [8, 12]),
      compare('tiles', 'notch'),
      measure('tiles', 'corner', [13, 18]),
      measure('fence', 'corner', [13, 18]),
      measure('tiles', 'corner', [18, 24]),
    ],
    demo: 'measure',
    masteryStars: 2,
  },
  {
    stage: 12,
    turns: [
      measure('tiles', 'rect', [8, 15], true),
      measure('tiles', 'corner', [8, 13], true),
      measure('fence', 'rect', [10, 20], true),
      measure('tiles', 'corner', [12, 18], true),
      measure('tiles', 'tee', [8, 16], true),
      measure('tiles', 'corner', [16, 25], true),
    ],
    demo: 'signs',
    masteryStars: 2,
  },
  {
    stage: 13,
    turns: [best(4), best(6), best(5, 'most'), best(9), best(8), best(12)],
    demo: 'best',
    masteryStars: 2,
  },
  {
    stage: 14,
    turns: [
      grand([6, 8], 0, 'run'),
      grand([8, 9], 1, 'nest'),
      grand([8, 10], 1, 'nook'),
      grand([10, 12], 1, 'run'),
      grand([12, 14], 2, 'run', 'nook'),
    ],
    demo: 'grand',
    masteryStars: 3,
  },
  {
    stage: 15,
    turns: [
      mirror('up', 3, 3),
      double('up', 3, 4),
      mirror('up', 4, 5),
      mirror('across', 4, 5),
      double('across', 5, 6),
      mirror('up', 6, 7),
    ],
    demo: 'mirror',
    masteryStars: 2,
  },
  {
    stage: 16,
    turns: [
      halves('roof', 2, 5, 9),
      halves('peak', 4, 4, 8),
      halves('roof', 4, 7, 13),
      halves('free', 2, 5, 8),
      halves('peak', 4, 8, 12),
      halves('free', 4, 8, 11),
    ],
    demo: 'halves',
    masteryStars: 2,
  },
  {
    stage: 17,
    turns: [
      wall('rect', 4, 8),
      wall('rect', 9, 15),
      lean(6, 6),
      wall('corner', 6, 10),
      lean(8, 8),
      wall('corner', 11, 17),
      lean(10, 12),
    ],
    demo: 'wall',
    masteryStars: 2,
  },
  {
    stage: 18,
    turns: [giant(2), giant(3), giant(4), giant(4), giant(5)],
    demo: 'giant',
    masteryStars: 2,
  },
  {
    stage: 19,
    turns: [
      hidden('tiles', [3, 5], [2, 3]),
      hidden('tiles', [4, 6], [3, 4]),
      hidden('fence', [3, 4], [2, 3]),
      hidden('tiles', [5, 6], [4, 5]),
      hidden('fence', [4, 6], [2, 4]),
      hidden('tiles', [3, 6], [4, 5]),
      hidden('fence', [5, 6], [3, 5]),
    ],
    demo: 'hidden',
    masteryStars: 2,
  },
  {
    stage: 20,
    turns: [
      biggest(10),
      biggest(12),
      biggest(14),
      biggest(10, true),
      biggest(16),
      biggest(12, true),
    ],
    demo: 'biggest',
    masteryStars: 2,
  },
]);

export function pastureStage(id: string | null | undefined): PastureStage | undefined {
  return pastureStages.find((stage) => `pasture-${stage.stage}` === id);
}
export const pasturePosition = (stage: PastureStage): number => pastureStages.indexOf(stage) + 1;
