import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. What happens in every level is in
// `planets-stages.ts`, which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['planetsPathTopic', '☀️ 1 2 3 4'],
  ['planetsPathTopic', '☀️ 1 … 6'],
  ['planetsPathTopic', '☀️ 1 … 8'],
  ['planetsAllTopic', '☀️ 1 ? 3 ?'],
  ['planetsAllTopic', '☀️ ? ? ? …'],
  ['planetsAllTopic', '☀️ 1 … 8'],
  ['planetsSizeTopic', '● ⬤'],
  ['planetsSizeTopic', '☀️ > ⬤ > ●'],
  ['planetsSizeTopic', '· • ● ⬤'],
  ['planetsFlightTopic', '🚀 🔥 🏠'],
  ['planetsFlightTopic', '🚀 🌋 💍'],
  ['planetsFlightTopic', '🚀 3.'],
  ['planetsTourTopic', '🚀 → → '],
  ['planetsTourTopic', '🚀 ⛽'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const planetsLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `planets-${index + 1}`,
  title: `planets${index + 1}` as MessageKey,
  description: `planets${index + 1}Help` as MessageKey,
  skills: ['planets'],
  format: 'runaway-planets',
  group,
  example: example.trim(),
}));
