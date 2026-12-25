import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. What happens in every level is in
// `ball-stages.ts`, which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['ballThirdTopic', '● ● + ?'],
  ['ballThirdTopic', '● ■ + ?'],
  ['ballThirdTopic', '●● ■■ + ?'],
  ['ballFindTopic', '3 / 5'],
  ['ballFindTopic', '3 / 6'],
  ['ballFindTopic', '3 / 8'],
  ['ballClearTopic', '9 → 0'],
  ['ballClearTopic', '9 → 6 → 3 → 0'],
  ['ballClearTopic', '6 × 3'],
  ['ballNoxTopic', '4 : 3'],
  ['ballNoxTopic', '5 : 4'],
  ['ballMasterTopic', '●● ■■ + ?'],
  ['ballMasterTopic', '3 / 0 ?'],
  ['ballMasterTopic', '5 × 3'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const ballLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `ball-${index + 1}`,
  title: `ball${index + 1}` as MessageKey,
  description: `ball${index + 1}Help` as MessageKey,
  skills: ['features'],
  format: 'butterfly-ball',
  group,
  example,
}));
