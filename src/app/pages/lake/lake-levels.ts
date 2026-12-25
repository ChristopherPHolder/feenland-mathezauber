import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

/** How the two fireflies' numbers make one: with minus, the bigger number always comes first. */
export type LakeSign = '+' | '−' | '×';

/**
 * What the catalog knows about a level. Its boards are made in `lake-stages.ts`, so the first
 * download does not carry them.
 */
interface LakeCardInfo {
  readonly group: MessageKey;
  readonly example: string;
  /** The sums the fact memory and the skill report file it under (`core/skills`). */
  readonly sums: string;
}

export const LAKE_CARDS: readonly LakeCardInfo[] = [
  { group: 'lakeSmall', example: '2 + 3', sums: 'plus10' },
  { group: 'lakeSmall', example: '4 + 5', sums: 'plus10' },
  { group: 'lakeSmall', example: '9 − 4', sums: 'minus10' },
  { group: 'lakeTwenty', example: '8 + 7', sums: 'plus10' },
  { group: 'lakeTwenty', example: '13 − 6', sums: 'plusMinus20' },
  { group: 'lakeTwenty', example: '34 + 20', sums: 'plusMinus100' },
  { group: 'lakeTimes', example: '5 × 6', sums: 'easyTimes' },
  { group: 'lakeTimes', example: '4 × 7', sums: 'times34' },
  { group: 'lakeTimes', example: '7 × 8', sums: 'times6789' },
  { group: 'lakeMasters', example: '3 × ? = 24', sums: 'hardTimes' },
  { group: 'lakeMasters', example: '★ ★ ★', sums: 'grandMix' },
];

export const TOTAL_STAGES = LAKE_CARDS.length;

export const lakeLevels: readonly Level[] = LAKE_CARDS.map(({ example, group, sums }, index) => ({
  id: `lake-${index + 1}`,
  example,
  title: `lake${index + 1}` as MessageKey,
  description: `lake${index + 1}Help` as MessageKey,
  skills: ['fluency', sums],
  format: 'lake',
  group,
}));
