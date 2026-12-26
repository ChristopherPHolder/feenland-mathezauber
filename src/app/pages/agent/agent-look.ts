import type { ToyId } from '../../shared/toys/toy-list';

/** What the flat scene and the 3D world paint with. */
export const LOOK = {
  wall: '#3b3a6b',
  wall2: '#343360',
  beam: '#6b4a34',
  beam2: '#543824',
  table: '#a86f42',
  table2: '#8c5833',
  front: '#7a4b2c',
  body: '#2f8f8a',
  body2: '#23706d',
  brass: '#e8b04a',
  brass2: '#bd8427',
  plate: '#1d2446',
  bulb: '#50566f',
  lit: '#ffe27a',
  night: '#16204d',
  moon: '#fff1bd',
  paper: '#fff8e4',
  ink: '#2a2140',
} as const;
/** The chameleon's own colour, before it has caught anything. */
export const GREEN = '#6cc04a';

const RED = '#e5463f';
const ORANGE = '#ff9331';
const YELLOW = '#ffcf33';
const LEAF = '#58b947';
const BLUE = '#4a90e2';
const SKY = '#7fcdf5';
const VIOLET = '#9b6bdc';
const PINK = '#ff8fb8';
const BROWN = '#b07a4a';
const WHITE = '#eef4fa';
const GREY = '#97a3b8';
/** The colour the chameleon takes on when it has caught this thing. */
export const COLOURS: Readonly<Record<ToyId, string>> = {
  firetruck: RED,
  bus: YELLOW,
  tractor: LEAF,
  bike: BLUE,
  scooter: PINK,
  train: VIOLET,
  ladybird: RED,
  canary: YELLOW,
  butterfly: BLUE,
  parrot: LEAF,
  plane: WHITE,
  helicopter: ORANGE,
  kite: VIOLET,
  balloon: VIOLET,
  strawberry: RED,
  cherries: RED,
  tomato: RED,
  apple: RED,
  lemon: YELLOW,
  banana: YELLOW,
  cheese: YELLOW,
  pear: LEAF,
  cucumber: LEAF,
  blueberries: BLUE,
  orange: ORANGE,
  icecream: PINK,
  sun: YELLOW,
  frog: LEAF,
  crocodile: LEAF,
  whale: BLUE,
  octopus: VIOLET,
  goldfish: ORANGE,
  jellyfish: PINK,
  seahorse: YELLOW,
  dog: BROWN,
  elephant: GREY,
  cow: WHITE,
  table: ORANGE,
  chair: BROWN,
  candle: VIOLET,
  lamp: YELLOW,
  torch: ORANGE,
  lighthouse: SKY,
  drum: RED,
  guitar: ORANGE,
  trumpet: YELLOW,
  piano: BROWN,
  xylophone: PINK,
  football: WHITE,
  globe: BLUE,
  beachball: PINK,
  wool: VIOLET,
  snowman: WHITE,
  icecube: SKY,
  igloo: WHITE,
  snowflake: SKY,
  jeans: BLUE,
  scarf: RED,
  shirt: LEAF,
  boots: YELLOW,
  hat: VIOLET,
  socks: BLUE,
  leaf: LEAF,
};
