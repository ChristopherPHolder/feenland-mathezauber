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
  | 'doubleHalve'
  | 'backFives'
  | 'overshoot'
  | 'bigHops'
  | 'quarters'
  | 'nearTens'
  | 'triples'
  | 'timesTen'
  | 'doubleBack'
  | 'thirds';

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
  { stage: 10, group: 'lockTwenty', trick: 'backFives', example: '20 −5 −5 +1 → 11' },
  { stage: 11, group: 'lockTwenty', trick: 'overshoot', example: '+4 +4 −1 → 7' },
  { stage: 3, group: 'lockTens', trick: 'tens', example: '+10 +10 +1 → 21' },
  { stage: 4, group: 'lockTens', trick: 'nines', example: '+10 +10 −1 → 19' },
  { stage: 5, group: 'lockTens', trick: 'back', example: '50 −10 −1 → 39' },
  { stage: 12, group: 'lockTens', trick: 'bigHops', example: '+20 +20 +5 +1 → 46' },
  { stage: 13, group: 'lockTens', trick: 'tens', example: '45 +10 +10 −1 → 64' },
  { stage: 14, group: 'lockTens', trick: 'quarters', example: '+25 +25 −10 → 40' },
  { stage: 15, group: 'lockTens', trick: 'nearTens', example: '+11 +11 +9 → 31' },
  { stage: 6, group: 'lockDoubles', trick: 'doubles', example: '1 +1 ×2 ×2 → 8' },
  { stage: 8, group: 'lockDoubles', trick: 'halving', example: '40 ÷2 ÷2 → 10' },
  { stage: 16, group: 'lockDoubles', trick: 'triples', example: '1 +1 ×3 ×3 → 18' },
  { stage: 7, group: 'lockDoubles', trick: 'mixed', example: '+10 ×2 ×2 −1 → 39' },
  { stage: 18, group: 'lockDoubles', trick: 'timesTen', example: '+1 +1 +1 ×10 −1 → 29' },
  { stage: 9, group: 'lockDoubles', trick: 'doubleHalve', example: '40 ×2 +10 ÷2 → 45' },
  { stage: 17, group: 'lockDoubles', trick: 'doubleBack', example: '7 ×2 ×2 −5 → 23' },
  { stage: 19, group: 'lockDoubles', trick: 'thirds', example: '90 ÷3 ÷2 −1 → 14' },
  { stage: 20, group: 'lockDoubles', trick: 'mixed', example: '+25 ×2 −10 +1 → 41' },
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
