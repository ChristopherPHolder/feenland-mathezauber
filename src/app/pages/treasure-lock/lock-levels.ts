import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The levels as the menu knows them. This file is part of the start download, so nothing that
// makes puzzles belongs here.

export type LockTrick =
  | 'fives'
  | 'partitions'
  | 'tens'
  | 'nines'
  | 'back'
  | 'doubles'
  | 'halving'
  | 'mixed'
  | 'doubleHalve';

export interface LockCard {
  readonly stage: number;
  /** The topic the level sits in on the games hub. */
  readonly group: MessageKey;
  /** The mental maths trick the level practises; also picks its hint. */
  readonly trick: LockTrick;
  /** The worked example on the level card. */
  readonly example: string;
}
const CARDS: readonly LockCard[] = [
  { stage: 1, group: 'lockTwenty', trick: 'fives', example: '+5 +5 −1 → 9' },
  { stage: 2, group: 'lockTwenty', trick: 'partitions', example: '+3 +3 +2 → 8' },
  { stage: 3, group: 'lockTens', trick: 'tens', example: '+10 +10 +1 → 21' },
  { stage: 4, group: 'lockTens', trick: 'nines', example: '+10 +10 −1 → 19' },
  { stage: 5, group: 'lockTens', trick: 'back', example: '50 −10 −1 → 39' },
  { stage: 6, group: 'lockDoubles', trick: 'doubles', example: '1 +1 ×2 ×2 → 8' },
  { stage: 8, group: 'lockDoubles', trick: 'halving', example: '40 ÷2 ÷2 → 10' },
  { stage: 7, group: 'lockDoubles', trick: 'mixed', example: '+10 ×2 ×2 −1 → 39' },
  { stage: 9, group: 'lockDoubles', trick: 'doubleHalve', example: '40 ×2 +10 ÷2 → 45' },
];
export const lockCard = (stage: number): LockCard => CARDS.find((card) => card.stage === stage)!;

export const lockLevels: readonly Level[] = CARDS.map((stage) => ({
  id: `treasure-lock-${stage.stage}`,
  example: stage.example,
  title: `lock${stage.stage}` as MessageKey,
  description: `lock${stage.stage}Help` as MessageKey,
  skills: ['mental-strategies', stage.trick],
  format: 'treasure-lock',
  group: stage.group,
}));
