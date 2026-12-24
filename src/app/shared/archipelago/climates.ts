/** What grows on an island. */
export type Plant =
  | 'oak'
  | 'palm'
  | 'pine'
  | 'snowPine'
  | 'autumn'
  | 'blossom'
  | 'mushroom'
  | 'glowMushroom'
  | 'candy'
  | 'crystal'
  | 'bush'
  | 'rock'
  | 'flowers'
  | 'cactus';

/** The look of an island: its ground, its cliffs and what grows there. */
export interface Climate {
  readonly grass: string;
  readonly lip: string;
  readonly earth: string;
  readonly sand: string;
  readonly path: string;
  readonly plants: readonly Plant[];
  /** The water round the level map: at the shore, and out in the deep. */
  readonly shallow: string;
  readonly deep: string;
}

const day = { shallow: '#a6f0e6', deep: '#2cb1d6' };
const dusk = { shallow: '#8fa6ff', deep: '#3a4aa8' };

const meadow: Climate = {
  ...day,
  grass: '#86d45f',
  lip: '#5fb347',
  earth: '#b07d4f',
  sand: '#f5e3ad',
  path: '#f6dfa6',
  plants: ['oak', 'oak', 'bush', 'flowers', 'flowers', 'rock'],
};
const jungle: Climate = {
  ...meadow,
  grass: '#68c456',
  lip: '#419a42',
  earth: '#94683f',
  plants: ['palm', 'palm', 'bush', 'oak', 'flowers', 'rock'],
};
const beach: Climate = {
  ...meadow,
  grass: '#f3dc98',
  lip: '#e0bf72',
  earth: '#c99a5b',
  path: '#fff3cf',
  plants: ['palm', 'palm', 'cactus', 'rock', 'flowers', 'bush'],
};
const snow: Climate = {
  ...day,
  grass: '#f4f9ff',
  lip: '#cfe0f3',
  earth: '#8d9bb5',
  sand: '#dcebf7',
  path: '#d3dff0',
  plants: ['snowPine', 'snowPine', 'snowPine', 'rock', 'crystal'],
  shallow: '#c4f2fa',
  deep: '#4aa5d8',
};
const night: Climate = {
  ...dusk,
  grass: '#6b63c9',
  lip: '#4d45a3',
  earth: '#4a3f7d',
  sand: '#a79ff0',
  path: '#b9b2f7',
  plants: ['glowMushroom', 'crystal', 'pine', 'glowMushroom', 'flowers', 'rock'],
};
const swamp: Climate = {
  ...meadow,
  grass: '#9a83d6',
  lip: '#7460b4',
  earth: '#5f4a80',
  sand: '#cdbdf0',
  path: '#e0d3fb',
  plants: ['mushroom', 'glowMushroom', 'crystal', 'pine', 'bush', 'rock'],
  shallow: '#bff0d5',
  deep: '#3f9fb4',
};
const autumn: Climate = {
  ...meadow,
  grass: '#c3c752',
  lip: '#9ca23c',
  earth: '#94623c',
  plants: ['autumn', 'autumn', 'pine', 'bush', 'mushroom', 'rock'],
};
const candy: Climate = {
  ...meadow,
  grass: '#ffc4dc',
  lip: '#f28fb8',
  earth: '#b5744a',
  sand: '#fff0dc',
  path: '#fff4e2',
  plants: ['candy', 'candy', 'blossom', 'candy', 'flowers'],
};
const stone: Climate = {
  ...meadow,
  grass: '#b9c98c',
  lip: '#93a569',
  earth: '#8b8577',
  sand: '#e2dbc4',
  path: '#ece4cc',
  plants: ['rock', 'pine', 'rock', 'bush', 'oak'],
};
const volcano: Climate = {
  ...meadow,
  grass: '#e08a5a',
  lip: '#b7603c',
  earth: '#6d4238',
  sand: '#f0c08c',
  path: '#ffd9a4',
  plants: ['rock', 'cactus', 'rock', 'crystal', 'bush'],
};
const blossom: Climate = {
  ...meadow,
  grass: '#a5dd7a',
  lip: '#77ba58',
  plants: ['blossom', 'blossom', 'flowers', 'flowers', 'bush'],
};

const CLIMATES: Readonly<Record<string, Climate>> = {
  'friends-of-ten': meadow,
  'compare-crocodile': jungle,
  'mushroom-drums': autumn,
  fireworks: night,
  meadow,
  'number-walls': stone,
  'unicorn-race': blossom,
  'treasure-lock': jungle,
  potions: swamp,
  bakery: candy,
  'star-catcher': night,
  gondola: snow,
  picnic: blossom,
  scales: stone,
  'beaver-bridge': autumn,
  'pattern-weaver': autumn,
  'story-theatre': blossom,
  market: beach,
  'clock-tower': snow,
  'dragon-duel': volcano,
  'gem-mine': stone,
  'hundred-garden': night,
  'glass-workshop': beach,
  'pack-my-suitcase': beach,
  book: meadow,
  dragons: volcano,
};

/** A game without a climate of its own is a green meadow. */
export const climateOf = (id: string): Climate => CLIMATES[id] ?? meadow;
