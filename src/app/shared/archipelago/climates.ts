import type { Prop } from './props';

/** What grows anywhere. */
export type WildPlant =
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

/** What stands about on an island: a plant, or a prop from the game's own world. */
export type Plant = WildPlant | Prop;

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
  /** How far the lip runs down the cliff in drops, as icing does. */
  readonly drip?: number;
}

/** A game nobody has painted yet is a green meadow. */
const MEADOW: Climate = {
  grass: '#86d45f',
  lip: '#5fb347',
  earth: '#b07d4f',
  sand: '#f5e3ad',
  path: '#f6dfa6',
  shallow: '#a6f0e6',
  deep: '#2cb1d6',
  plants: ['oak', 'oak', 'bush', 'flowers', 'flowers', 'rock'],
};

/** Every place has a ground of its own, taken from its game's own scenery. */
const CLIMATES: Readonly<Record<string, Climate>> = {
  /** The castle on its green hill. */
  'friends-of-ten': {
    grass: '#7fd05c',
    lip: '#57ab42',
    earth: '#a9794d',
    sand: '#f5e3ad',
    path: '#f1ddb0',
    shallow: '#a6f0e6',
    deep: '#2cb1d6',
    plants: ['roundTree', 'pennant', 'roundTree', 'tulip', 'bush', 'flowers'],
  },
  /** The jungle round the pond. */
  'compare-crocodile': {
    grass: '#4fb562',
    lip: '#2f8a4a',
    earth: '#86623c',
    sand: '#efe0a0',
    path: '#f0dfa2',
    shallow: '#a4f0d2',
    deep: '#25a7b8',
    plants: ['palm', 'reeds', 'palm', 'bush', 'reeds', 'flowers'],
  },
  /** A violet forest at night. */
  'mushroom-drums': {
    grass: '#5a53a8',
    lip: '#3f3984',
    earth: '#3d3169',
    sand: '#9c92e6',
    path: '#a79df2',
    shallow: '#8fa6ff',
    deep: '#34418f',
    plants: ['drumStool', 'pine', 'note', 'drumStool', 'glowMushroom'],
  },
  /** The dark hill by the lake. */
  fireworks: {
    grass: '#3f6a72',
    lip: '#2c4f58',
    earth: '#3a3a5e',
    sand: '#8d94c4',
    path: '#a9b2dc',
    shallow: '#7f93f0',
    deep: '#2c3a86',
    plants: ['rocket', 'lantern', 'pine', 'rocket', 'bush'],
  },
  /** A flower meadow in the sun. */
  meadow: {
    grass: '#a2df5e',
    lip: '#78bd42',
    earth: '#b07d4f',
    sand: '#f8e9b8',
    path: '#f6e4b0',
    shallow: '#b4f3e0',
    deep: '#35b6d2',
    plants: ['tulip', 'flowers', 'tulip', 'roundTree', 'flowers', 'bush'],
  },
  /** The building site of the towers. */
  'number-walls': {
    grass: '#d9b98c',
    lip: '#b8925f',
    earth: '#8f6a4a',
    sand: '#ecdcb8',
    path: '#f3e6c8',
    shallow: '#b2ecea',
    deep: '#3aa6cc',
    plants: ['bricks', 'roadCone', 'bricks', 'pine', 'crate'],
  },
  /** A pink racecourse. */
  'unicorn-race': {
    grass: '#b5e3a0',
    lip: '#e58fbd',
    earth: '#b27a92',
    sand: '#ffe6f1',
    path: '#ffe3ef',
    shallow: '#ffd9f0',
    deep: '#7fb4ea',
    plants: ['blossom', 'pennant', 'blossom', 'cloud', 'tulip'],
  },
  /** A crystal cave. */
  'treasure-lock': {
    grass: '#7a6a9e',
    lip: '#5a4b7d',
    earth: '#443a62',
    sand: '#b9a8d8',
    path: '#cdbff0',
    shallow: '#a6d8f0',
    deep: '#3a6fb0',
    plants: ['caveRock', 'crystal', 'torch', 'gems', 'caveRock'],
  },
  /** A witch's swamp. */
  potions: {
    grass: '#7f9a5a',
    lip: '#5f7a45',
    earth: '#544a6b',
    sand: '#c3c79a',
    path: '#d8d2ee',
    shallow: '#c6f08f',
    deep: '#4c9a7e',
    plants: ['mushroom', 'bottle', 'caveRock', 'mushroom', 'reeds'],
  },
  /** Icing over biscuit. */
  bakery: {
    grass: '#ffd3e4',
    lip: '#fff6f0',
    earth: '#c98a52',
    sand: '#f3cf9b',
    path: '#fff4e2',
    shallow: '#fff0f6',
    deep: '#f5a6c6',
    plants: ['cupcake', 'candyCane', 'donut', 'candy', 'cupcake'],
    drip: 0.34,
  },
  /** The night sky's own island. */
  'star-catcher': {
    grass: '#414b9e',
    lip: '#6a78dc',
    earth: '#2f3474',
    sand: '#8e9cf0',
    path: '#aab6ff',
    shallow: '#8a9cff',
    deep: '#232c6e',
    plants: ['starPost', 'cloud', 'starPost', 'crystal', 'cloud'],
  },
  /** A snowy mountain. */
  gondola: {
    grass: '#f6faff',
    lip: '#d3e2f4',
    earth: '#8d9bb5',
    sand: '#dcebf7',
    path: '#d3dff0',
    shallow: '#c4f2fa',
    deep: '#4aa5d8',
    plants: ['snowPine', 'snowPine', 'rock', 'snowPine', 'crystal'],
  },
  /** A picnic lawn under apple trees. */
  picnic: {
    grass: '#93d873',
    lip: '#e9f6cf',
    earth: '#a9794d',
    sand: '#f7ecc4',
    path: '#fbeecb',
    shallow: '#b9f0dc',
    deep: '#3cb8c8',
    plants: ['appleTree', 'basket', 'flowers', 'appleTree', 'bush'],
  },
  /** The cook's vegetable garden. */
  scales: {
    grass: '#b98d5b',
    lip: '#7fae4c',
    earth: '#7d5836',
    sand: '#ecd9a4',
    path: '#f0dcae',
    shallow: '#b5eadb',
    deep: '#3aa9bd',
    plants: ['cabbage', 'pumpkin', 'melon', 'basket', 'bush'],
  },
  /** A wood by the river. */
  'beaver-bridge': {
    grass: '#7ab35a',
    lip: '#5a8f40',
    earth: '#80583a',
    sand: '#e6d6a0',
    path: '#ecdcae',
    shallow: '#a5e6ee',
    deep: '#2b94c4',
    plants: ['stump', 'pine', 'logs', 'pine', 'reeds'],
  },
  /** An autumn festival. */
  'pattern-weaver': {
    grass: '#dcb84a',
    lip: '#bb9130',
    earth: '#94623c',
    sand: '#f6e3a8',
    path: '#fff0c2',
    shallow: '#f6dca0',
    deep: '#d08a4c',
    plants: ['autumn', 'tent', 'beads', 'yarn', 'autumn'],
  },
  /** A harbour square. */
  market: {
    grass: '#efd6a4',
    lip: '#d5ad6c',
    earth: '#b8854f',
    sand: '#fae9bd',
    path: '#fff3cf',
    shallow: '#aef2ec',
    deep: '#1fa6d4',
    plants: ['crate', 'palm', 'coins', 'basket', 'palm'],
  },
  /** An old village at dusk. */
  'clock-tower': {
    grass: '#c9a9a0',
    lip: '#a17f80',
    earth: '#7a5f6e',
    sand: '#ead0bd',
    path: '#f2dfd0',
    shallow: '#ffd2b0',
    deep: '#c9788a',
    plants: ['lamp', 'house', 'roundTree', 'lamp', 'bush'],
  },
  /** A duelling ground in the wood. */
  'dragon-duel': {
    grass: '#5f8a4e',
    lip: '#46693a',
    earth: '#6d4a35',
    sand: '#d8c08c',
    path: '#ead6a4',
    shallow: '#9fd9c4',
    deep: '#2f7f8c',
    plants: ['roundTree', 'torch', 'pine', 'caveRock', 'roundTree'],
  },
  /** A grey mountain. */
  'gem-mine': {
    grass: '#a39c8c',
    lip: '#7f786a',
    earth: '#665c55',
    sand: '#cfc6b2',
    path: '#ded5c0',
    shallow: '#a9dfe6',
    deep: '#3d8fb4',
    plants: ['caveRock', 'gems', 'rock', 'gems', 'lamp'],
  },
  /** A moonlit garden. */
  'hundred-garden': {
    grass: '#2f6f74',
    lip: '#23555e',
    earth: '#2f3a5e',
    sand: '#8fb4c4',
    path: '#bcd6e6',
    shallow: '#7fc4e6',
    deep: '#1f3f7c',
    plants: ['lantern', 'blossom', 'lantern', 'glowMushroom', 'bush'],
  },
  /** A floor of coloured light. */
  'glass-workshop': {
    grass: '#e9d5f2',
    lip: '#c7a2dc',
    earth: '#a587b8',
    sand: '#f7ecfb',
    path: '#fff3dc',
    shallow: '#d7f0ff',
    deep: '#8f9ce6',
    plants: ['glassTree', 'glassTree', 'crystal', 'flowers', 'glassTree'],
  },
  /** A holiday beach. */
  'pack-my-suitcase': {
    grass: '#f7e3a6',
    lip: '#e6c67a',
    earth: '#d3a562',
    sand: '#fdf0c6',
    path: '#fff7da',
    shallow: '#b6f7ee',
    deep: '#19b5dc',
    plants: ['parasol', 'palm', 'luggage', 'palm', 'parasol'],
  },
  /** A theatre in the park. */
  'story-theatre': {
    grass: '#86c89a',
    lip: '#c93a55',
    earth: '#8a5a4a',
    sand: '#f7e6cf',
    path: '#f7dcc0',
    shallow: '#ffd9d2',
    deep: '#c4587a',
    plants: ['mask', 'blossom', 'lamp', 'mask', 'tulip'],
  },
  /** A fairground at night, under strings of lamps. */
  'wishing-fair': {
    grass: '#6a4a9e',
    lip: '#f2699f',
    earth: '#41306f',
    sand: '#cdb2f2',
    path: '#f7d592',
    shallow: '#c79bf2',
    deep: '#3f2a7c',
    plants: ['balloons', 'lantern', 'iceCone', 'balloons', 'ticketTent'],
  },
  /** A village high up in the clouds. */
  'dragon-post': {
    grass: '#a5df7c',
    lip: '#f0dca8',
    earth: '#c08a55',
    sand: '#ffffff',
    path: '#f4e2b4',
    shallow: '#eaf7ff',
    deep: '#7cc4ee',
    plants: ['mailbox', 'roundTree', 'envelope', 'cottage', 'flowers'],
  },
  /** Hill country with a railway line: warm meadows on red ballast. */
  'riddle-express': {
    grass: '#b7d468',
    lip: '#d9b98c',
    earth: '#8f5f49',
    sand: '#e9d3a6',
    path: '#cdb08a',
    shallow: '#8fdce0',
    deep: '#2f8fa6',
    plants: ['signal', 'oak', 'waterTower', 'sleepers', 'bush'],
  },
  /** The bank of a lake at nightfall, with lanterns set out along it. */
  'lantern-lake': {
    grass: '#4f8f78',
    lip: '#37705f',
    earth: '#4a4a72',
    sand: '#a9b9c9',
    path: '#d5dcf0',
    shallow: '#86b4ee',
    deep: '#2b4590',
    plants: ['paperLantern', 'reeds', 'lilyPads', 'reeds', 'bush'],
  },
  /** A great floe in the blue sea: snow on top, clear ice below. */
  'penguin-ferry': {
    grass: '#eef8ff',
    lip: '#bfe4f6',
    earth: '#6fb9e0',
    sand: '#dff2fb',
    path: '#cfe3f0',
    shallow: '#a4e2f5',
    deep: '#2a78bd',
    plants: ['igloo', 'snowPine', 'iceBlocks', 'buoy', 'snowPine'],
  },
  /** A cushion of evening clouds, with the sunset under it. */
  'flying-carpets': {
    grass: '#fbe3ea',
    lip: '#ffffff',
    earth: '#c89ad0',
    sand: '#fff3ea',
    path: '#f3c9a8',
    shallow: '#ffd9c4',
    deep: '#8a6fc4',
    plants: ['cloud', 'yarn', 'cloud', 'paperLantern', 'yarn'],
  },
  /** A coral reef that looks out of the water: white sand, sea grass and corals. */
  'deep-dive': {
    grass: '#ffe7b0',
    lip: '#ff9d8a',
    earth: '#e0728c',
    sand: '#fff4d2',
    path: '#f6d79a',
    shallow: '#7fe8e4',
    deep: '#125a94',
    plants: ['coral', 'seaGrass', 'coral', 'seaShell', 'seaGrass'],
  },
  /** A flat atoll in warm shallow water: pale sand, and palms round the lagoon. */
  'turtle-land': {
    grass: '#a8dc6a',
    lip: '#f6dc98',
    earth: '#d99a55',
    sand: '#fdf0c4',
    path: '#f0cf8d',
    shallow: '#8ff0e0',
    deep: '#1f9fbe',
    plants: ['palm', 'seaShell', 'flowers', 'palm', 'bush'],
  },
  /** A corner of the garden in the shade of the hedge: moss, clover and toadstools. */
  'caterpillar-jam': {
    grass: '#5db56a',
    lip: '#2f8450',
    earth: '#6f4a33',
    sand: '#dcecae',
    path: '#cfe3a0',
    shallow: '#a5eccb',
    deep: '#2b9aa6',
    plants: ['flowers', 'mushroom', 'bush', 'flowers', 'oak'],
  },
  /** A cottage garden on a fine day: lush grass, daisies and a stone path. */
  'washing-day': {
    grass: '#93d94e',
    lip: '#56a53a',
    earth: '#9c6b42',
    sand: '#fbeec4',
    path: '#f3e2b8',
    shallow: '#b4f0f7',
    deep: '#3aa4dc',
    plants: ['flowers', 'oak', 'bush', 'flowers', 'oak'],
  },
  /** A garden in the middle of the night: blue grass, and lamps along the path. */
  'who-is-awake': {
    grass: '#5d74c4',
    lip: '#41549c',
    earth: '#40406f',
    sand: '#b3b9ee',
    path: '#d9d4f7',
    shallow: '#9db4f5',
    deep: '#3c4c9e',
    plants: ['lamp', 'bush', 'roundTree', 'lamp', 'mushroom'],
  },
  /** The yard of a workshop: a mossy lawn on orange clay, with a paved way to the door. */
  'sleepy-robots': {
    grass: '#a5d6a0',
    lip: '#5fa88f',
    earth: '#c2703f',
    sand: '#f3dcb4',
    path: '#dfe5ea',
    shallow: '#8fe3da',
    deep: '#2f8f9a',
    plants: ['bush', 'roundTree', 'rock', 'bush', 'lamp'],
  },
  /** A small moon in the middle of the sea: lilac dust, crystals and boulders. */
  'runaway-planets': {
    grass: '#b3a6ee',
    lip: '#8779d1',
    earth: '#5b4f97',
    sand: '#e6dcff',
    path: '#f4ecff',
    shallow: '#b7b0fb',
    deep: '#4a45a8',
    plants: ['crystal', 'rock', 'glowMushroom', 'crystal', 'rock'],
  },
  /** An airfield for balloons: a mown meadow with flowers, and light, warm water. */
  'around-the-world': {
    grass: '#a5dd6e',
    lip: '#6fb84a',
    earth: '#b98654',
    sand: '#fbeab8',
    path: '#fff5d8',
    shallow: '#a8ecf2',
    deep: '#3aa6d6',
    plants: ['signpost', 'roundTree', 'luggage', 'flowers', 'signpost'],
  },
  /** A village after a night of snow: white all over, with cold blue shadows. */
  'snow-dogs': {
    grass: '#f4f9ff',
    lip: '#cfe0f5',
    earth: '#8f8aa8',
    sand: '#e3edf9',
    path: '#c6d9ef',
    shallow: '#bfe4f5',
    deep: '#4f8fcc',
    plants: ['snowPine', 'snowPine', 'lantern', 'snowPine', 'rock'],
  },
  /** A wood in October: moss and fallen leaves, and every tree in red and gold. */
  'nut-machine': {
    grass: '#a7a94a',
    lip: '#7d8f3a',
    earth: '#8a5a36',
    sand: '#ecd29a',
    path: '#e8c988',
    shallow: '#b5e6d2',
    deep: '#3b9aa6',
    plants: ['autumn', 'autumn', 'mushroom', 'autumn', 'stump'],
  },
  /** A garden at night: blue grass, pale moonflowers, and lights in the hedge. */
  'butterfly-ball': {
    grass: '#3f7f86',
    lip: '#2c5f74',
    earth: '#5a4f86',
    sand: '#cfc7ee',
    path: '#b9b0e6',
    shallow: '#a9bdf2',
    deep: '#3f57b0',
    plants: ['bush', 'glowMushroom', 'flowers', 'bush', 'flowers'],
  },
  /** A picnic meadow in mint and peach, like the dining room of the game. */
  'picky-monsters': {
    grass: '#a9dca0',
    lip: '#7fbf86',
    earth: '#d58a63',
    sand: '#ffe9cf',
    path: '#fbd9b4',
    shallow: '#b5efe2',
    deep: '#46b3b8',
    plants: ['mushroom', 'bush', 'flowers', 'mushroom', 'roundTree'],
  },
  /** The land of paper: green card, cream pages for a shore, and a lake of blue ink. */
  'popup-book': {
    grass: '#b8dc8c',
    lip: '#8fbd63',
    earth: '#b5834f',
    sand: '#fff3d6',
    path: '#fff8e7',
    shallow: '#bfe0f5',
    deep: '#4f86c9',
    plants: ['roundTree', 'flowers', 'bush', 'flowers', 'roundTree'],
  },
  /** The clinic garden: mint and white, everything very clean. */
  'xray-clinic': {
    grass: '#a6dcc6',
    lip: '#7dbd92',
    earth: '#8fa6a8',
    sand: '#f3faf7',
    path: '#e3f1ee',
    shallow: '#b9ece8',
    deep: '#3f97a6',
    plants: ['roundTree', 'lamp', 'tulip', 'roundTree', 'tulip'],
  },
  /** A piece of land that nobody has tidied up: tall grass, reeds and old trees. */
  'little-wilderness': {
    grass: '#7dbb4c',
    lip: '#5b9a3c',
    earth: '#9a7048',
    sand: '#efe0b0',
    path: '#d9c78f',
    shallow: '#8fdcd4',
    deep: '#2f86a0',
    plants: ['oak', 'reeds', 'flowers', 'oak', 'bush', 'reeds'],
  },
  /** The garden round the doll's house at dusk: blue grass, lamps and dark water. */
  'dark-dollhouse': {
    grass: '#6f8fc4',
    lip: '#5673ab',
    earth: '#5d5287',
    sand: '#c9c0e6',
    path: '#d8d0f0',
    shallow: '#8a9ee0',
    deep: '#4a5aa8',
    plants: ['lamp', 'pine', 'bush', 'lamp', 'roundTree'],
  },
  /** The park of an old museum: clipped hedges, pale gravel and a pond of teal. */
  'time-museum': {
    grass: '#a7c46a',
    lip: '#86a553',
    earth: '#a67c52',
    sand: '#f3e3b8',
    path: '#fbf0d2',
    shallow: '#8fd6cf',
    deep: '#2f8f94',
    plants: ['bush', 'roundTree', 'lamp', 'bush', 'flowers'],
  },
  /** The lid of a jewel box: plum velvet lawns, gold sand and rose water. */
  'music-box': {
    grass: '#b4588f',
    lip: '#8c3d6e',
    earth: '#8a5a3a',
    sand: '#f3cf7a',
    path: '#ffe3b0',
    shallow: '#f7b8d2',
    deep: '#a8578f',
    plants: ['flowers', 'bush', 'flowers', 'blossom', 'flowers', 'bush'],
  },
  /** A bathroom: a mint bath mat, white foam on the sand and warm bathwater. */
  'bathtub-harbour': {
    grass: '#8fdcc0',
    lip: '#5fbfa2',
    earth: '#e8a3b4',
    sand: '#fff6ec',
    path: '#ffd9a8',
    shallow: '#a9ecff',
    deep: '#3f9fd8',
    plants: ['reeds', 'flowers', 'bush', 'reeds', 'flowers', 'reeds'],
  },
  /** An old reading room: a bottle-green carpet, dark wood, parchment and ink-blue water. */
  'wandering-library': {
    grass: '#4f8f6a',
    lip: '#3a7052',
    earth: '#8a5836',
    sand: '#f4e3bd',
    path: '#d6a24a',
    shallow: '#8fc6e8',
    deep: '#3a5fa8',
    plants: ['lamp', 'bush', 'flowers', 'oak', 'lamp', 'flowers'],
  },
  /** A back yard at dusk: teal grass, plum-coloured earth and brass paths. */
  'agent-chameleon': {
    grass: '#5fb3a1',
    lip: '#438f80',
    earth: '#6a4a7c',
    sand: '#f0dcb8',
    path: '#e8b96a',
    shallow: '#a6b4f2',
    deep: '#4a4fa8',
    plants: ['lamp', 'pine', 'flowers', 'lamp', 'bush', 'pine'],
  },
  /** Fields before the harvest: ripe green and gold, brown earth and a clear pond. */
  'growing-farm': {
    grass: '#b9cf4a',
    lip: '#92ab33',
    earth: '#9a6a42',
    sand: '#f3dfa0',
    path: '#d8bd8c',
    shallow: '#a9e4f0',
    deep: '#3a9fce',
    plants: ['haystack', 'cabbage', 'oak', 'haystack', 'flowers'],
  },
  /** Deep in the jungle, where an old palace stands: dark green, warm earth and jade water. */
  'sunbeam-palace': {
    grass: '#4f9e56',
    lip: '#3a7f45',
    earth: '#8c6a45',
    sand: '#ecd9a0',
    path: '#e3cd9a',
    shallow: '#7fe0c0',
    deep: '#1f8a86',
    plants: ['palm', 'bush', 'crystal', 'palm', 'flowers', 'bush'],
  },
  /** A page of a colouring book: paper meadows, pencil cliffs and water that is painted already. */
  'wet-paint': {
    grass: '#efece0',
    lip: '#d3cfc0',
    earth: '#b9b4a6',
    sand: '#fff8e6',
    path: '#ffffff',
    shallow: '#7fdcd6',
    deep: '#3b9fd6',
    plants: ['crayon', 'flowers', 'bush', 'crayon', 'flowers'],
  },
  /** A garden at night, violet and mossy, with lanterns and a dark lake. */
  'ghost-hotel': {
    grass: '#8f8fc4',
    lip: '#6f6da8',
    earth: '#6b5078',
    sand: '#d9c9e6',
    path: '#efe3f6',
    shallow: '#8a9ae0',
    deep: '#3f3f8f',
    plants: ['lamp', 'pine', 'bush', 'pine', 'lamp'],
  },
  /** The desert: sand up to the water, red rock below it, and cactuses. */
  'meerkat-dig': {
    grass: '#f2cd86',
    lip: '#dca654',
    earth: '#b8663c',
    sand: '#fae6b6',
    path: '#fff0cc',
    shallow: '#9fe8dc',
    deep: '#2f9fb0',
    plants: ['cactus', 'rock', 'cactus', 'palm', 'rock'],
  },
  /** All four seasons at once: a mint meadow, and snow melting over its edge. */
  'calendar-house': {
    grass: '#b7e3c2',
    lip: '#f9fdff',
    earth: '#b0694c',
    sand: '#fdeccb',
    path: '#fbe3c0',
    shallow: '#dff4ff',
    deep: '#5f9fe0',
    plants: ['seasonTree', 'tinyDoor', 'seasonTree', 'leafPage', 'flowers'],
    drip: 0.3,
  },
  /** Hills of late-summer hay, so the green squares of the pastures stand out. */
  'dragon-meadows': {
    grass: '#cfd673',
    lip: '#8fb03f',
    earth: '#8d5b33',
    sand: '#f3e2a4',
    path: '#ecd9a0',
    shallow: '#c2f0d0',
    deep: '#3d9fb0',
    plants: ['sodStack', 'picket', 'oak', 'haystack', 'picket'],
  },
  /** A page from an exercise book. */
  book: {
    grass: '#fbfaf2',
    lip: '#f0483e',
    earth: '#d9d2bd',
    sand: '#e8eefa',
    path: '#ffe9a8',
    shallow: '#d6ecff',
    deep: '#6ea8ea',
    plants: ['crayon', 'blocks', 'crayon', 'apple', 'crayon'],
  },
  /** The dragons' lilac hills. */
  dragons: {
    grass: '#b79be0',
    lip: '#9276c4',
    earth: '#7c5f92',
    sand: '#e4d3f5',
    path: '#f1e4fb',
    shallow: '#ffd0dc',
    deep: '#e07f8c',
    plants: ['lilacRock', 'egg', 'lilacRock', 'crystal', 'egg'],
  },
};

export const climateOf = (id: string): Climate => CLIMATES[id] ?? MEADOW;
