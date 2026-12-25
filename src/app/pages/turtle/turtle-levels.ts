import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The level list is in the start bundle, for the catalog. The shells, the tiles and the neighbours
// are in `turtle-stages.ts`, which loads with the game.

interface Card {
  readonly group: MessageKey;
  readonly example: string;
  /** What the sums at the end practise. */
  readonly skill: 'add' | 'times';
}
const card = (group: MessageKey, example: string, skill: Card['skill'] = 'times'): Card => ({
  group,
  example,
  skill,
});

const CARDS: readonly Card[] = [
  card('turtleGrowTopic', '4 + 6 = 10', 'add'),
  card('turtleGrowTopic', '3 + 5 + 6', 'add'),
  card('turtleGrowTopic', '2 + 4 + 5 + 3', 'add'),
  card('turtleHouseTopic', '5 × 2 = 10'),
  card('turtleHouseTopic', '6 × 3 = 18'),
  card('turtleHouseTopic', '8 × 3 = 24'),
  card('turtleWildTopic', '? × ? = 18'),
  card('turtleWildTopic', '? × ? = 20'),
  card('turtleWildTopic', '? × ? = 32'),
  card('turtleWishTopic', '18 + 6 + 10'),
  card('turtleWishTopic', '7 × 3 + 10'),
  card('turtleRivalTopic', '14 > 12'),
  card('turtleRivalTopic', '27 > 24'),
  card('turtleRivalTopic', '45 > 41'),
];
export const TOTAL_STAGES = CARDS.length;

/** The game's levels in the catalog. */
export const turtleLevels: readonly Level[] = CARDS.map(({ group, example, skill }, index) => ({
  id: `turtle-${index + 1}`,
  title: `turtle${index + 1}` as MessageKey,
  description: `turtle${index + 1}Help` as MessageKey,
  skills: ['land-tiles', skill],
  format: 'turtle-land',
  group,
  example,
}));
