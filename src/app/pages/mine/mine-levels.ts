import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The levels as the menu knows them. This file is part of the start download, so nothing that
// makes puzzles belongs here.

export type MineSkill =
  | 'bars'
  | 'blocks'
  | 'zeros'
  | 'steps'
  | 'fuseOnes'
  | 'twoCarts'
  | 'bigCarts'
  | 'crackBar'
  | 'payOrder'
  | 'crackBlock'
  | 'thousand'
  | 'shelves'
  | 'inLine'
  | 'paperAdd'
  | 'paperSub'
  | 'messy'
  | 'missing'
  | 'riddles'
  | 'mistakes'
  | 'master';

export interface MineCard {
  readonly stage: number;
  readonly group: MessageKey;
  readonly skill: MineSkill;
  /** The worked example on the level card. */
  readonly example: string;
}
const CARDS: readonly MineCard[] = [
  { stage: 1, group: 'mineBars', skill: 'bars', example: '47 = 40 + 7' },
  { stage: 2, group: 'mineBars', skill: 'blocks', example: '347 = 300 + 40 + 7' },
  { stage: 3, group: 'mineBars', skill: 'zeros', example: '406 = 400 + 6' },
  { stage: 4, group: 'mineBars', skill: 'steps', example: '357 + 10 = 367' },
  { stage: 16, group: 'mineBars', skill: 'inLine', example: '406 < 436 < 463' },
  { stage: 19, group: 'mineBars', skill: 'riddles', example: '340 < ? < 350' },
  { stage: 5, group: 'mineFusing', skill: 'fuseOnes', example: '38 + 5' },
  { stage: 6, group: 'mineFusing', skill: 'twoCarts', example: '38 + 25' },
  { stage: 7, group: 'mineFusing', skill: 'bigCarts', example: '456 + 278' },
  { stage: 17, group: 'mineFusing', skill: 'messy', example: '100 + 130 + 15' },
  { stage: 8, group: 'mineCracking', skill: 'crackBar', example: '42 − 7' },
  { stage: 9, group: 'mineCracking', skill: 'payOrder', example: '62 − 27' },
  { stage: 10, group: 'mineCracking', skill: 'crackBlock', example: '403 − 128' },
  { stage: 18, group: 'mineCracking', skill: 'missing', example: '38 + ? = 63' },
  { stage: 13, group: 'mineThousand', skill: 'thousand', example: '999 + 1' },
  { stage: 14, group: 'mineWritten', skill: 'paperAdd', example: '148 + 235' },
  { stage: 15, group: 'mineWritten', skill: 'paperSub', example: '452 − 128' },
  { stage: 20, group: 'mineWritten', skill: 'mistakes', example: '148 + 235 ≠ 373' },
  { stage: 11, group: 'mineRound', skill: 'shelves', example: '347 → 350' },
  { stage: 12, group: 'mineMaster', skill: 'master', example: '507 − 249' },
];
export const mineCard = (stage: number): MineCard => CARDS.find((card) => card.stage === stage)!;

export const mineCatalog: readonly Level[] = CARDS.map((level) => ({
  id: `mine-${level.stage}`,
  example: level.example,
  title: `mine${level.stage}` as MessageKey,
  description: `mine${level.stage}Help` as MessageKey,
  skills: ['place-value', level.skill],
  format: 'gem-mine',
  group: level.group,
}));

/** What the carts bring to light, one for every level. */
export const TREASURES = [
  'crown',
  'lantern',
  'wand',
  'ring',
  'goblet',
  'necklace',
  'tiara',
  'mirror',
  'harp',
  'key',
  'compass',
  'shield',
] as const;
export type TreasureKind = (typeof TREASURES)[number];
