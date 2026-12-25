import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. What happens in every level is in
// `globe-stages.ts`, which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['globeTurnTopic', '🌍 🦁'],
  ['globeTurnTopic', '🌍 ⬆ ⬇'],
  ['globeAreaTopic', '🌍 Aa'],
  ['globeAreaTopic', '🌍 ?'],
  ['globeAreaTopic', '🌊 ?'],
  ['globeAnimalTopic', '🦒 🏠?'],
  ['globeAnimalTopic', '🦙 🏠?'],
  ['globeCompassTopic', '🧭'],
  ['globeCompassTopic', '🗼 ?'],
  ['globeCompassTopic', '🗺 ?'],
  ['globeEuropeTopic', '🇪🇺 ?'],
  ['globeEuropeTopic', '🏛 ?'],
  ['globeEuropeTopic', '🏳 ?'],
  ['globeTourTopic', '1 → 2 → 3'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const globeLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `globe-${index + 1}`,
  title: `globe${index + 1}` as MessageKey,
  description: `globe${index + 1}Help` as MessageKey,
  skills: ['geography'],
  format: 'around-the-world',
  group,
  example,
}));
