import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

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
  | 'loop';

/**
 * What the catalog knows about a level. Its village and its letters are made in
 * `post-letters.ts`, so the first bundle does not carry them.
 */
export interface PostCardInfo {
  readonly group: MessageKey;
  /** A little route in arrows, for the level's card. */
  readonly example: string;
  readonly demo: DemoKind;
  readonly masteryStars?: 3;
}

export const POST_CARDS: readonly PostCardInfo[] = [
  { group: 'postFly', example: '↑ ↑ ↱', demo: 'first' },
  { group: 'postFly', example: '↑ ↑ ↱ ↑', demo: 'lay' },
  { group: 'postFly', example: '↰ ↑ ↰ ↑', demo: 'lay' },
  { group: 'postFly', example: '↑ ✉ ↱ ↑', demo: 'lay' },
  { group: 'postTurn', example: '↓ ↰ ?', demo: 'towards' },
  { group: 'postTurn', example: '↰ ? ↱', demo: 'gaps' },
  { group: 'postTurn', example: '↑ ✗ ↑', demo: 'mend' },
  { group: 'postTurn', example: '↑ ↱ ↑ → ?', demo: 'where' },
  { group: 'postPlan', example: '▦ ?', demo: 'plan' },
  { group: 'postPlan', example: '▦ ↻ ?', demo: 'plan' },
  { group: 'postPlan', example: 'B3', demo: 'names' },
  { group: 'postClever', example: '↑ ≋ ↱', demo: 'lay' },
  { group: 'postClever', example: '3 × ↑ ↱', demo: 'loop' },
  { group: 'postClever', example: '★ ★ ★', demo: 'loop', masteryStars: 3 },
];

export const TOTAL_STAGES = POST_CARDS.length;

export const postLevels: readonly Level[] = POST_CARDS.map((card, index) => ({
  id: `post-${index + 1}`,
  example: card.example,
  title: `post${index + 1}` as MessageKey,
  description: `post${index + 1}Help` as MessageKey,
  skills: ['directions', card.demo],
  format: 'post',
  group: card.group,
}));
