import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';
import type { DragonElement } from '../../core/dragons/dragons';
import { DuelSkill, Tier } from './duel-questions';

// The levels as the menu knows them. This file is part of the start download, so nothing that
// makes puzzles belongs here.

/**
 * Dragon Duels: a turn-based battle where every right answer is the dragon's attack. Pure rules
 * only: the page owns time, the scene only draws.
 */
export type SpriteId =
  | 'pebble'
  | 'puddle'
  | 'bramble'
  | 'gusty'
  | 'cinder'
  | 'moth'
  | 'frost'
  | 'grumble';

export interface Sprite {
  readonly id: SpriteId;
  /** The level number, part of the level id; never renumber. */
  readonly stage: number;
  readonly skill: DuelSkill;
  /** A sum of the kind this sprite asks, for the games hub. */
  readonly example: string;
  /** Energy to knock out of it. */
  readonly energy: number;
  /** A dragon of this element hits it harder. */
  readonly weakTo: DragonElement;
  /** Harder sums give the child more time: the charge and the quick window stretch by this. */
  readonly slow: number;
  readonly group: MessageKey;
  /** The step its sums start at; the duel then climbs or eases off from there. */
  readonly tier: Tier;
  /** The boss gets a storm phase at half energy: faster charge, harder sums. */
  readonly boss?: boolean;
}

export const SPRITES: readonly Sprite[] = [
  {
    id: 'pebble',
    stage: 1,
    skill: 'add10',
    example: '3 + 4',
    energy: 46,
    weakTo: 'water',
    slow: 1,
    group: 'duelMeadow',
    tier: 0,
  },
  {
    id: 'puddle',
    stage: 2,
    skill: 'take10',
    example: '9 − 4',
    energy: 44,
    weakTo: 'leaf',
    slow: 1,
    group: 'duelMeadow',
    tier: 0,
  },
  {
    id: 'bramble',
    stage: 3,
    skill: 'plusMinus20',
    example: '15 − 7',
    energy: 42,
    weakTo: 'fire',
    slow: 1.2,
    group: 'duelMeadow',
    tier: 0,
  },
  {
    id: 'gusty',
    stage: 4,
    skill: 'doubles',
    example: '7 + 8',
    energy: 40,
    weakTo: 'star',
    slow: 1.2,
    group: 'duelSky',
    tier: 0,
  },
  {
    id: 'cinder',
    stage: 5,
    skill: 'tens100',
    example: '34 + 20',
    energy: 40,
    weakTo: 'cloud',
    slow: 1.4,
    group: 'duelSky',
    tier: 0,
  },
  {
    id: 'moth',
    stage: 6,
    skill: 'times',
    example: '5 × 4',
    energy: 38,
    weakTo: 'rainbow',
    slow: 1.4,
    group: 'duelSky',
    tier: 0,
  },
  {
    id: 'frost',
    stage: 7,
    skill: 'missing',
    example: '7 + ? = 12',
    energy: 34,
    weakTo: 'fire',
    slow: 1.4,
    group: 'duelNight',
    tier: 1,
  },
  {
    id: 'grumble',
    stage: 8,
    skill: 'mixed',
    example: '6 × 5',
    energy: 50,
    weakTo: 'star',
    slow: 1.4,
    group: 'duelNight',
    tier: 1,
    boss: true,
  },
];

export const duelLevels: readonly Level[] = SPRITES.map((sprite) => ({
  id: `dragon-duel-${sprite.stage}`,
  example: sprite.example,
  title: `duel${sprite.stage}` as MessageKey,
  description: `duel${sprite.stage}Help` as MessageKey,
  skills: ['dragon-duel', sprite.skill],
  format: 'dragon-duel',
  group: sprite.group,
}));
