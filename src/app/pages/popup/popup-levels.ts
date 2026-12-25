import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. What is on the pages of every level is in
// `popup-stages.ts`, which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['popupWriteTopic', '▢▢▢'],
  ['popupWriteTopic', '▢▢▢▢ + ABC'],
  ['popupCrossTopic', '▢▢▢ ╋ ▢▢▢'],
  ['popupCrossTopic', '3 × ▢▢▢'],
  ['popupWriteTopic', 'B? D? P?'],
  ['popupMendTopic', 'ABX'],
  ['popupCrossTopic', '2 × ▢▢▢ + ?'],
  ['popupPlaceTopic', 'ABC → ▢▢▢'],
  ['popupWriteTopic', '▢▢▢▢▢▢▢▢'],
  ['popupCrossTopic', '4 × ▢▢▢'],
  ['popupReadTopic', '“…” → ▢▢▢'],
  ['popupPlaceTopic', '5 × ABC → ▢'],
  ['popupMendTopic', 'ABX ╋ XBC'],
  ['popupReadTopic', '▢ ? ABX → ▢'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const popupLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `popup-${index + 1}`,
  title: `popup${index + 1}` as MessageKey,
  description: `popup${index + 1}Help` as MessageKey,
  skills: ['spelling'],
  format: 'popup-book',
  group,
  example,
}));
