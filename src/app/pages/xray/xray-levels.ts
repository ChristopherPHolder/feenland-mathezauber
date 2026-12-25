import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. Who comes in every level is in
// `xray-stages.ts`, which loads with the game.

const CARDS: readonly (readonly [group: MessageKey, example: string])[] = [
  ['xraySwallowTopic', '🐶 ?'],
  ['xraySwallowTopic', '🍎 + ?'],
  ['xrayBonesTopic', '💀 🦴'],
  ['xrayBonesTopic', '🦴 ⚡'],
  ['xrayWhoTopic', '🐘 🐍 🐟'],
  ['xrayInsideTopic', '🧠 🫀 🫁'],
  ['xrayBonesTopic', '🦵 💪'],
  ['xrayWayTopic', '🍎 → ? → ?'],
  ['xrayInsideTopic', '🧠 = ?'],
  ['xrayWhoTopic', '🐱 🐶 🐰'],
  ['xrayWayTopic', '🍎 💨'],
  ['xrayBonesTopic', '🦒 🦇 🐧'],
  ['xrayBonesTopic', '🦴 = ?'],
  ['xrayInsideTopic', '🦴 🧠 🍎'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const xrayLevels: readonly Level[] = CARDS.map(([group, example], index) => ({
  id: `xray-${index + 1}`,
  title: `xray${index + 1}` as MessageKey,
  description: `xray${index + 1}Help` as MessageKey,
  skills: ['body'],
  format: 'xray-clinic',
  group,
  example,
}));
