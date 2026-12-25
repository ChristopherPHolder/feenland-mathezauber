import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. The leaves are in `jam-stages.ts`, which
// loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['jamRoomTopic', '→ ❀'],
  ['jamRoomTopic', '↓ → ❀'],
  ['jamRoomTopic', '↓ ← → ❀'],
  ['jamLongTopic', '↓ ↓ → ❀'],
  ['jamLongTopic', '← ↓ ↓ → ❀'],
  ['jamLongTopic', '← ↑ → ↓ ❀'],
  ['jamDewTopic', '● ↓ → ❀'],
  ['jamDewTopic', '● ← ↓ → ❀'],
  ['jamDewTopic', '● ● ↑ ← ❀'],
  ['jamTwoTopic', '→ ❀ ↑ ❀'],
  ['jamTwoTopic', '↓ → ❀ ↑ ❀'],
  ['jamTwoTopic', '← ↓ → ❀ ❀'],
  ['jamKnotTopic', '↑ → ↓ ← ❀'],
  ['jamKnotTopic', '↻ ↑ → ↓ ❀'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const jamLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `jam-${index + 1}`,
  title: `jam${index + 1}` as MessageKey,
  description: `jam${index + 1}Help` as MessageKey,
  skills: ['logic'],
  format: 'caterpillar-jam',
  group,
  example,
}));
