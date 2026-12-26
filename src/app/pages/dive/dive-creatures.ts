/**
 * The animals of the deep: one for each level, by the number in its id. A family says how an
 * animal is built, the colours make it its own; the 3D world and the pictures use the same.
 */
export type Family =
  | 'fish'
  | 'turtle'
  | 'seahorse'
  | 'jelly'
  | 'ray'
  | 'whale'
  | 'squid'
  | 'nautilus'
  | 'crab';
export interface Creature {
  readonly family: Family;
  readonly body: string;
  readonly belly: string;
  readonly fin: string;
  /** Lights, stripes or spots. */
  readonly spot: string;
  /** What only this one of the family has. */
  readonly with?:
    | 'stripes'
    | 'lamp'
    | 'lights'
    | 'teeth'
    | 'horn'
    | 'brow'
    | 'ears'
    | 'moons'
    | 'spikes'
    | 'hammer'
    | 'sword'
    | 'patch';
}

export const CREATURE_IDS = [
  'clownfish',
  'turtle',
  'seahorse',
  'jellyfish',
  'ray',
  'dolphin',
  'squid',
  'lanternfish',
  'nautilus',
  'crab',
  'spermwhale',
  'dumbo',
  'angler',
  'narwhal',
  'dragonfish',
  'moonwhale',
  'pufferfish',
  'orca',
  'hammerhead',
  'swordfish',
] as const;
export type CreatureId = (typeof CREATURE_IDS)[number];

const CREATURES: Readonly<Record<CreatureId, Creature>> = {
  clownfish: {
    family: 'fish',
    body: '#ff8a2e',
    belly: '#ffb066',
    fin: '#f26a1b',
    spot: '#ffffff',
    with: 'stripes',
  },
  turtle: { family: 'turtle', body: '#7cc36a', belly: '#d8b26a', fin: '#5fa552', spot: '#a9743a' },
  seahorse: {
    family: 'seahorse',
    body: '#ffc93c',
    belly: '#ffe69a',
    fin: '#ff9d3c',
    spot: '#f08a24',
  },
  jellyfish: {
    family: 'jelly',
    body: '#ff9fce',
    belly: '#ffd3ea',
    fin: '#e56bb0',
    spot: '#fff0f8',
  },
  ray: { family: 'ray', body: '#5b7fd6', belly: '#dfe8ff', fin: '#4767b8', spot: '#a8c1ff' },
  dolphin: { family: 'whale', body: '#6fa8dc', belly: '#eaf5ff', fin: '#5388bd', spot: '#6fa8dc' },
  squid: { family: 'squid', body: '#f2647a', belly: '#ffb3bd', fin: '#d6455e', spot: '#ffd9dd' },
  lanternfish: {
    family: 'fish',
    body: '#3f7fa8',
    belly: '#8cc6dd',
    fin: '#2e6488',
    spot: '#8ffbe6',
    with: 'lights',
  },
  nautilus: {
    family: 'nautilus',
    body: '#fff1de',
    belly: '#f7b98c',
    fin: '#c9583a',
    spot: '#e07a4e',
  },
  crab: { family: 'crab', body: '#e8573f', belly: '#ff9a7a', fin: '#c23f2c', spot: '#ffc9a8' },
  spermwhale: {
    family: 'whale',
    body: '#6b7594',
    belly: '#a9b2cc',
    fin: '#565f7c',
    spot: '#8f99b8',
    with: 'brow',
  },
  dumbo: {
    family: 'squid',
    body: '#ff9e7d',
    belly: '#ffd0bd',
    fin: '#f47d5b',
    spot: '#ffe4d8',
    with: 'ears',
  },
  angler: {
    family: 'fish',
    body: '#7a4f7e',
    belly: '#a878a8',
    fin: '#5f3a64',
    spot: '#fff27a',
    with: 'lamp',
  },
  narwhal: {
    family: 'whale',
    body: '#93a9c9',
    belly: '#f1f6fd',
    fin: '#7890b3',
    spot: '#ffe9b0',
    with: 'horn',
  },
  dragonfish: {
    family: 'fish',
    body: '#2f3f74',
    belly: '#4f62a6',
    fin: '#e2556f',
    spot: '#7af0ff',
    with: 'teeth',
  },
  moonwhale: {
    family: 'whale',
    body: '#5a4bb0',
    belly: '#cfc4ff',
    fin: '#7a68d6',
    spot: '#ffe98a',
    with: 'moons',
  },
  pufferfish: {
    family: 'fish',
    body: '#ffd94f',
    belly: '#fff6d2',
    fin: '#e8a02a',
    spot: '#d98a1e',
    with: 'spikes',
  },
  orca: {
    family: 'whale',
    body: '#34405e',
    belly: '#ffffff',
    fin: '#283250',
    spot: '#f6fbff',
    with: 'patch',
  },
  hammerhead: {
    family: 'fish',
    body: '#8aa3b8',
    belly: '#eef5fa',
    fin: '#6c879e',
    spot: '#c8d8e4',
    with: 'hammer',
  },
  swordfish: {
    family: 'fish',
    body: '#3fa7c4',
    belly: '#d9f4fa',
    fin: '#1f7f9e',
    spot: '#ffd98a',
    with: 'sword',
  },
};

export const creature = (id: CreatureId): Creature => CREATURES[id];
export const isCreature = (value: unknown): value is CreatureId =>
  CREATURE_IDS.includes(value as CreatureId);
/** The animal of the last dive of this level (`dive-<stage>`), wherever it stands in the list. */
export const creatureOf = (stage: number): CreatureId =>
  CREATURE_IDS[(stage - 1) % CREATURE_IDS.length]!;
/** The dives before the last one meet the animals of other levels. */
export const passerBy = (stage: number, turn: number): CreatureId => {
  const step = (stage + 4 + turn * 7) % CREATURE_IDS.length;
  // Never the one that waits at the end of the round.
  return CREATURE_IDS[step === stage - 1 ? (step + 1) % CREATURE_IDS.length : step]!;
};
