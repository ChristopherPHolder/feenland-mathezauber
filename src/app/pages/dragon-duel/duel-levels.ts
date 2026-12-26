import type { Level, Translate } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';
import type { DragonElement } from '../../core/dragons/dragons';
import type { SpriteId } from '../../shared/three/sprites/sprite-looks';
import type { SumKind, Tier } from '../../core/facts/quick-sums';

// The levels as the menu knows them. This file is part of the start download, so nothing that
// makes puzzles belongs here.

/**
 * Dragon Duels: a turn-based battle where every right answer is the dragon's attack. Pure rules
 * only: the page owns time, the scene only draws.
 */
export type { SpriteId };

export interface Sprite {
  readonly id: SpriteId;
  /** The number in the level id, never renumbered; its place in the list is what a child sees. */
  readonly stage: number;
  readonly skill: SumKind;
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

/** One row per sprite, in the order a child meets them: this file is part of the start download. */
type Row = readonly [
  id: SpriteId,
  stage: number,
  skill: SumKind,
  example: string,
  energy: number,
  weakTo: DragonElement,
  slow: number,
  tier: Tier,
  boss?: boolean,
];

const GROUPS: readonly (readonly [MessageKey, readonly Row[]])[] = [
  [
    'duelMeadow',
    [
      ['pebble', 1, 'add10', '3 + 4', 46, 'water', 1, 0],
      ['puddle', 2, 'take10', '9 − 4', 44, 'leaf', 1, 0],
      ['acorn', 9, 'fillTen', '7 + ? = 10', 44, 'fire', 1.1, 0],
      ['bramble', 3, 'plusMinus20', '15 − 7', 42, 'fire', 1.2, 0],
      ['buzzy', 10, 'three', '8 + 2 + 5', 42, 'cloud', 1.2, 0],
    ],
  ],
  [
    'duelSky',
    [
      ['gusty', 4, 'doubles', '7 + 8', 40, 'star', 1.2, 0],
      ['cinder', 5, 'tens100', '34 + 20', 40, 'cloud', 1.3, 0],
      ['shelly', 11, 'plus100', '36 + 7', 38, 'star', 1.4, 0],
      ['moth', 6, 'times', '5 × 4', 38, 'rainbow', 1.3, 0],
      ['pinch', 12, 'share', '20 ÷ 5', 38, 'leaf', 1.4, 0],
    ],
  ],
  [
    'duelNight',
    [
      ['inky', 13, 'missing100', '34 + ? = 60', 36, 'rainbow', 1.4, 0],
      ['prickle', 14, 'tables', '6 × 7', 36, 'water', 1.4, 0],
      ['frost', 7, 'missing', '7 + ? = 12', 34, 'fire', 1.4, 1],
      ['grumble', 8, 'mixed', '6 × 5', 50, 'star', 1.3, 1, true],
    ],
  ],
  [
    'duelFar',
    [
      ['clank', 15, 'missingTimes', '3 × ? = 24', 36, 'water', 1.6, 0],
      ['flicker', 16, 'twoStep', '4 × 6 − 5', 35, 'star', 1.6, 0],
      ['gumdrop', 17, 'hundreds', '450 + 30', 35, 'fire', 1.6, 1],
      ['dash', 18, 'timesShare', '42 ÷ 6', 34, 'cloud', 1.7, 1],
      ['jack', 19, 'mixed100', '62 − 37', 33, 'leaf', 1.7, 1],
      ['umbra', 20, 'grand', '8 × 7 + 4', 48, 'rainbow', 1.6, 1, true],
    ],
  ],
];

export const SPRITES: readonly Sprite[] = GROUPS.flatMap(([group, rows]) =>
  rows.map(([id, stage, skill, example, energy, weakTo, slow, tier, boss]) => ({
    id,
    stage,
    skill,
    example,
    energy,
    weakTo,
    slow,
    group,
    tier,
    ...(boss && { boss }),
  })),
);

export const duelLevels: readonly Level[] = SPRITES.map(({ stage, skill, example, group }) => ({
  id: `dragon-duel-${stage}`,
  // Children in Germany and France write a colon for sharing.
  example: (t: Translate) => example.replace('÷', t('divide')),
  title: `duel${stage}` as MessageKey,
  description: `duel${stage}Help` as MessageKey,
  skills: ['dragon-duel', skill],
  format: 'dragon-duel',
  group,
}));
