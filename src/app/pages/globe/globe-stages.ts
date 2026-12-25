import { pick, type Random, shuffle } from '../../core/random';
import { CONTINENTS, kmBetween, OCEANS, type Place } from './globe-geo';
import {
  type Animal,
  aimOf,
  BIG_COUNTRIES,
  CAPITAL_AT,
  EUROPEANS,
  FLAGS,
  type Goal,
  type Landmark,
  LANDMARK_AT,
  LANDMARKS,
  type Riddle,
  RIDDLES,
  type WithCapital,
} from './globe-places';
import type { Zoom } from './globe-view';

/** The films that show how to play. */
export type GlobeFilm = 'pins' | 'land' | 'look' | 'tour';

export interface GlobeStage {
  readonly stage: number;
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
  /** Three places at once, and gas for a clever order only. */
  readonly tour?: boolean;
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

export const globeStages: readonly GlobeStage[] = (
  [
    // Turning the globe.
    {
      film: 'pins',
      photos: 5,
      pins: STANDING,
      first: animals('lion', 'ibex'),
      pool: animals(...STANDING),
    },
    {
      film: 'land',
      photos: 5,
      first: [{ kind: 'zone', zone: 'northPole' }],
      pool: (['northPole', 'southPole', 'equator', 'northHalf', 'southHalf'] as const).map(
        (zone) => ({ kind: 'zone', zone }),
      ),
    },
    // Land and sea.
    { film: 'land', photos: 5, names: true, pool: CONTINENT_GOALS },
    { film: 'land', photos: 6, pool: CONTINENT_GOALS },
    { film: 'land', photos: 5, pool: OCEANS.map((ocean) => ({ kind: 'ocean', ocean })) },
    // Who lives where.
    {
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
      film: 'look',
      photos: 5,
      pool: (Object.keys(RIDDLES) as Riddle[]).map((riddle) => ({ kind: 'riddle', riddle })),
    },
    {
      film: 'look',
      photos: 5,
      pool: LANDMARKS.map((landmark) => ({ kind: 'landmark', landmark })),
    },
    {
      film: 'look',
      photos: 5,
      pool: BIG_COUNTRIES.map((country) => ({ kind: 'country', country })),
    },
    // Europe, close up.
    {
      film: 'look',
      zoom: 'europe',
      photos: 5,
      pool: EUROPEANS.map((country) => ({ kind: 'country', country })),
    },
    {
      film: 'look',
      zoom: 'europe',
      photos: 5,
      pool: (Object.keys(CAPITAL_AT) as WithCapital[]).map((country) => ({
        kind: 'capital',
        country,
      })),
    },
    {
      film: 'look',
      zoom: 'europe',
      photos: 5,
      pool: FLAGS.map((country) => ({ kind: 'flag', country })),
    },
    { film: 'tour', photos: 3, tour: true, pool: [] },
  ] satisfies (Omit<GlobeStage, 'stage' | 'zoom'> & { zoom?: Zoom })[]
).map((rules, index) => ({ zoom: 'world', ...rules, stage: index + 1 }));

export const globeStage = (id: string | null | undefined): GlobeStage | undefined =>
  globeStages.find(({ stage }) => id === `globe-${stage}`);

// ---- Making a round ------------------------------------------------------------------------------------

export interface OrderTask {
  readonly kind: 'order';
  readonly goal: Goal;
}
export interface TourTask {
  readonly kind: 'tour';
  readonly from: Place;
  readonly stops: readonly Landmark[];
  /** Gas for so many kilometres. */
  readonly gas: number;
}
export type Task = OrderTask | TourTask;

/** Where a round sets off: at home in the middle of Europe. */
export const START: Place = { lat: 50, lon: 9 };

/** The same answer never comes twice in a round, even if two riddles have it. */
const answerOf = (goal: Goal): string => {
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

function openTour(random: Random, trap: boolean, before: readonly Landmark[]): TourTask {
  let best: TourTask | null = null;
  for (let n = 0; n < 400; n++) {
    const [home, ...stops] = shuffle(random, LANDMARKS).slice(0, 4) as [Landmark, ...Landmark[]];
    const from = LANDMARK_AT[home];
    // Two that stand next to each other are one trip, not two.
    const close = [home, ...stops].some((a) =>
      stops.some((b) => a !== b && kmBetween(LANDMARK_AT[a], LANDMARK_AT[b]) < 2200),
    );
    if (close || stops.filter((stop) => before.includes(stop)).length > 1) continue;
    const trips = orders(stops)
      .map((trip) => tripKm(from, trip))
      .sort((a, b) => a - b);
    const gas = Math.ceil((trips[0]! * 1.06) / 100) * 100;
    // At least three of the six ways are too long, but the gas is no matter of a hair.
    if (trips[3]! < gas * 1.04 || trips.some((km) => Math.abs(km - gas) < 250)) continue;
    const task: TourTask = { kind: 'tour', from, stops, gas };
    best ??= task;
    if (tripKm(from, nearestFirst(from, stops)) > gas === trap) return task;
  }
  return best!;
}

/** The photos of a round. */
export function openRound(stage: GlobeStage, random: Random = Math.random): readonly Task[] {
  if (stage.tour) {
    const tours: TourTask[] = [];
    // Only in the last one it is wrong to go to the nearest place first.
    for (let n = 0; n < stage.photos; n++)
      tours.push(openTour(random, n === stage.photos - 1, tours.at(-1)?.stops ?? []));
    return tours;
  }
  const goals: Goal[] = stage.first ? [pick(random, stage.first)] : [];
  for (const goal of shuffle(random, stage.pool)) {
    if (goals.length >= stage.photos) break;
    if (!goals.some((one) => answerOf(one) === answerOf(goal))) goals.push(goal);
  }
  return goals.map((goal) => ({ kind: 'order', goal }));
}
