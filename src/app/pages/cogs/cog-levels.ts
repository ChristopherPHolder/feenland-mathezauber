import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. What the machines of every level are like
// is in `cog-stages.ts`, which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['cogBuildTopic', '⚙️ + ⚙️'],
  ['cogWayTopic', '↻ ↺ ?'],
  ['cogWayTopic', '↻ ↺ ↻ ?'],
  ['cogBuildTopic', '↻ → ↺'],
  ['cogBuildTopic', '🐻 ⚙️ 🦊'],
  ['cogSpeedTopic', '🐇 ?'],
  ['cogSpeedTopic', '🐇 🐌 ?'],
  ['cogSpeedTopic', '⚙️ = 🐇'],
  ['cogWayTopic', '⚙️ ➰ ⚙️'],
  ['cogBuildTopic', '➰ ↺'],
  ['cogBuildTopic', '⚙️ ⚙️ ⚙️ ✋'],
  ['cogSpeedTopic', '1 × ⚙️ = ?'],
  ['cogBuildTopic', '↺ 🐌'],
  ['cogBuildTopic', '🎵 ⚙️'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const cogLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `cog-${index + 1}`,
  title: `cog${index + 1}` as MessageKey,
  description: `cog${index + 1}Help` as MessageKey,
  skills: ['gears'],
  format: 'music-box',
  group,
  example,
}));
