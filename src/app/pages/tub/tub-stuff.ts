/** What a thing is made of decides whether it floats: not how big it is, how heavy, or its shape. */
export type Made = 'wood' | 'cork' | 'wax' | 'ice' | 'airy' | 'metal' | 'stone' | 'glass' | 'clay' | 'full'; // prettier-ignore
export const FLOATS: Readonly<Record<Made, boolean>> = {
  wood: true,
  cork: true,
  wax: true,
  ice: true,
  /** Fruit with a lot of air inside. */
  airy: true,
  metal: false,
  stone: false,
  glass: false,
  clay: false,
  /** Fruit without. */
  full: false,
};

export interface Stuff {
  readonly made: Made;
  /** Small, middle or big, for boards that play with it. */
  readonly size: 1 | 2 | 3;
  /** How high its top is over the water when it floats, or over the floor when it lies there. */
  readonly top: number;
  /** How far it is under water while it floats. */
  readonly draft: number;
}
const stuff = (made: Made, size: 1 | 2 | 3, top: number, draft = 0): Stuff => ({ made, size, top, draft }); // prettier-ignore

/** Everything that may lie on the shelf. */
export const STUFF = {
  cork: stuff('cork', 1, 0.42, 0.18),
  woodspoon: stuff('wood', 2, 0.2, 0.14),
  woodball: stuff('wood', 2, 0.4, 0.5),
  plank: stuff('wood', 2, 0.16, 0.18),
  log: stuff('wood', 3, 0.42, 0.55),
  candle: stuff('wax', 2, 0.12, 0.38),
  iceblock: stuff('ice', 3, 0.16, 0.95),
  apple: stuff('airy', 1, 0.34, 0.62),
  pumpkin: stuff('airy', 3, 0.66, 0.5),
  metalspoon: stuff('metal', 2, 0.34),
  ironball: stuff('metal', 2, 0.9),
  sieve: stuff('metal', 2, 0.5),
  nail: stuff('metal', 1, 0.2),
  coin: stuff('metal', 1, 0.16),
  key: stuff('metal', 1, 0.3),
  pebble: stuff('stone', 1, 0.4),
  rock: stuff('stone', 3, 1.1),
  marble: stuff('glass', 1, 0.5),
  brick: stuff('clay', 3, 0.7),
  potato: stuff('full', 2, 0.6),
  grape: stuff('full', 1, 0.42),
} as const satisfies Readonly<Record<string, Stuff>>;
export type StuffId = keyof typeof STUFF;
export const STUFF_IDS = Object.keys(STUFF) as readonly StuffId[];
export const floats = (id: StuffId): boolean => FLOATS[STUFF[id].made];

/** The same thing twice, made of something that floats and of something that does not. */
export const TWINS: readonly (readonly [floats: StuffId, sinks: StuffId])[] = [
  ['woodspoon', 'metalspoon'],
  ['woodball', 'ironball'],
  ['plank', 'sieve'],
  ['iceblock', 'brick'],
  ['apple', 'potato'],
];

/** What a cube with edges of ten centimetres weighs, in whole kilos. */
export const CUBE_KILOS = { stone: 3, iron: 8, gold: 19 } as const;
export type CubeMade = keyof typeof CUBE_KILOS;

/** Who goes on the raft, and how heavy they are. */
export const CREW = ['mouse', 'hedgehog', 'cat', 'pig'] as const;
export type CrewId = (typeof CREW)[number];
export const weightOf = (who: CrewId): number => CREW.indexOf(who) + 1;
