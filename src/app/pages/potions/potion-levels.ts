import type { Level, Translate } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The levels as the menu knows them. This file is part of the start download, so nothing that
// makes puzzles belongs here.

export type PotionTrick =
  | 'addTake'
  | 'threeMix'
  | 'tens'
  | 'times'
  | 'four'
  | 'share'
  | 'master'
  | 'backwards'
  | 'noPlus'
  | 'twice'
  | 'timesShare'
  | 'everySpell'
  | 'surprise';

export interface PotionCard {
  readonly stage: number;
  /** The topic the level sits in on the games hub. */
  readonly group: MessageKey;
  /** The mental maths trick the level practises; also picks its hint. */
  readonly trick: PotionTrick;
  /** The worked example on the level card. */
  readonly example: string;
}
const CARDS: readonly PotionCard[] = [
  { stage: 1, group: 'potionPlusMinus', trick: 'addTake', example: '9 − 4 → 5' },
  { stage: 2, group: 'potionPlusMinus', trick: 'threeMix', example: '8 + 5 − 3 → 10' },
  { stage: 9, group: 'potionPlusMinus', trick: 'threeMix', example: '9 + 8 − 6 + 4 → 15' },
  { stage: 3, group: 'potionPlusMinus', trick: 'tens', example: '27 + 3 − 10 → 20' },
  { stage: 10, group: 'potionPlusMinus', trick: 'tens', example: '35 + 25 − 20 → 40' },
  { stage: 11, group: 'potionPlusMinus', trick: 'four', example: '48 − 23 + 17 → 42' },
  { stage: 12, group: 'potionPlusMinus', trick: 'backwards', example: '19 + 14 − 8 + 6 − 11 → 20' },
  { stage: 4, group: 'potionTimes', trick: 'times', example: '2 × 5 + 3 → 13' },
  { stage: 13, group: 'potionTimes', trick: 'noPlus', example: '4 × 6 − 5 → 19' },
  { stage: 5, group: 'potionTimes', trick: 'four', example: '3 × 4 + 2 − 1 → 13' },
  { stage: 14, group: 'potionTimes', trick: 'twice', example: '3 × 5 + 2 × 9 → 33' },
  { stage: 15, group: 'potionTimes', trick: 'everySpell', example: '4 × 9 + 8 − 3 → 41' },
  { stage: 6, group: 'potionSharing', trick: 'share', example: '12 ÷ 3 + 2 → 6' },
  { stage: 16, group: 'potionSharing', trick: 'noPlus', example: '24 ÷ 4 − 2 → 4' },
  { stage: 17, group: 'potionSharing', trick: 'timesShare', example: '6 × 4 ÷ 3 → 8' },
  { stage: 7, group: 'potionSharing', trick: 'master', example: '8 ÷ 2 × 3 + 1 → 13' },
  { stage: 18, group: 'potionSharing', trick: 'noPlus', example: '18 ÷ 3 × 5 − 7 → 23' },
  { stage: 8, group: 'potionSharing', trick: 'backwards', example: '10 ÷ 2 × 6 + 3 − 1 → 32' },
  { stage: 19, group: 'potionSharing', trick: 'everySpell', example: '12 ÷ 4 × 9 + 6 − 2 → 31' },
  { stage: 20, group: 'potionSharing', trick: 'surprise', example: '6 × 4 ÷ 3 → 8' },
];
export const potionCard = (stage: number): PotionCard =>
  CARDS.find((card) => card.stage === stage)!;

/** The division sign as the child's school writes it: ÷ or a colon. */
export function localOps(text: string, divide: string): string {
  return text.replaceAll('÷', divide);
}

export const potionLevels: readonly Level[] = CARDS.map((stage) => ({
  id: `potion-${stage.stage}`,
  example: (t: Translate) => localOps(stage.example, t('divide')),
  title: `potion${stage.stage}` as MessageKey,
  description: `potion${stage.stage}Help` as MessageKey,
  skills: ['mental-strategies', stage.trick],
  format: 'potions',
  group: stage.group,
}));
