import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. The messages are made in `agent-game.ts`,
// which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['agentSignsTopic', '★ ☾ ♥ → ?'],
  ['agentSignsTopic', '★ ☾ ♥ ☂ → ?'],
  ['agentSignsTopic', '? → ★ ☾ ♥'],
  ['agentSignsTopic', '★ ↔ A'],
  ['agentSignsTopic', '⌟ ⊔ ⌞ → ?'],
  ['agentSignsTopic', '⌟ ⊔ ⌞ ⊏ ⊐ → ?'],
  ['agentNumbersTopic', '3 · 1 · 2 → ?'],
  ['agentNumbersTopic', '5 + 3 → H'],
  ['agentNumbersTopic', 'C + 2 → E'],
  ['agentNumbersTopic', '7 · 4 + 1 · – 3'],
  ['agentWheelTopic', 'D → A'],
  ['agentWheelTopic', 'D G K P R → ?'],
  ['agentWheelTopic', 'K = E'],
  ['agentWheelTopic', 'B – – –'],
  ['agentWheelTopic', '? ? ? ?'],
  ['agentWheelTopic', 'K = E · B – – · ?'],
  ['agentCrackTopic', '★ ☾ ♥ = 1'],
  ['agentCrackTopic', '★ ☾ ♥ = 2'],
  ['agentCrackTopic', '★ ☾ ♥ ☂ ✿ ⚑ → ?'],
  ['agentCrackTopic', '★ + 3 → ?'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const agentLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `agent-${index + 1}`,
  title: `agent${index + 1}` as MessageKey,
  description: `agent${index + 1}Help` as MessageKey,
  skills: ['codes'],
  format: 'agent-chameleon',
  group,
  example,
}));
