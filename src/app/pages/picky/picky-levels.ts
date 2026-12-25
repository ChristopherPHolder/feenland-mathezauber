import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. What happens in every level is in
// `picky-stages.ts`, which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['pickyEaterTopic', '✓ ✓ ✗ → ?'],
  ['pickyEaterTopic', '✓ ✗ ✓ → ?'],
  ['pickyEaterTopic', '✓ ✓ ✗ ✗ → ?'],
  ['pickyLookTopic', '✓ ✓ ✓ ✗ → ?'],
  ['pickyLookTopic', '✓ ✗ ✗ ✓ → ?'],
  ['pickyBitesTopic', '3 ? 2 ✓✗'],
  ['pickyBitesTopic', '4 ? 2 ✓✗'],
  ['pickyBitesTopic', '6 ? 3 ✓✗'],
  ['pickyTwoTopic', 'A ∩ B'],
  ['pickyTwoTopic', 'A ∩ B'],
  ['pickyTwoTopic', 'A ∩ B'],
  ['pickyFeastTopic', '● + ■'],
  ['pickyFeastTopic', 'A … ?'],
  ['pickyFeastTopic', '? ? ? ?'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const pickyLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `picky-${index + 1}`,
  title: `picky${index + 1}` as MessageKey,
  description: `picky${index + 1}Help` as MessageKey,
  skills: ['rules'],
  format: 'picky-monsters',
  group,
  example,
}));
