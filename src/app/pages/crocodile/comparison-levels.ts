import type { Level, Translate } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The levels as the menu knows them. This file is part of the start download, so nothing that
// makes puzzles belongs here.

export type ComparisonSkill =
  | 'numbers10'
  | 'numbers20'
  | 'numbers100'
  | 'numbers1000'
  | 'sums10'
  | 'sums'
  | 'differences10'
  | 'differences'
  | 'twoSides'
  | 'mixed'
  | 'twoSides100'
  | 'easyTimes'
  | 'times'
  | 'times100'
  | 'halves'
  | 'share'
  | 'timesOrShare'
  | 'leaf'
  | 'units'
  | 'clever';
export type ComparisonGroup =
  | 'crocNumbers'
  | 'crocWorkOut'
  | 'crocHundred'
  | 'crocTimes'
  | 'crocShare'
  | 'crocClever';
export interface ComparisonStage {
  /** The number in the level id `crocodile-<n>`; saved progress uses it, so never change it. */
  readonly stage: number;
  /** Position in the pond's list of levels, easiest first. */
  readonly position: number;
  readonly group: ComparisonGroup;
  readonly skill: ComparisonSkill;
  readonly max: 10 | 20 | 30 | 40 | 100 | 1000;
  readonly example: string;
  /** Snacks in a round: quick looks get more of them, so every round lasts two to four minutes. */
  readonly snacks: number;
}
/** The usual round; plain-number levels run longer and are listed with their own length. */
export const ROUND_LENGTH = 10;
/** Easiest first. Stages 1 to 7 are the original levels; later ones filled the gaps around them. */
export const comparisonStages: readonly ComparisonStage[] = (
  [
    { stage: 8, group: 'crocNumbers', skill: 'numbers10', max: 10, example: '3 ○ 7', snacks: 15 },
    { stage: 1, group: 'crocNumbers', skill: 'numbers20', max: 20, example: '5 ○ 12', snacks: 15 },
    {
      stage: 2,
      group: 'crocNumbers',
      skill: 'numbers100',
      max: 100,
      example: '47 ○ 74',
      snacks: 15,
    },
    {
      stage: 9,
      group: 'crocNumbers',
      skill: 'numbers1000',
      max: 1000,
      example: '408 ○ 480',
      snacks: 12,
    },
    {
      stage: 18,
      group: 'crocNumbers',
      skill: 'leaf',
      max: 1000,
      example: '5🍃 ○ 48',
      snacks: 12,
    },
    { stage: 10, group: 'crocWorkOut', skill: 'sums10', max: 10, example: '3 + 4 ○ 8', snacks: 12 },
    { stage: 3, group: 'crocWorkOut', skill: 'sums', max: 20, example: '7 + 6 ○ 14', snacks: 12 },
    {
      stage: 11,
      group: 'crocWorkOut',
      skill: 'differences10',
      max: 10,
      example: '9 − 3 ○ 5',
      snacks: 12,
    },
    {
      stage: 4,
      group: 'crocWorkOut',
      skill: 'differences',
      max: 20,
      example: '19 − 8 ○ 10',
      snacks: 12,
    },
    {
      stage: 5,
      group: 'crocWorkOut',
      skill: 'twoSides',
      max: 20,
      example: '5 + 7 ○ 6 + 6',
      snacks: 10,
    },
    {
      stage: 6,
      group: 'crocHundred',
      skill: 'mixed',
      max: 100,
      example: '40 + 8 ○ 50',
      snacks: 12,
    },
    {
      stage: 12,
      group: 'crocHundred',
      skill: 'twoSides100',
      max: 100,
      example: '30 + 15 ○ 50 − 4',
      snacks: 10,
    },
    {
      stage: 13,
      group: 'crocTimes',
      skill: 'easyTimes',
      max: 100,
      example: '5 × 3 ○ 12',
      snacks: 12,
    },
    { stage: 7, group: 'crocTimes', skill: 'times', max: 30, example: '4 × 5 ○ 3 × 7', snacks: 10 },
    {
      stage: 14,
      group: 'crocTimes',
      skill: 'times100',
      max: 100,
      example: '6 × 7 ○ 8 × 5',
      snacks: 10,
    },
    {
      stage: 15,
      group: 'crocShare',
      skill: 'halves',
      max: 40,
      example: '½ of 16 ○ 7',
      snacks: 12,
    },
    {
      stage: 16,
      group: 'crocShare',
      skill: 'share',
      max: 100,
      example: '30 ÷ 5 ○ 7',
      snacks: 10,
    },
    {
      stage: 17,
      group: 'crocShare',
      skill: 'timesOrShare',
      max: 100,
      example: '4 × 3 ○ 24 ÷ 2',
      snacks: 10,
    },
    {
      stage: 19,
      group: 'crocClever',
      skill: 'units',
      max: 1000,
      example: '2 m ○ 150 cm',
      snacks: 12,
    },
    {
      stage: 20,
      group: 'crocClever',
      skill: 'clever',
      max: 100,
      example: '48 + 27 ○ 49 + 27',
      snacks: 12,
    },
  ] as const
).map((stage, index) => ({ ...stage, position: index + 1 }));
/** Every level stays open so a child can pick any crocodile; stars still reward mastery. */
export const comparisonLevels: readonly Level[] = comparisonStages.map((config) => ({
  id: `crocodile-${config.stage}`,
  example: (t: Translate) => localSide(config.example, t('crocHalfOf'), t('divide')),
  title: `crocodile${config.stage}` as MessageKey,
  description: `crocodile${config.stage}Help` as MessageKey,
  skills: ['compare-numbers', config.skill],
  format: 'crocodile',
  group: config.group,
}));
/** How a halving side starts in `Side.text`; the screen swaps "of" for the child's language. */
export const HALF_OF = '½ of ';
/**
 * Puts a side or a level example into the child's language: "½ of 16" becomes "½ von 16", and ÷
 * becomes the division sign the child's school writes (German and French use `:`).
 */
export function localSide(text: string, of: string, divide = '÷'): string {
  return text.replaceAll(HALF_OF, `½ ${of} `).replaceAll(' ÷ ', ` ${divide} `);
}
