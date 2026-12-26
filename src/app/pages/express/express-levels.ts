import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

/** The film a level shows on its card and behind "?": one for every kind of puzzle. */
export type DemoKind =
  | 'places'
  | 'behind'
  | 'between'
  | 'not'
  | 'either'
  | 'order'
  | 'apart'
  | 'luggage'
  | 'line'
  | 'compare'
  | 'double'
  | 'race'
  | 'chase'
  | 'sums'
  | 'some'
  | 'signs'
  | 'middle'
  | 'spare'
  | 'fib';

type ExpressCard = readonly [
  stage: number,
  demo: DemoKind,
  /** A little train in letters and signs, for the level's card; the engine is on the left. */
  example: string,
];

/**
 * What the catalog knows about the levels, in the order they are played. The riddles are made in
 * `express-riddles.ts`, so the first bundle does not carry them. A number is never given to
 * another level: stars are kept by it.
 */
const GROUPS: readonly (readonly [group: MessageKey, cards: readonly ExpressCard[]])[] = [
  [
    'expressAboard',
    [
      [1, 'places', '🚂 1 2 3'],
      [2, 'behind', '🚂 A ← B'],
      [3, 'between', '🚂 A ? B'],
    ],
  ],
  [
    'expressTricky',
    [
      [4, 'not', '🚂 ✗ A'],
      [14, 'either', '🚂 A · · A'],
      [5, 'order', '🚂 ? ? ? ? ?'],
      [15, 'apart', '🚂 A · · B'],
      [6, 'luggage', 'A + ☂ ?'],
    ],
  ],
  [
    'expressCompare',
    [
      [16, 'line', 'A > B > C'],
      [7, 'compare', 'A = B − 5 cm'],
      [17, 'double', 'A = 2 × B'],
      [8, 'race', '1 2 3 ? 5'],
      [18, 'chase', '4 → 2 → 3'],
    ],
  ],
  [
    'expressFreight',
    [
      [9, 'sums', '3 + 5 = ?'],
      [10, 'some', '3 + ? = 8'],
      [11, 'signs', '? + ? = 8'],
      [19, 'middle', '? + ? = 8 ⤡'],
    ],
  ],
  [
    'expressMasters',
    [
      [12, 'spare', 'A B C ✂'],
      [20, 'fib', 'A? B? C!'],
      [13, 'order', '★ ★ ★'],
    ],
  ],
];

export const EXPRESS_ORDER = GROUPS.flatMap(([group, cards]) =>
  cards.map(([stage, demo, example]) => ({ stage, group, demo, example })),
);
export const TOTAL_STAGES = EXPRESS_ORDER.length;

export const expressLevels: readonly Level[] = EXPRESS_ORDER.map(
  ({ stage, group, demo, example }) => ({
    id: `express-${stage}`,
    example,
    title: `express${stage}` as MessageKey,
    description: `express${stage}Help` as MessageKey,
    skills: [group === 'expressFreight' ? 'puzzle-squares' : 'logic', demo],
    format: 'express',
    group,
  }),
);
