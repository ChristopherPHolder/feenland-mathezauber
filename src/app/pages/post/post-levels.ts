import { type LevelCards, levelsFrom } from '../../core/level-cards';

/** The film a level shows on its card and behind "?". */
export type DemoKind =
  | 'first'
  | 'lay'
  | 'towards'
  | 'gaps'
  | 'mend'
  | 'where'
  | 'plan'
  | 'names'
  | 'loop'
  | 'stops'
  | 'compass'
  | 'without'
  | 'rainbow'
  | 'pack'
  | 'times';

/**
 * What the catalog knows about the levels: the way of an example in arrows, and the film. The
 * villages and the letters are made in `post-letters.ts`, so the first bundle does not carry them.
 */
const CARDS: LevelCards = [
  [
    'postFly',
    [
      [1, '↑ ↑ ↱', 'first'],
      [2, '↑ ↑ ↱ ↑', 'lay'],
      [3, '↰ ↑ ↰ ↑', 'lay'],
      [4, '↑ ✉ ↱ ↑', 'lay'],
      [15, '✉ 1 → ✉ 2', 'stops'],
    ],
  ],
  [
    'postTurn',
    [
      [5, '↓ ↰ ?', 'towards'],
      [6, '↰ ? ↱', 'gaps'],
      [17, '↰ ↰ ↰ = ↱', 'without'],
      [7, '↑ ✗ ↑', 'mend'],
      [8, '↑ ↱ ↑ → ?', 'where'],
    ],
  ],
  [
    'postPlan',
    [
      [9, '▦ ?', 'plan'],
      [10, '▦ ↻ ?', 'plan'],
      [16, '🧭 ?', 'compass'],
      [11, 'B3', 'names'],
    ],
  ],
  [
    'postClever',
    [
      [12, '↑ ≋ ↱', 'lay'],
      [18, '↑ 🌈 ↑', 'rainbow'],
      [20, '? × ↑', 'times'],
      [13, '3 × ↑ ↱', 'loop'],
      [19, '[↑ ↱ ↑]', 'pack'],
      [14, '★ ★ ★', 'loop'],
    ],
  ],
];
export const postLevels = levelsFrom('post', 'post', CARDS, (demo) => ['directions', demo]);

export interface PostCardInfo {
  readonly stage: number;
  readonly demo: DemoKind;
}
/** Which film goes with which level, in the order the levels are played. */
export const POST_CARDS: readonly PostCardInfo[] = CARDS.flatMap(([, rows]) =>
  rows.map(([stage, , demo]) => ({ stage, demo: demo as DemoKind })),
);
export const TOTAL_STAGES = POST_CARDS.length;
