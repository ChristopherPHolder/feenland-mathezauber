import type { Level, Translate } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

/**
 * The picnic's levels as the menu needs them: names, topics and examples. What a level asks is
 * made in `picnic-levels.ts`, which loads with the game (see docs/architecture/loading.md).
 */
export interface PicnicStage {
  readonly stage: number;
  /** The topic on the games hub. */
  readonly group: MessageKey;
  /** What the level is about, for the hub's skill list. */
  readonly skill: string;
  /** Stars the round needs to count as mastered. */
  readonly masteryStars: 2 | 3;
  /** A worked example for the hub card; "{of}" becomes the local word for "of". */
  readonly example: string;
}

/**
 * In playing order, the master level last. The numbers stay as ids, so a later level can sit
 * between two older ones.
 */
export const picnicStages: readonly PicnicStage[] = [
  {
    stage: 1,
    group: 'picnicHalves',
    skill: 'halves',
    masteryStars: 2,
    example: '½ + ½ = 1',
  },
  {
    stage: 2,
    group: 'picnicHalves',
    skill: 'quarters',
    masteryStars: 2,
    example: '¼ + ¼ + ¼ + ¼ = 1',
  },
  {
    stage: 3,
    group: 'picnicHalves',
    skill: 'thirds-sixths',
    masteryStars: 2,
    example: '⅓ + ⅓ + ⅓ = 1',
  },
  {
    stage: 13,
    group: 'picnicHalves',
    skill: 'eighths',
    masteryStars: 2,
    example: '½ → ¼ → ⅛',
  },
  {
    stage: 4,
    group: 'picnicName',
    skill: 'unit-fractions',
    masteryStars: 2,
    example: '½ ⅓ ¼ ⅙ ⅛',
  },
  {
    stage: 5,
    group: 'picnicName',
    skill: 'non-unit-fractions',
    masteryStars: 2,
    example: '¾ ⅔ ⅝',
  },
  {
    stage: 6,
    group: 'picnicName',
    skill: 'fractions-of-length',
    masteryStars: 2,
    example: '⅗',
  },
  {
    stage: 7,
    group: 'picnicMore',
    skill: 'compare-unit-fractions',
    masteryStars: 2,
    example: '⅓ > ⅙',
  },
  {
    stage: 8,
    group: 'picnicMore',
    skill: 'equivalent-fractions',
    masteryStars: 2,
    example: '½ = 2⁄4',
  },
  {
    stage: 14,
    group: 'picnicMore',
    skill: 'compare-same-size',
    masteryStars: 2,
    example: '⅝ > ⅜',
  },
  {
    stage: 18,
    group: 'picnicMore',
    skill: 'compare-to-half',
    masteryStars: 2,
    example: '⅝ > ½',
  },
  {
    stage: 15,
    group: 'picnicTogether',
    skill: 'whole-as-fraction',
    masteryStars: 2,
    example: '4⁄4 = 1',
  },
  {
    stage: 16,
    group: 'picnicTogether',
    skill: 'add-same-size',
    masteryStars: 2,
    example: '⅜ + ⅜ = 6⁄8',
  },
  {
    stage: 19,
    group: 'picnicTogether',
    skill: 'subtract-same-size',
    masteryStars: 2,
    example: '⅞ − ⅜ = 4⁄8',
  },
  {
    stage: 9,
    group: 'picnicGroups',
    skill: 'fraction-of-set',
    masteryStars: 2,
    example: '⅓ {of} 12 = 4',
  },
  {
    stage: 10,
    group: 'picnicGroups',
    skill: 'fraction-of-set',
    masteryStars: 2,
    example: '⅕ {of} 40 = 8',
  },
  {
    stage: 11,
    group: 'picnicGroups',
    skill: 'non-unit-fraction-of-set',
    masteryStars: 2,
    example: '¾ {of} 12 = 9',
  },
  {
    stage: 17,
    group: 'picnicGroups',
    skill: 'fraction-of-measure',
    masteryStars: 2,
    example: '¼ {of} 60 min',
  },
  {
    stage: 20,
    group: 'picnicGroups',
    skill: 'whole-from-part',
    masteryStars: 2,
    example: '⅓ = 4 → 12',
  },
  {
    stage: 12,
    group: 'picnicMaster',
    skill: 'fractions-mixed',
    masteryStars: 3,
    example: '⅔ · ½ = 2⁄4 · ¾ {of} 20',
  },
];

export const TOTAL_STAGES = picnicStages.length;

export const picnicLevels: readonly Level[] = picnicStages.map((stage) => ({
  id: `picnic-${stage.stage}`,
  example: (t: Translate) => picnicExample(stage, t('picnicOf')),
  title: `picnic${stage.stage}` as MessageKey,
  description: `picnic${stage.stage}Help` as MessageKey,
  skills: ['fractions', stage.skill],
  format: 'picnic',
  group: stage.group,
}));

export function picnicStage(id: string | null | undefined): PicnicStage | undefined {
  const match = /^picnic-([1-9]\d*)$/.exec(id ?? '');
  return match ? picnicStages.find((stage) => stage.stage === Number(match[1])) : undefined;
}

export function picnicPosition(stage: PicnicStage): number {
  return picnicStages.indexOf(stage) + 1;
}

/** The hub card's example, with "of" in the child's language. */
export const picnicExample = (stage: PicnicStage, of: string) => stage.example.replace('{of}', of);

export function isMastered(stage: PicnicStage, stars: number): boolean {
  return stars >= stage.masteryStars;
}
