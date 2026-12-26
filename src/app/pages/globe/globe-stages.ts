import { stagesFrom } from '../../core/level-cards';
import type { MessageKey } from '../../core/messages';
import { pick, type Random, shuffle } from '../../core/random';
import { openTrips, type Trip } from './globe-borders';
import { CONTINENTS, kmBetween, OCEANS, type Place } from './globe-geo';
import {
  type Animal,
  aimOf,
  ANIMAL_HOME,
  BIG_COUNTRIES,
  CAPITAL_AT,
  EUROPEANS,
  FIELD_SUBJECTS,
  fieldName,
  fieldOf,
  FLAGS,
  type Goal,
  HIDEOUTS,
  type Landmark,
  LANDMARK_AT,
  LANDMARKS,
  OUTLINES,
  PLAIN_STRAYS,
  type Riddle,
  RIDDLES,
  STRAYS,
  type WithCapital,
} from './globe-places';
import { globeLevels } from './globe-levels';
import type { Zoom } from './globe-view';

/** The films that show how to play. */
export type GlobeFilm =
  | 'pins'
  | 'land'
  | 'look'
  | 'tour'
  | 'lost'
  | 'shape'
  | 'field'
  | 'beep'
  | 'trip'
  | 'parcel';

export interface GlobeStage {
  /** The number in the level's id. */
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
  readonly film: GlobeFilm;
  readonly zoom: Zoom;
  /** So many photos in a round; for a tour, so many tours. */
  readonly photos: number;
  /** Everything it may ask for. Those in front come first. */
  readonly pool: readonly Goal[];
  readonly first?: readonly Goal[];
  /** Everybody stands on the globe, to be found and tapped. */
  readonly pins?: readonly Animal[];
  /** The names of the continents are written on the globe. */
  readonly names?: boolean;
  /** The equator is drawn, or the lines of an atlas with their letters and numbers. */
  readonly grid?: 'equator' | 'fields';
  /** Several places at once, and gas for a clever order only: so many stops in every tour. */
  readonly tours?: readonly number[];
  /** One of the stops has a parcel for another one. */
  readonly parcel?: boolean;
  /** Somebody stands where they do not belong. */
  readonly strays?: boolean;
  /** Lost suitcases that beep. */
  readonly cases?: boolean;
  /** From country to country: every trip goes over so many borders. */
  readonly borders?: readonly number[];
}

const animals = (...list: Animal[]): readonly Goal[] =>
  list.map((animal) => ({ kind: 'animal', animal }));
const CONTINENT_GOALS: readonly Goal[] = CONTINENTS.map((continent) => ({
  kind: 'continent',
  continent,
}));
/** Standing on the globe in the first level: one on every continent, and two at sea and on the ice. */
export const STANDING: readonly Animal[] = [
  'lion',
  'panda',
  'kangaroo',
  'bison',
  'llama',
  'penguin',
  'polarbear',
  'whale',
  'ibex',
];

const RULES = (
  [
    // Turning the globe.
    {
      stage: 1,
      film: 'pins',
      photos: 5,
      pins: STANDING,
      first: animals('lion', 'ibex'),
      pool: animals(...STANDING),
    },
    {
      stage: 2,
      grid: 'equator',
      film: 'land',
      photos: 5,
      first: [{ kind: 'zone', zone: 'northPole' }],
      pool: (['northPole', 'southPole', 'equator', 'northHalf', 'southHalf'] as const).map(
        (zone) => ({ kind: 'zone', zone }),
      ),
    },
    // Land and sea.
    { stage: 3, film: 'land', photos: 5, names: true, pool: CONTINENT_GOALS },
    { stage: 4, film: 'land', photos: 6, pool: CONTINENT_GOALS },
    { stage: 5, film: 'land', photos: 5, pool: OCEANS.map((ocean) => ({ kind: 'ocean', ocean })) },
    // Who lives where.
    {
      stage: 6,
      film: 'look',
      photos: 5,
      pool: animals(
        'lion',
        'giraffe',
        'kangaroo',
        'koala',
        'panda',
        'tiger',
        'penguin',
        'polarbear',
        'whale',
      ),
    },
    {
      stage: 7,
      film: 'look',
      photos: 5,
      pool: animals(
        'zebra',
        'gorilla',
        'lemur',
        'orangutan',
        'ibex',
        'bison',
        'prairiedog',
        'llama',
        'capybara',
        'walrus',
      ),
    },
    // Finding one's way.
    {
      stage: 8,
      film: 'look',
      photos: 5,
      pool: (Object.keys(RIDDLES) as Riddle[]).map((riddle) => ({ kind: 'riddle', riddle })),
    },
    {
      stage: 9,
      film: 'look',
      photos: 5,
      pool: LANDMARKS.map((landmark) => ({ kind: 'landmark', landmark })),
    },
    {
      stage: 10,
      film: 'look',
      photos: 5,
      pool: BIG_COUNTRIES.map((country) => ({ kind: 'country', country })),
    },
    // Europe, close up.
    {
      stage: 11,
      film: 'look',
      zoom: 'europe',
      photos: 5,
      pool: EUROPEANS.map((country) => ({ kind: 'country', country })),
    },
    {
      stage: 12,
      film: 'look',
      zoom: 'europe',
      photos: 5,
      pool: (Object.keys(CAPITAL_AT) as WithCapital[]).map((country) => ({
        kind: 'capital',
        country,
      })),
    },
    {
      stage: 13,
      film: 'look',
      zoom: 'europe',
      photos: 5,
      pool: FLAGS.map((country) => ({ kind: 'flag', country })),
    },
    { stage: 14, film: 'tour', photos: 3, tours: [3, 3, 3], pool: [] },
    // Levels that came later; `globe-levels.ts` says where they belong.
    {
      stage: 15,
      film: 'lost',
      photos: 5,
      strays: true,
      pool: animals(...STRAYS.map(({ animal }) => animal)),
    },
    {
      stage: 16,
      film: 'shape',
      photos: 5,
      pool: OUTLINES.map((land) => ({ kind: 'shape', land })),
    },
    {
      stage: 17,
      film: 'field',
      photos: 5,
      grid: 'fields',
      pool: FIELD_SUBJECTS.map((subject) => ({ kind: 'field', subject })),
    },
    { stage: 18, film: 'beep', photos: 3, cases: true, pool: [] },
    { stage: 19, film: 'trip', zoom: 'europe', photos: 4, borders: [2, 3, 4, 5], pool: [] },
    { stage: 20, film: 'parcel', photos: 3, tours: [3, 3, 4], parcel: true, pool: [] },
  ] satisfies (Omit<GlobeStage, 'group' | 'example' | 'zoom'> & { zoom?: Zoom })[]
).map((rules) => ({ zoom: 'world' as const, ...rules }));

/** Every level in the order of the catalog. */
export const globeStages = stagesFrom<GlobeStage>(globeLevels, RULES);

export const globeStage = (id: string | null | undefined): GlobeStage | undefined =>
  globeStages.find(({ stage }) => id === `globe-${stage}`);

// ---- Making a round ------------------------------------------------------------------------------------

export interface OrderTask {
  readonly kind: 'order';
  readonly goal: Goal;
  /** The animal that is wanted has got lost: it stands here, and the others are at home. */
  readonly stray?: { readonly at: Place; readonly others: readonly Animal[] };
}
export interface TourTask {
  readonly kind: 'tour';
  readonly from: Place;
  readonly stops: readonly Landmark[];
  /** Gas for so many kilometres. */
  readonly gas: number;
  /** To be fetched at one stop and taken to another. */
  readonly parcel?: Parcel;
}
export interface Parcel {
  readonly from: Landmark;
  readonly to: Landmark;
}
export interface HopTask extends Trip {
  readonly kind: 'hop';
}
export type Task = OrderTask | TourTask | HopTask;

/** Where a round sets off: at home in the middle of Europe. */
export const START: Place = { lat: 50, lon: 9 };

/** One place, or one field of the atlas. */
const answerOf = (goal: Goal): string => {
  if (goal.kind === 'field') return fieldName(fieldOf(aimOf(goal)));
  const { lat, lon } = aimOf(goal);
  return `${lat} ${lon}`;
};

export const orders = <T>(list: readonly T[]): readonly (readonly T[])[] =>
  list.length < 2
    ? [list]
    : list.flatMap((one, n) =>
        orders(list.filter((_, m) => m !== n)).map((rest) => [one, ...rest]),
      );
export function tripKm(from: Place, stops: readonly Landmark[]): number {
  let [km, at] = [0, from];
  for (const stop of stops) {
    km += kmBetween(at, LANDMARK_AT[stop]);
    at = LANDMARK_AT[stop];
  }
  return km;
}
/** Always to the nearest one that is left: what one does without thinking. */
export function nearestFirst(from: Place, stops: readonly Landmark[]): readonly Landmark[] {
  const left = [...stops];
  const trip: Landmark[] = [];
  let at = from;
  while (left.length) {
    left.sort((a, b) => kmBetween(at, LANDMARK_AT[a]) - kmBetween(at, LANDMARK_AT[b]));
    const next = left.shift()!;
    trip.push(next);
    at = LANDMARK_AT[next];
  }
  return trip;
}

/** An order in which the parcel is fetched before it is delivered. */
export const delivers = (trip: readonly Landmark[], parcel?: Parcel): boolean =>
  !parcel || trip.indexOf(parcel.from) < trip.indexOf(parcel.to);

interface TourRules {
  readonly many: number;
  /** It is wrong to fly to the nearest place first. */
  readonly trap: boolean;
  readonly parcel: boolean;
  readonly before: readonly Landmark[];
}
function openTour(random: Random, { many, trap, parcel: posts, before }: TourRules): TourTask {
  let best: TourTask | null = null;
  for (let n = 0; n < 400; n++) {
    const [home, ...stops] = shuffle(random, LANDMARKS).slice(0, many + 1) as [
      Landmark,
      ...Landmark[],
    ];
    const from = LANDMARK_AT[home];
    // Two that stand next to each other are one trip, not two.
    const close = [home, ...stops].some((a) =>
      stops.some((b) => a !== b && kmBetween(LANDMARK_AT[a], LANDMARK_AT[b]) < 2200),
    );
    if (close || stops.filter((stop) => before.includes(stop)).length > many - 2) continue;
    const [one, two] = shuffle(random, stops) as [Landmark, Landmark];
    const parcel = posts ? { from: one, to: two } : undefined;
    const every = orders(stops)
      .map((trip) => ({ km: tripKm(from, trip), fits: delivers(trip, parcel) }))
      .sort((a, b) => a.km - b.km);
    // Without the parcel one would fly another way.
    if (posts && every[0]!.fits) continue;
    const trips = every.filter(({ fits }) => fits).map(({ km }) => km);
    const gas = Math.ceil((trips[0]! * 1.06) / 100) * 100;
    // At least half of the ways are too long, but the gas is no matter of a hair.
    if (trips[trips.length >> 1]! < gas * 1.04 || trips.some((km) => Math.abs(km - gas) < 250))
      continue;
    const task: TourTask = { kind: 'tour', from, stops, gas, ...(parcel && { parcel }) };
    best ??= task;
    if (posts || tripKm(from, nearestFirst(from, stops)) > gas === trap) return task;
  }
  return best!;
}

/** Somebody who has got lost, and five who are at home, on every side of the globe. */
function openStray(random: Random, { animal, at }: (typeof STRAYS)[number]): OrderTask {
  const others = shuffle(random, STANDING)
    .filter((one) => one !== animal && kmBetween(ANIMAL_HOME[one].at, at) > 3200)
    .slice(0, 5);
  return { kind: 'order', goal: { kind: 'animal', animal }, stray: { at, others } };
}
/** A suitcase, and a place to hear it from that shows the whole ring. */
function openCase(random: Random, at: Place): OrderTask {
  const from = shuffle(random, HIDEOUTS).find((one) => {
    const km = kmBetween(one, at);
    return km > 2100 && km < 6000 && Math.abs(one.lat) < 60;
  })!;
  return { kind: 'order', goal: { kind: 'case', at, from } };
}

/** The photos of a round. */
export function openRound(stage: GlobeStage, random: Random = Math.random): readonly Task[] {
  if (stage.tours) {
    const tours: TourTask[] = [];
    for (const [n, many] of stage.tours.entries())
      tours.push(
        openTour(random, {
          many,
          trap: n === stage.photos - 1,
          parcel: !!stage.parcel,
          before: tours.at(-1)?.stops ?? [],
        }),
      );
    return tours;
  }
  if (stage.borders)
    return openTrips(random, stage.borders).map((trip) => ({ kind: 'hop', ...trip }));
  if (stage.strays) {
    const plain = shuffle(random, STRAYS.slice(0, PLAIN_STRAYS)).slice(0, 2);
    const rest = shuffle(random, STRAYS.slice(PLAIN_STRAYS)).slice(0, stage.photos - 2);
    return [...plain, ...rest].map((stray) => openStray(random, stray));
  }
  if (stage.cases)
    return shuffle(random, HIDEOUTS)
      .slice(0, stage.photos)
      .map((at) => openCase(random, at));
  const goals: Goal[] = stage.first ? [pick(random, stage.first)] : [];
  // The same answer never comes twice in a round, even if two riddles have it.
  for (const goal of shuffle(random, stage.pool)) {
    if (goals.length >= stage.photos) break;
    if (!goals.some((one) => answerOf(one) === answerOf(goal))) goals.push(goal);
  }
  return goals.map((goal) => ({ kind: 'order', goal }));
}
