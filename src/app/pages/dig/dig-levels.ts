import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. What happens in every level is in
// `dig-stages.ts`, which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['digOneTopic', '4 × 4'],
  ['digOneTopic', '5 × 5'],
  ['digOneTopic', '5 × 5'],
  ['digSureTopic', '6 × 6'],
  ['digSureTopic', '6 × 6'],
  ['digTwoTopic', '2 1'],
  ['digTwoTopic', '1 1 1'],
  ['digTwoTopic', '2 1 2'],
  ['digBigTopic', '7 × 7'],
  ['digBigTopic', '7 × 7'],
  ['digBigTopic', '8 × 8'],
  ['digLostTopic', '3 ?'],
  ['digLostTopic', '? 2 ?'],
  ['digLostTopic', '? ? ?'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const digLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `dig-${index + 1}`,
  title: `dig${index + 1}` as MessageKey,
  description: `dig${index + 1}Help` as MessageKey,
  skills: ['deduction'],
  format: 'meerkat-dig',
  group,
  example,
}));
