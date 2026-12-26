/**
 * The things in the museum and when they came about. Years after 1400 are given as they are; older
 * things only roughly, as so many years ago. Everything here is in every children's encyclopedia;
 * where people argue about a date ("who built the first …?") the texts say what is certain.
 */
export interface Thing {
  /** When it came about: the year, or a negative number for so many years ago. */
  readonly year: number;
  /** The year is a rough one: "about 1925". */
  readonly about?: true;
}
const ago = (years: number): Thing => ({ year: -years });
const inYear = (year: number): Thing => ({ year });
const around = (year: number): Thing => ({ year, about: true });

export const THINGS = {
  dino: ago(66_000_000),
  flute: ago(40_000),
  cave: ago(20_000),
  spear: ago(20_000),
  knife: ago(20_000),
  cart: ago(5_500),
  clay: ago(5_200),
  pyramid: ago(4_500),
  sphinx: ago(4_500),
  papyrus: ago(4_500),
  mummy: ago(3_300),
  coin: ago(2_500),
  arena: ago(2_000),
  legion: ago(2_000),
  amphora: ago(2_000),
  wax: ago(2_000),
  lamp: ago(2_000),
  codex: ago(1_200),
  viking: ago(1_000),
  castle: ago(800),
  shield: ago(800),
  lance: ago(800),
  visor: ago(650),
  press: around(1450),
  caravel: inYear(1492),
  potato: around(1570),
  telescope: inYear(1609),
  balloon: inYear(1783),
  train: inYear(1825),
  camera: inYear(1839),
  bigwheel: around(1870),
  phone: inYear(1876),
  bulb: inYear(1879),
  car: inYear(1886),
  gramophone: inYear(1887),
  teddy: inYear(1902),
  plane: inYear(1903),
  slate: around(1910),
  radio: around(1925),
  tv: around(1955),
  rocket: inYear(1969),
  cassette: inYear(1979),
  computer: around(1981),
  mobile: inYear(1983),
  handheld: inYear(1989),
  robot: inYear(2002),
  smartphone: inYear(2007),
  scooter: around(2017),
  heli: inYear(2021),
} as const satisfies Record<string, Thing>;
export type ThingId = keyof typeof THINGS;
export const THING_IDS = Object.keys(THINGS) as readonly ThingId[];

/** The year in which the museum counts back. */
export const NOW = 2026;
export const yearOf = (id: ThingId): number => THINGS[id].year;
/** How many years ago something came about. */
export const ageOf = (id: ThingId): number => {
  const year = yearOf(id);
  return year < 0 ? -year : NOW - year;
};
/** Which one was there first. */
export const older = (one: ThingId, other: ThingId): boolean => ageOf(one) > ageOf(other);
/** Two things are so clearly apart in time that nobody has to know a date by heart. */
export const isApart = (one: ThingId, other: ThingId, times: number): boolean => {
  const [a, b] = [ageOf(one), ageOf(other)];
  return Math.max(a, b) >= Math.min(a, b) * times && Math.abs(a - b) >= 10;
};
export const inOrder = (row: readonly ThingId[]): boolean =>
  row.every((id, n) => !n || !older(id, row[n - 1]!));

// ---- The people of the museum --------------------------------------------------------------------------------

/** Who lived when, and what only they had out of all the people here. */
export const PEOPLE = {
  stone: { year: -20_000, has: ['spear', 'knife', 'flute', 'cave'] },
  egypt: { year: -4_500, has: ['pyramid', 'sphinx', 'papyrus', 'mummy'] },
  rome: { year: -2_000, has: ['arena', 'legion', 'amphora', 'wax', 'lamp'] },
  knight: { year: -800, has: ['castle', 'shield', 'visor', 'lance'] },
  granny: { year: 1910, has: ['teddy', 'slate', 'gramophone', 'phone'] },
  today: { year: NOW, has: ['smartphone', 'scooter', 'robot', 'handheld'] },
} as const satisfies Record<string, { year: number; has: readonly ThingId[] }>;
export type PersonId = keyof typeof PEOPLE;
export const PERSON_IDS = Object.keys(PEOPLE) as readonly PersonId[];

/** What was not there yet in somebody's time: easy to see, or something to think about. */
export const NOT_YET: Readonly<Record<Exclude<PersonId, 'today'>, readonly ThingId[]>> = {
  stone: ['cart', 'coin', 'clay', 'castle'],
  egypt: ['coin', 'castle', 'viking', 'legion'],
  rome: ['castle', 'potato', 'press', 'visor'],
  knight: ['potato', 'press', 'telescope', 'caravel'],
  granny: ['radio', 'tv', 'cassette', 'computer'],
};
export const MUCH_LATER: Readonly<Record<Exclude<PersonId, 'today'>, readonly ThingId[]>> = {
  stone: ['phone', 'tv', 'car', 'bulb'],
  egypt: ['train', 'smartphone', 'tv', 'bigwheel'],
  rome: ['camera', 'computer', 'car', 'radio'],
  knight: ['tv', 'plane', 'bulb', 'mobile'],
  granny: ['smartphone', 'handheld', 'scooter', 'robot'],
};

// ---- Then and now ----------------------------------------------------------------------------------------

/** What people have always wanted to do: something newer for it, and what they had before that. */
export const JOBS = {
  write: { now: 'computer', was: ['clay', 'papyrus', 'wax', 'slate'] },
  light: { now: 'bulb', was: ['lamp'] },
  music: { now: 'cassette', was: ['flute', 'gramophone'] },
  road: { now: 'car', was: ['cart', 'bigwheel'] },
  air: { now: 'plane', was: ['balloon'] },
  call: { now: 'mobile', was: ['phone'] },
} as const satisfies Record<string, { now: ThingId; was: readonly ThingId[] }>;
export type JobId = keyof typeof JOBS;
export const JOB_IDS = Object.keys(JOBS) as readonly JobId[];
export const jobOf = (id: ThingId): JobId | undefined =>
  JOB_IDS.find((job) => (JOBS[job].was as readonly ThingId[]).includes(id));

// ---- In the ground -----------------------------------------------------------------------------------------

/** The layers of the dig from the top down, with what may lie in them: things that fit into a hole. */
export const BURIED = {
  today: ['smartphone', 'handheld', 'scooter'],
  granny: ['teddy', 'slate', 'phone', 'gramophone'],
  knight: ['shield', 'visor', 'lance'],
  rome: ['amphora', 'legion', 'wax', 'lamp'],
  stone: ['spear', 'knife', 'flute'],
} as const satisfies Partial<Record<PersonId, readonly ThingId[]>>;
export type LayerId = keyof typeof BURIED;
export const LAYER_IDS = Object.keys(BURIED) as readonly LayerId[];
export const layerOf = (id: ThingId): LayerId | undefined =>
  LAYER_IDS.find((layer) => (BURIED[layer] as readonly ThingId[]).includes(id));

// ---- The time rope ----------------------------------------------------------------------------------------

/** The knots of a rope from the left: years, or negative numbers for so many years ago; 0 is today. */
export type Rope = readonly number[];
/** Between which two knots something hangs: 0 is the first piece of the rope. */
export const pieceOf = (rope: Rope, id: ThingId): number =>
  rope.findIndex((from, n) => n < rope.length - 1 && from <= yearOf(id) && yearOf(id) < rope[n + 1]!); // prettier-ignore

// ---- The children ------------------------------------------------------------------------------------------

/** Children of different years: each of them was ten then. */
export const KID_YEARS = [1900, 1930, 1960, 1990, 2020] as const;
export type KidYear = (typeof KID_YEARS)[number];
/** The first one who could have had this thing. */
export const firstKid = (id: ThingId): KidYear | null =>
  KID_YEARS.find((year) => year >= yearOf(id)) ?? null;
