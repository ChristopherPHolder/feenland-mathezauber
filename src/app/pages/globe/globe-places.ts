import {
  around,
  type Continent,
  type Country,
  type Ocean,
  type Place,
  type Spot,
  spotAt,
  wrap,
} from './globe-geo';

/** Who an order can ask for. */
export type Animal =
  | 'lion'
  | 'giraffe'
  | 'zebra'
  | 'gorilla'
  | 'lemur'
  | 'panda'
  | 'tiger'
  | 'orangutan'
  | 'ibex'
  | 'bison'
  | 'prairiedog'
  | 'llama'
  | 'capybara'
  | 'kangaroo'
  | 'koala'
  | 'penguin'
  | 'polarbear'
  | 'walrus'
  | 'whale';
export type Landmark =
  | 'eiffel'
  | 'bigben'
  | 'colosseum'
  | 'gate'
  | 'pyramids'
  | 'kili'
  | 'taj'
  | 'wall'
  | 'liberty'
  | 'machu';
/** What a photo can show, and what travels along. Nobody asks for the last ones by name. */
export type Subject = Animal | Landmark | 'boat' | 'fox' | 'camel' | 'case' | 'parcel';

/** Where an animal lives, and where it stands on the globe of the first level. */
export const ANIMAL_HOME: Readonly<
  Record<Animal, { readonly home: Continent | 'arctic' | 'water'; readonly at: Place }>
> = {
  lion: { home: 'af', at: { lat: -4, lon: 32 } },
  giraffe: { home: 'af', at: { lat: -22, lon: 20 } },
  zebra: { home: 'af', at: { lat: -8, lon: 35 } },
  gorilla: { home: 'af', at: { lat: -1, lon: 16 } },
  lemur: { home: 'af', at: { lat: -20, lon: 46.5 } },
  panda: { home: 'as', at: { lat: 33, lon: 103 } },
  tiger: { home: 'as', at: { lat: 23, lon: 80 } },
  orangutan: { home: 'as', at: { lat: 1, lon: 114 } },
  ibex: { home: 'eu', at: { lat: 47, lon: 9.5 } },
  bison: { home: 'na', at: { lat: 45, lon: -104 } },
  prairiedog: { home: 'na', at: { lat: 38, lon: -101 } },
  llama: { home: 'sa', at: { lat: -15, lon: -70 } },
  capybara: { home: 'sa', at: { lat: -12, lon: -56 } },
  kangaroo: { home: 'oc', at: { lat: -25, lon: 133 } },
  koala: { home: 'oc', at: { lat: -31, lon: 149 } },
  penguin: { home: 'an', at: { lat: -76, lon: 10 } },
  polarbear: { home: 'arctic', at: { lat: 78, lon: -30 } },
  walrus: { home: 'arctic', at: { lat: 77, lon: 20 } },
  whale: { home: 'water', at: { lat: 8, lon: -150 } },
};
export const ANIMALS = Object.keys(ANIMAL_HOME) as readonly Animal[];

export const LANDMARK_AT: Readonly<Record<Landmark, Place>> = {
  eiffel: { lat: 48.86, lon: 2.29 },
  bigben: { lat: 51.5, lon: -0.12 },
  colosseum: { lat: 41.89, lon: 12.49 },
  gate: { lat: 52.52, lon: 13.38 },
  pyramids: { lat: 29.98, lon: 31.13 },
  kili: { lat: -3.07, lon: 37.35 },
  taj: { lat: 27.17, lon: 78.04 },
  wall: { lat: 40.43, lon: 116.57 },
  liberty: { lat: 40.69, lon: -74.04 },
  machu: { lat: -13.16, lon: -72.54 },
};
export const LANDMARKS = Object.keys(LANDMARK_AT) as readonly Landmark[];

/** Where the name of a continent or an ocean is written. */
export const CONTINENT_AT: Readonly<Record<Continent, Place>> = {
  af: { lat: 6, lon: 20 },
  as: { lat: 45, lon: 92 },
  eu: { lat: 51, lon: 17 },
  na: { lat: 46, lon: -101 },
  sa: { lat: -12, lon: -58 },
  oc: { lat: -24, lon: 134 },
  an: { lat: -82, lon: 40 },
};
export const OCEAN_AT: Readonly<Record<Ocean, Place>> = {
  pacific: { lat: 2, lon: -155 },
  atlantic: { lat: 22, lon: -42 },
  indian: { lat: -22, lon: 78 },
  southern: { lat: -63, lon: -20 },
  arctic: { lat: 84, lon: -170 },
};

/** The middle of a country, for the names, the hints and the way there. */
export const COUNTRY_AT: Readonly<Record<Country, Place>> = {
  de: { lat: 51, lon: 10.2 },
  fr: { lat: 46.7, lon: 2.4 },
  es: { lat: 40, lon: -3.6 },
  it: { lat: 43, lon: 12.3 },
  gb: { lat: 53.5, lon: -1.8 },
  pl: { lat: 52, lon: 19.3 },
  no: { lat: 61.5, lon: 8.8 },
  se: { lat: 62.5, lon: 15.5 },
  fi: { lat: 63.5, lon: 26.5 },
  gr: { lat: 39.3, lon: 22.2 },
  pt: { lat: 39.6, lon: -8.1 },
  ie: { lat: 53.2, lon: -7.9 },
  at: { lat: 47.5, lon: 14.4 },
  ch: { lat: 46.8, lon: 8.2 },
  is: { lat: 64.9, lon: -18.6 },
  nl: { lat: 52.3, lon: 5.6 },
  dk: { lat: 56, lon: 9.4 },
  be: { lat: 50.6, lon: 4.6 },
  cz: { lat: 49.8, lon: 15.3 },
  hu: { lat: 47.2, lon: 19.4 },
  ro: { lat: 45.9, lon: 25 },
  bg: { lat: 42.7, lon: 25.3 },
  hr: { lat: 45.2, lon: 16 },
  ca: { lat: 58, lon: -106 },
  us: { lat: 39.5, lon: -99 },
  mx: { lat: 24, lon: -102.5 },
  br: { lat: -10, lon: -53 },
  ar: { lat: -35, lon: -65.5 },
  au: { lat: -25, lon: 134 },
  jp: { lat: 36.5, lon: 138.3 },
  mg: { lat: -19.5, lon: 46.6 },
  eg: { lat: 26.5, lon: 29.8 },
  za: { lat: -30.5, lon: 23.5 },
  in: { lat: 22.5, lon: 79 },
  cn: { lat: 34, lon: 104 },
};
/** Asked for on the whole globe. */
export const BIG_COUNTRIES = [
  'ca',
  'us',
  'mx',
  'br',
  'ar',
  'au',
  'jp',
  'mg',
  'eg',
  'za',
  'in',
  'cn',
] as const satisfies readonly Country[];
/** Asked for close up. */
export const EUROPEANS = [
  'de',
  'fr',
  'es',
  'it',
  'gb',
  'pl',
  'no',
  'se',
  'fi',
  'gr',
  'pt',
  'ie',
  'at',
  'ch',
  'is',
  'nl',
  'dk',
] as const satisfies readonly Country[];
/** Everybody whose capital is one city that every atlas marks. */
export const CAPITAL_AT = {
  de: { lat: 52.52, lon: 13.4 },
  fr: { lat: 48.86, lon: 2.35 },
  es: { lat: 40.42, lon: -3.7 },
  it: { lat: 41.9, lon: 12.5 },
  gb: { lat: 51.5, lon: -0.12 },
  pl: { lat: 52.23, lon: 21.01 },
  no: { lat: 59.91, lon: 10.75 },
  se: { lat: 59.33, lon: 18.07 },
  fi: { lat: 60.17, lon: 24.94 },
  gr: { lat: 37.98, lon: 23.73 },
  pt: { lat: 38.72, lon: -9.14 },
  ie: { lat: 53.35, lon: -6.26 },
  at: { lat: 48.21, lon: 16.37 },
  is: { lat: 64.15, lon: -21.94 },
  nl: { lat: 52.37, lon: 4.9 },
  dk: { lat: 55.68, lon: 12.57 },
} as const satisfies Partial<Record<Country, Place>>;
export type WithCapital = keyof typeof CAPITAL_AT;
/** Flags that are nothing but stripes, crosses and simple shapes. */
export const FLAGS = [
  'de',
  'fr',
  'it',
  'at',
  'ch',
  'pl',
  'no',
  'se',
  'fi',
  'gr',
  'ie',
  'gb',
  'dk',
  'nl',
  'be',
  'es',
  'is',
] as const satisfies readonly Country[];
export type WithFlag = (typeof FLAGS)[number];
export const hasFlag = (country: Country | null): country is WithFlag =>
  (FLAGS as readonly (Country | null)[]).includes(country);

/** Level 2: the ends of the Earth, and the line round its middle. */
export type Zone = 'northPole' | 'southPole' | 'equator' | 'northHalf' | 'southHalf';

/** Lands whose shape one knows again: the sea is nearly all round them. */
export const OUTLINES = [
  'af',
  'sa',
  'na',
  'au',
  'it',
  'mg',
  'gb',
  'jp',
  'is',
] as const satisfies readonly (Continent | Country)[];
export type Outline = (typeof OUTLINES)[number];
type OutlineLand = Extract<Outline, Country>;
export const isOutlineLand = (one: Outline): one is OutlineLand => one in COUNTRY_AT;

/**
 * The lines of an atlas: every 30 degrees from west to east there is a letter, and from north to
 * south a number.
 */
export interface Field {
  readonly column: number;
  readonly row: number;
}
export const FIELD = 30;
export const fieldOf = ({ lat, lon }: Place): Field => ({
  column: Math.floor((wrap(lon) + 180) / FIELD),
  row: Math.min(5, Math.floor((90 - lat) / FIELD)),
});
export const fieldName = ({ column, row }: Field): string =>
  `${String.fromCharCode(65 + column)} ${row + 1}`;
const sameField = (a: Place, b: Place) => fieldName(fieldOf(a)) === fieldName(fieldOf(b));
/** Who or what is well inside a field, not on one of the lines. */
export const FIELD_SUBJECTS = [
  'colosseum',
  'gate',
  'kili',
  'taj',
  'wall',
  'liberty',
  'machu',
  'kangaroo',
  'bison',
  'capybara',
  'giraffe',
  'panda',
] as const satisfies readonly (Animal | Landmark)[];
export type FieldSubject = (typeof FIELD_SUBJECTS)[number];
export const homeOfSubject = (subject: Animal | Landmark): Place =>
  subject in LANDMARK_AT ? LANDMARK_AT[subject as Landmark] : ANIMAL_HOME[subject as Animal].at;

/** Animals that have got lost: where they stand instead of at home. The first ones are plain to see. */
export const STRAYS = [
  { animal: 'penguin', at: { lat: 22, lon: 6 } },
  { animal: 'polarbear', at: { lat: -9, lon: -57 } },
  { animal: 'lion', at: { lat: -77, lon: 12 } },
  { animal: 'kangaroo', at: { lat: 74, lon: -40 } },
  { animal: 'walrus', at: { lat: 24, lon: 46 } },
  { animal: 'panda', at: { lat: -8, lon: 25 } },
  { animal: 'giraffe', at: { lat: 60, lon: -108 } },
  { animal: 'gorilla', at: { lat: -24, lon: 131 } },
  { animal: 'llama', at: { lat: 58, lon: 92 } },
  { animal: 'zebra', at: { lat: -37, lon: -66 } },
  { animal: 'tiger', at: { lat: 9, lon: 18 } },
  { animal: 'koala', at: { lat: 62, lon: 26 } },
] as const satisfies readonly { animal: Animal; at: Place }[];
/** So many of them stand where it is much too hot or much too cold for them. */
export const PLAIN_STRAYS = 5;

/** Where a suitcase can be lost: all over the world, always on land. */
export const HIDEOUTS: readonly Place[] = [
  { lat: -10, lon: -53 },
  { lat: -36, lon: -66 },
  { lat: 26, lon: 29 },
  { lat: 26, lon: 4 },
  { lat: -2, lon: 22 },
  { lat: -30, lon: 23 },
  { lat: -20, lon: 46.5 },
  { lat: 22, lon: 79 },
  { lat: 34, lon: 104 },
  { lat: 48, lon: 68 },
  { lat: 63, lon: 105 },
  { lat: -25, lon: 134 },
  { lat: -44, lon: 170.5 },
  { lat: 39, lon: -99 },
  { lat: 58, lon: -106 },
  { lat: 64, lon: -152 },
  { lat: 72, lon: -40 },
  { lat: 65, lon: -18.5 },
];

/** What an order asks for. */
export type Goal =
  | { readonly kind: 'animal'; readonly animal: Animal }
  | { readonly kind: 'zone'; readonly zone: Zone }
  | { readonly kind: 'continent'; readonly continent: Continent }
  | { readonly kind: 'ocean'; readonly ocean: Ocean }
  /** "The continent south of Europe": a riddle whose answer is a continent or an ocean. */
  | { readonly kind: 'riddle'; readonly riddle: Riddle }
  | { readonly kind: 'landmark'; readonly landmark: Landmark }
  | { readonly kind: 'country'; readonly country: Country }
  | { readonly kind: 'capital'; readonly country: WithCapital }
  | { readonly kind: 'flag'; readonly country: WithFlag }
  /** Only its shape is on the card. */
  | { readonly kind: 'shape'; readonly land: Outline }
  /** "Field G 2": somebody or something is to be found there. */
  | { readonly kind: 'field'; readonly subject: FieldSubject }
  /** A lost suitcase that beeps. How far off it is can be heard in `from` and at every stop. */
  | { readonly kind: 'case'; readonly at: Place; readonly from: Place };

/** Every riddle has one answer, whichever globe one looks at. */
export const RIDDLES = {
  southOfEurope: 'af',
  eastOfEurope: 'as',
  southOfNorthAmerica: 'sa',
  northOfSouthAmerica: 'na',
  southEastOfAsia: 'oc',
  farthestSouth: 'an',
  westOfAsia: 'eu',
  westOfAfrica: 'atlantic',
  eastOfAfrica: 'indian',
  westOfAmerica: 'pacific',
  eastOfAmerica: 'atlantic',
  northOfEurope: 'arctic',
  betweenAfricaAustralia: 'indian',
  betweenAsiaAmerica: 'pacific',
} as const satisfies Record<string, Continent | Ocean>;
export type Riddle = keyof typeof RIDDLES;

const isContinent = (one: Continent | Ocean): one is Continent => one.length === 2;
/** The continent or the ocean an order means, where it means one. */
export function areaOf(goal: Goal): Continent | Ocean | null {
  if (goal.kind === 'continent') return goal.continent;
  if (goal.kind === 'ocean') return goal.ocean;
  return goal.kind === 'riddle' ? RIDDLES[goal.riddle] : null;
}

/** Right in the middle of what is asked for. */
export function aimOf(goal: Goal): Place {
  switch (goal.kind) {
    case 'animal':
      return ANIMAL_HOME[goal.animal].at;
    case 'landmark':
      return LANDMARK_AT[goal.landmark];
    case 'country':
    case 'flag':
      return COUNTRY_AT[goal.country];
    case 'capital':
      return CAPITAL_AT[goal.country];
    case 'shape':
      return isOutlineLand(goal.land) ? COUNTRY_AT[goal.land] : CONTINENT_AT[goal.land];
    case 'field':
      return homeOfSubject(goal.subject);
    case 'case':
      return goal.at;
    case 'zone':
      return {
        northPole: { lat: 90, lon: 0 },
        southPole: { lat: -90, lon: 0 },
        equator: { lat: 0, lon: 20 },
        northHalf: { lat: 40, lon: 20 },
        southHalf: { lat: -25, lon: 25 },
      }[goal.zone];
    default: {
      const area = areaOf(goal)!;
      return isContinent(area) ? CONTINENT_AT[area] : OCEAN_AT[area];
    }
  }
}

/** Is what the order asks for to be seen exactly here? */
function shows(goal: Goal, place: Place, spot: Spot): boolean {
  const { continents, country, water } = spot;
  const { lat } = place;
  switch (goal.kind) {
    case 'animal': {
      const { home } = ANIMAL_HOME[goal.animal];
      if (home === 'arctic') return lat > 66;
      if (home === 'water') return water !== null && water !== 'sea';
      // A few lions live in India, and emperor penguins go fishing.
      if (goal.animal === 'lion' && country === 'in') return true;
      if (home === 'an') return lat < -60;
      return continents.includes(home) && lat < 72;
    }
    case 'zone':
      return {
        northPole: lat > 75,
        southPole: lat < -72,
        equator: Math.abs(lat) < 6,
        northHalf: lat > 0,
        southHalf: lat < 0,
      }[goal.zone];
    case 'country':
    case 'capital':
    case 'flag':
      return country === goal.country;
    case 'shape':
      return isOutlineLand(goal.land) ? country === goal.land : continents.includes(goal.land);
    case 'field':
      return sameField(place, aimOf(goal));
    case 'landmark':
    case 'case':
      return false;
    default: {
      const area = areaOf(goal)!;
      return isContinent(area) ? continents.includes(area) : water === area;
    }
  }
}

/** How far off the globe forgives a finger, in kilometres: on the whole globe, and close up. */
export const LANDMARK_KM = 900;
const KM = {
  world: { water: 320, land: 130 },
  europe: { water: 110, land: 45 },
  /** One country on the whole globe is not much bigger than a finger. */
  shape: { water: 480, land: 300 },
} as const;

/**
 * Where the balloon comes down for a tap: right there, or on what was asked for if that is only a
 * finger's width away. `hit` says whether the photo shows what the order wants.
 */
export function landingFor(
  goal: Goal,
  tap: Place,
  close: boolean,
  km: (a: Place, b: Place) => number,
): { readonly place: Place; readonly hit: boolean } {
  if (goal.kind === 'landmark' || goal.kind === 'case') {
    const at = aimOf(goal);
    return km(at, tap) < LANDMARK_KM ? { place: at, hit: true } : { place: tap, hit: false };
  }
  const first = spotAt(tap);
  if (goal.kind === 'field') {
    // A finger on the line means both sides. Ria comes down right beside whoever is in the field.
    const hit = [...around(tap, 160)].some((place) => shows(goal, place, first));
    return { place: hit ? aimOf(goal) : tap, hit };
  }
  if (shows(goal, tap, first)) return { place: tap, hit: true };
  // Half of the Earth is hard to miss.
  if (goal.kind === 'zone') return { place: tap, hit: false };
  const area = areaOf(goal);
  // An ocean begins where the land ends.
  if (area && !isContinent(area) && !first.water) return { place: tap, hit: false };
  const small = goal.kind === 'shape' && isOutlineLand(goal.land);
  const reach = KM[small ? 'shape' : close ? 'europe' : 'world'][first.water ? 'water' : 'land'];
  for (const place of around(tap, area && !isContinent(area) ? 500 : reach))
    if (shows(goal, place, spotAt(place))) return { place, hit: true };
  return { place: tap, hit: false };
}

/** Somebody who may well be in the picture here. `n` turns through them. */
export function residentAt(place: Place, { water, continents, country }: Spot, n = 0): Subject {
  const { lat, lon } = place;
  const some = (...list: readonly Subject[]) => list[n % list.length]!;
  if (lat > 66) return some('polarbear', 'walrus');
  if (lat < -60) return 'penguin';
  if (water) return water === 'med' || water === 'sea' ? 'boat' : 'whale';
  switch (continents[0]!) {
    case 'af':
      if (country === 'mg') return 'lemur';
      if (lat > 17) return 'camel';
      if (Math.abs(lat) < 5 && lon > 9 && lon < 29) return 'gorilla';
      return some('giraffe', 'lion', 'zebra');
    case 'as':
      if (country === 'cn') return 'panda';
      if (country === 'jp') return 'fox';
      if (lat < 8 && lon > 95) return 'orangutan';
      if (country === 'in' || (lon > 92 && lat < 25) || (lon > 128 && lat < 52)) return 'tiger';
      return lat < 46 ? 'camel' : 'fox';
    case 'eu':
      return lat > 43 && lat < 48 && lon > 5 && lon < 16 ? 'ibex' : 'fox';
    case 'na':
      if (lat < 24) return lon > -87 ? 'boat' : 'fox';
      return lat > 57 ? 'fox' : some('bison', 'prairiedog');
    case 'sa':
      return lon < -65 ? 'llama' : 'capybara';
    case 'oc':
      if (country !== 'au') return 'boat';
      return lon > 142 ? some('koala', 'kangaroo') : 'kangaroo';
    case 'an':
      return 'penguin';
  }
}
