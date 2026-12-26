import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. The farms are in `farm-stages.ts`,
// which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['farmHenTopic', '🐔 → 🥚'],
  ['farmHenTopic', '🐔 🐔 → 🥚'],
  ['farmHenTopic', '3 🥚 = 🐔'],
  ['farmHenTopic', '🐔 / 🦆'],
  ['farmChainTopic', '🥚 → 🐮 → 🥛'],
  ['farmChainTopic', '🥚 + 🥛'],
  ['farmChainTopic', '🥚 → 🥛 → 🧶'],
  ['farmChainTopic', '🚚 🚚 🚚'],
  ['farmRoomTopic', '🐔 🐔 🦆 🦆'],
  ['farmRoomTopic', '🥚 + 🥛'],
  ['farmRoomTopic', '🥚 + 🥛 + 🧶'],
  ['farmFoxTopic', '3 🚚'],
  ['farmFoxTopic', '🥚 / 🥛'],
  ['farmFoxTopic', '🥚 / 🥛 / 🧶'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const farmLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `farm-${index + 1}`,
  title: `farm${index + 1}` as MessageKey,
  description: `farm${index + 1}Help` as MessageKey,
  skills: ['investing'],
  format: 'growing-farm',
  group,
  example,
}));
