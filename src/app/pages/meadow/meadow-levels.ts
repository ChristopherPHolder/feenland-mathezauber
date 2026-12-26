import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

/**
 * What the first download needs to know about the Meadow Count: its creatures and a card for each
 * level. The sheets and Fern's questions are in `meadow-stages.ts`, which only the game loads.
 */

/** The creatures that cross the meadow and go on the chart. */
export type Species = 'frog' | 'snail' | 'butterfly' | 'hedgehog' | 'ladybird' | 'rabbit';
/** Everything that can cross the path: the moon moth is rare and never goes on a chart. */
export type Visitor = Species | 'moth';

export const SPECIES: readonly Species[] = [
  'frog',
  'snail',
  'butterfly',
  'hedgehog',
  'ladybird',
  'rabbit',
];
/** The field guide: a sticker for every species counted, the moon moth last. */
export const STICKERS: readonly Visitor[] = [...SPECIES, 'moth'];

type Chart = 'tally' | 'picture' | 'bar';
type MeadowCard = readonly [stage: number, example: string, ...charts: Chart[]];

/** In the order they are played. A number is never given to another level: stars are kept by it. */
const GROUPS: readonly (readonly [group: MessageKey, cards: readonly MeadowCard[]])[] = [
  [
    'meadowTallyTopic',
    [
      [1, '5 + 2 = 7', 'tally'],
      [2, '5 + 5 + 2 = 12', 'tally'],
      [13, '1. 2. 3.', 'tally'],
    ],
  ],
  [
    'meadowPictureTopic',
    [
      [3, '🐸🐸🐸 = 3', 'picture'],
      [4, '🐸 = 2', 'picture'],
      [15, '🐸 > 🐌 ?', 'picture'],
      [14, '🐸 = 10', 'picture'],
    ],
  ],
  [
    'meadowBarTopic',
    [
      [5, '0 · 1 · 2 · 3 · 4', 'bar'],
      [6, '7 > 5 > 2', 'bar'],
      [16, '7 > ? > 2', 'bar'],
      [7, '0 · 5 · 10 · 15', 'bar'],
      [17, '4 + ? + 3 = 12', 'bar'],
    ],
  ],
  [
    'meadowQuestionTopic',
    [
      [8, '7 − 4 = 3', 'bar'],
      [9, '4 + 6 = 10', 'bar'],
      [18, '? > 10', 'bar'],
      [11, '✗ → ✓', 'picture', 'bar'],
      [12, '40 + 30 − 50', 'bar'],
      [19, '12 = ? × 4', 'bar'],
      [20, '3 + 5 + 7 = 5 + 5 + 5', 'picture', 'bar'],
      [10, '★★★', 'picture', 'bar'],
    ],
  ],
];

export const MEADOW_ORDER: readonly number[] = GROUPS.flatMap(([, cards]) =>
  cards.map(([stage]) => stage),
);
export const TOTAL_STAGES = MEADOW_ORDER.length;

export const meadowLevels: readonly Level[] = GROUPS.flatMap(([group, cards]) =>
  cards.map(([stage, example, ...charts]) => ({
    id: `meadow-${stage}`,
    example,
    title: `meadow${stage}` as MessageKey,
    description: `meadow${stage}Help` as MessageKey,
    skills: ['data', ...charts],
    format: 'meadow',
    group,
  })),
);
