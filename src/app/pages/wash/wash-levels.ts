import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. The rules of every wash are in
// `wash-stages.ts`, which loads with the game.

type Skill = 'number-line' | 'patterns' | 'skip-counting';
const CARDS: readonly (readonly [group: MessageKey, example: string, skill: Skill])[] = [
  ['washRowTopic', '3 4 5', 'number-line'],
  ['washRowTopic', '6 7 8 9', 'number-line'],
  ['washRowTopic', '14 15 16', 'number-line'],
  ['washSetTopic', '7 7 7', 'patterns'],
  ['washSetTopic', '4 5 6 · 8 8 8', 'patterns'],
  ['washRehangTopic', '5 → 5 5 5', 'patterns'],
  ['washRehangTopic', '2 3 4 | 5 6 7', 'patterns'],
  ['washRehangTopic', '12 → 12 12 12', 'patterns'],
  ['washStepTopic', '4 6 8', 'skip-counting'],
  ['washStepTopic', '15 20 25', 'skip-counting'],
  ['washStepTopic', '12 16 20', 'skip-counting'],
  ['washBigTopic', '4 → 5 → 6', 'patterns'],
  ['washBigTopic', '9 → 10 → 11', 'patterns'],
  ['washBigTopic', '21 28 35', 'skip-counting'],
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const washLevels: readonly Level[] = CARDS.map(([group, example, skill], index) => ({
  id: `wash-${index + 1}`,
  title: `wash${index + 1}` as MessageKey,
  description: `wash${index + 1}Help` as MessageKey,
  skills: [skill],
  format: 'washing-day',
  group,
  example,
}));
