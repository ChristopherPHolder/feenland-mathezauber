/** What a thing is made of decides whether it floats: not how big it is, how heavy, or its shape. */
export type Made = 'wood' | 'cork' | 'wax' | 'ice' | 'airy' | 'hollow' | 'metal' | 'stone' | 'glass' | 'clay' | 'full' | 'egg'; // prettier-ignore
export const FLOATS: Readonly<Record<Made, boolean>> = {
  wood: true,
  cork: true,
  wax: true,
  ice: true,
  /** Fruit with a lot of air inside. */
  airy: true,
  /** Metal, clay or glass, but with a lot of air inside and nowhere for the water to come in. */
  hollow: true,
  metal: false,
  stone: false,
  glass: false,
  clay: false,
  /** Fruit without. */
  full: false,
  egg: false,
};
/** Only a little heavier than plain water: very salty water carries these. */
const SALTED: readonly Made[] = ['full', 'egg'];

export interface Stuff {
  readonly made: Made;
  /** Small, middle or big, for boards that play with it. */
  readonly size: 1 | 2 | 3;
  /** How high its top is over the water when it floats, or over the floor when it lies there. */
  readonly top: number;
  /** How far it is under water while it floats. */
  readonly draft: number;
  /** The same two for whatever floats only in salty water. */
  readonly salty?: Swims;
}
export type Swims = Pick<Stuff, 'top' | 'draft'>;
const stuff = (made: Made, size: 1 | 2 | 3, top: number, draft = 0, salty?: Swims): Stuff => ({ made, size, top, draft, ...(salty ? { salty } : {}) }); // prettier-ignore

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
  potato: stuff('full', 2, 0.6, 0, { top: 0.12, draft: 0.5 }),
  grape: stuff('full', 1, 0.42, 0, { top: 0.09, draft: 0.36 }),
  egg: stuff('egg', 1, 0.6, 0, { top: 0.14, draft: 0.46 }),
  pot: stuff('hollow', 3, 0.44, 0.5),
  bowl: stuff('hollow', 2, 0.2, 0.3),
  bottle: stuff('hollow', 2, 0.24, 0.24),
  tinboat: stuff('hollow', 2, 0.24, 0.2),
} as const satisfies Readonly<Record<string, Stuff>>;
export type StuffId = keyof typeof STUFF;
export const STUFF_IDS = Object.keys(STUFF) as readonly StuffId[];
const lookUp = (id: StuffId): Stuff => STUFF[id];
export const floats = (id: StuffId, salt = false): boolean =>
  FLOATS[STUFF[id].made] || (salt && SALTED.includes(STUFF[id].made));
/** What sinks in the tap water of the other baths, and floats in the salty one. */
export const saltedOnly = (id: StuffId): boolean => floats(id, true) && !floats(id);
/** How it lies in the water while it floats. */
export const swims = (id: StuffId): Swims => lookUp(id).salty ?? lookUp(id);

/** The same thing twice, made of something that floats and of something that does not. */
export const TWINS: readonly (readonly [floats: StuffId, sinks: StuffId])[] = [
  ['woodspoon', 'metalspoon'],
  ['woodball', 'ironball'],
  ['plank', 'sieve'],
  ['iceblock', 'brick'],
  ['apple', 'potato'],
];
/** The same stuff twice: once with air inside, once full. */
export const HOLLOWS: readonly (readonly [floats: StuffId, sinks: StuffId])[] = [
  ['pot', 'ironball'],
  ['bottle', 'marble'],
  ['bowl', 'brick'],
  ['tinboat', 'metalspoon'],
];

/** What a cube with edges of ten centimetres weighs, in kilos. */
export const CUBE_KILOS = { stone: 3, iron: 8, gold: 19, wood: 0.5 } as const;
export type CubeMade = keyof typeof CUBE_KILOS;

/** Who goes on the raft, and how heavy they are. */
export const CREW = ['mouse', 'hedgehog', 'cat', 'pig'] as const;
export type CrewId = (typeof CREW)[number];
export const weightOf = (who: CrewId): number => CREW.indexOf(who) + 1;
