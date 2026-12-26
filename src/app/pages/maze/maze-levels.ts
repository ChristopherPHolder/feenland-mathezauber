import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. The libraries are in `maze-stages.ts`,
// which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['mazeRoundTopic', '⇄'],
  ['mazeRoundTopic', '⇄ ⇅'],
  ['mazeRoundTopic', '⇄ ⇄ ⇅ ⇅'],
  ['mazeRoundTopic', '⇄ + ⇅'],
  ['mazeRoundTopic', '⇄ ↑ ⇅'],
  ['mazeLooseTopic', '╋ →'],
  ['mazeLooseTopic', '↻ ┗ →'],
  ['mazeLooseTopic', '↻ ┗ + ↻ ┃'],
  ['mazeTourTopic', '① ② ③ ④ ⑤'],
  ['mazeTourTopic', '① ② ③ ④ ↻'],
  ['mazeMatchTopic', '1 : 1'],
  ['mazeMatchTopic', '2 : 2'],
  ['mazeMatchTopic', '3 : 3'],
  ['mazeMatchTopic', '7 × 7'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const mazeLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `maze-${index + 1}`,
  title: `maze${index + 1}` as MessageKey,
  description: `maze${index + 1}Help` as MessageKey,
  skills: ['foresight'],
  format: 'wandering-library',
  group,
  example,
}));
