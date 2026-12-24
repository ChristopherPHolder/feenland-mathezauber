import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

/** The film a level shows on its card and behind "?": one for every kind of puzzle. */
export type DemoKind =
  | 'places'
  | 'behind'
  | 'between'
  | 'not'
  | 'order'
  | 'luggage'
  | 'compare'
  | 'race'
  | 'sums'
  | 'some'
  | 'signs'
  | 'spare';

/**
 * What the catalog knows about a level. Its riddles are made in `express-riddles.ts`, so the
 * first bundle does not carry them.
 */
interface ExpressCardInfo {
  readonly group: MessageKey;
  /** A little train in letters and signs, for the level's card; the engine is on the left. */
  readonly example: string;
  readonly demo: DemoKind;
  readonly skill: 'logic' | 'puzzle-squares';
}

export const EXPRESS_CARDS: readonly ExpressCardInfo[] = [
  { group: 'expressAboard', example: '🚂 1 2 3', demo: 'places', skill: 'logic' },
  { group: 'expressAboard', example: '🚂 A ← B', demo: 'behind', skill: 'logic' },
  { group: 'expressAboard', example: '🚂 A ? B', demo: 'between', skill: 'logic' },
  { group: 'expressTricky', example: '🚂 ✗ A', demo: 'not', skill: 'logic' },
  { group: 'expressTricky', example: '🚂 ? ? ? ? ?', demo: 'order', skill: 'logic' },
  { group: 'expressTricky', example: 'A + ☂ ?', demo: 'luggage', skill: 'logic' },
  { group: 'expressCompare', example: 'A = B − 5 cm', demo: 'compare', skill: 'logic' },
  { group: 'expressCompare', example: '1 2 3 ? 5', demo: 'race', skill: 'logic' },
  { group: 'expressFreight', example: '3 + 5 = ?', demo: 'sums', skill: 'puzzle-squares' },
  { group: 'expressFreight', example: '3 + ? = 8', demo: 'some', skill: 'puzzle-squares' },
  { group: 'expressFreight', example: '? + ? = 8', demo: 'signs', skill: 'puzzle-squares' },
  { group: 'expressMasters', example: 'A B C ✂', demo: 'spare', skill: 'logic' },
  { group: 'expressMasters', example: '★ ★ ★', demo: 'order', skill: 'logic' },
];

export const TOTAL_STAGES = EXPRESS_CARDS.length;

export const expressLevels: readonly Level[] = EXPRESS_CARDS.map(
  ({ example, group, skill, demo }, index) => ({
    id: `express-${index + 1}`,
    example,
    title: `express${index + 1}` as MessageKey,
    description: `express${index + 1}Help` as MessageKey,
    skills: [skill, demo],
    format: 'express',
    group,
  }),
);
