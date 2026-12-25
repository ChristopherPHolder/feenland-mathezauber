import { pick, type Random, shuffle } from '../../core/random';
import {
  type Compass,
  compassTo,
  type Continent,
  CONTINENTS,
  type Country,
  kmBetween,
  type Ocean,
  OCEANS,
  type Place,
  type Spot,
  spotAt,
} from './globe-geo';
import {
  aimOf,
  ANIMAL_HOME,
  areaOf,
  BIG_COUNTRIES,
  CAPITAL_AT,
  CONTINENT_AT,
  COUNTRY_AT,
  EUROPEANS,
  type Goal,
  hasFlag,
  landingFor,
  type Landmark,
  LANDMARK_AT,
  LANDMARKS,
  OCEAN_AT,
  residentAt,
  type Subject,
  type WithCapital,
  type WithFlag,
} from './globe-places';
import { type OrderTask, START, type Task, type TourTask } from './globe-stages';

/** A photo: what stood in front of the camera when the balloon came down. */
export interface Landing {
  readonly place: Place;
  readonly spot: Spot;
  readonly hit: boolean;
  /** Somebody, a famous place or the flag of the country. */
  readonly subject: Subject | null;
  readonly flag: WithFlag | null;
  /** For a miss: where to look next, and how far that still is. */
  readonly way: Compass | null;
  readonly off: number;
  /** The way flown. */
  readonly km: number;
}

// ---- One photo ------------------------------------------------------------------------------------------

export interface OrderPlay {
  readonly task: OrderTask;
  /** Where the balloon is. */
  readonly at: Place;
  readonly landings: readonly Landing[];
  readonly guide: readonly Tip[] | null;
}
/** These orders are for one spot on the map: a miss says which way it is. */
const isSpot = ({ kind }: Goal) =>
  kind === 'landmark' || kind === 'country' || kind === 'capital' || kind === 'flag';

export const isDone = (play: Play): boolean =>
  isTour(play) ? play.done.length === play.task.stops.length : (play.landings.at(-1)?.hit ?? false);

function photoOf(goal: Goal, place: Place, hit: boolean, close: boolean, turn: number) {
  const spot = spotAt(place);
  const famous = (Object.entries(LANDMARK_AT) as [Landmark, Place][])
    .filter(([, at]) => kmBetween(at, place) < 500)
    .sort(([, a], [, b]) => kmBetween(a, place) - kmBetween(b, place))[0]?.[0];
  if (hit && goal.kind === 'animal') return { spot, subject: goal.animal, flag: null };
  if (hit && goal.kind === 'landmark') return { spot, subject: goal.landmark, flag: null };
  if (!hit && goal.kind === 'landmark' && famous) return { spot, subject: famous, flag: null };
  if (close && hasFlag(spot.country)) return { spot, subject: null, flag: spot.country };
  // An animal that an order asks for is not in the picture of a miss.
  const wanted = goal.kind === 'animal' ? goal.animal : null;
  const some = [0, 1, 2].map((n) => residentAt(place, spot, turn + n));
  return { spot, subject: some.find((one) => one !== wanted) ?? 'fox', flag: null };
}

/**
 * The balloon flies to where somebody tapped, or just beside it, and Ria takes a photo. `seen` is
 * who stands there on the globe, if anybody does.
 */
export function land(play: OrderPlay, tap: Place, close: boolean, seen?: Subject): OrderPlay {
  if (isDone(play)) return play;
  const { goal } = play.task;
  const { place, hit } = landingFor(goal, tap, close, kmBetween);
  const aim = aimOf(goal);
  const photo = photoOf(goal, place, hit, close, play.landings.length);
  const landing: Landing = {
    place,
    hit,
    ...photo,
    subject: (!hit && seen) || photo.subject,
    way: !hit && isSpot(goal) ? compassTo(place, aim) : null,
    off: hit ? 0 : kmBetween(place, aim),
    km: kmBetween(play.at, place),
  };
  return { ...play, at: place, landings: [...play.landings, landing] };
}

// ---- The travel guide -----------------------------------------------------------------------------------

/** Something the guide writes on the globe: a name, or only a question mark. */
export interface Tip {
  readonly at: Place;
  readonly name:
    | { readonly kind: 'area'; readonly area: Continent | Ocean }
    | { readonly kind: 'country'; readonly country: Country }
    | null;
}
const areaTip = (area: Continent | Ocean): Tip => ({
  at: { ...CONTINENT_AT, ...OCEAN_AT }[area],
  name: { kind: 'area', area },
});
const question = ({ at }: Tip): Tip => ({ at, name: null });

/**
 * The guide leaves three places to choose from, and one of them is right. It writes a name only
 * where the name is not the answer already.
 */
export function guideFor(play: OrderPlay, random: Random = Math.random): readonly Tip[] {
  const { goal } = play.task;
  /** Two others of the kind, not where somebody has been already. */
  const others = <T>(list: readonly T[], right: T, at: (one: T) => Place) => {
    const seen = play.landings.map(({ place }) => place);
    const rest = shuffle(
      random,
      list.filter((one) => one !== right),
    );
    const fresh = rest.filter((one) => !seen.some((place) => kmBetween(place, at(one)) < 600));
    return shuffle(random, [right, ...[...fresh, ...rest].slice(0, 2)]);
  };
  const place = (area: Continent | Ocean) => ({ ...CONTINENT_AT, ...OCEAN_AT })[area];
  switch (goal.kind) {
    case 'animal': {
      const { home } = ANIMAL_HOME[goal.animal];
      const right =
        home === 'arctic'
          ? 'arctic'
          : home === 'water'
            ? pick(random, ['pacific', 'indian'])
            : home;
      const list: readonly (Continent | Ocean)[] = [...CONTINENTS, 'arctic'];
      return others(list, right as Continent | Ocean, place).map(areaTip);
    }
    case 'zone':
      return (['northPole', 'equator', 'southPole'] as const).map((zone) => ({
        at: aimOf({ kind: 'zone', zone }),
        name: null,
      }));
    case 'riddle':
    case 'continent':
    case 'ocean': {
      const right = areaOf(goal)!;
      const list = (CONTINENTS as readonly string[]).includes(right) ? CONTINENTS : OCEANS;
      const tips = others<Continent | Ocean>(list, right, place).map(areaTip);
      return goal.kind === 'riddle' ? tips : tips.map(question);
    }
    case 'landmark':
      return others(LANDMARKS, goal.landmark, (one) => LANDMARK_AT[one]).map((one) => ({
        at: LANDMARK_AT[one],
        name: null,
      }));
    case 'capital':
      return others<WithCapital>(
        Object.keys(CAPITAL_AT) as WithCapital[],
        goal.country,
        (one) => COUNTRY_AT[one],
      ).map((country) => ({ at: COUNTRY_AT[country], name: { kind: 'country', country } }));
    default: {
      const list: readonly Country[] = (BIG_COUNTRIES as readonly Country[]).includes(goal.country)
        ? BIG_COUNTRIES
        : EUROPEANS;
      return others(list, goal.country as Country, (one) => COUNTRY_AT[one]).map((country) => ({
        at: COUNTRY_AT[country],
        name: null,
      }));
    }
  }
}
export const openGuide = (play: OrderPlay, random?: Random): OrderPlay =>
  play.guide ? play : { ...play, guide: guideFor(play, random) };

// ---- The great tour ---------------------------------------------------------------------------------------

export interface TourPlay {
  readonly task: TourTask;
  readonly at: Place;
  readonly done: readonly Landmark[];
  readonly gas: number;
  readonly refills: number;
  /** The last leg, in kilometres. */
  readonly km: number;
}
export const isTour = (play: Play): play is TourPlay => play.task.kind === 'tour';
export type Play = OrderPlay | TourPlay;
export const legKm = (play: TourPlay, to: Landmark): number => kmBetween(play.at, LANDMARK_AT[to]);
export const reaches = (play: TourPlay, to: Landmark): boolean => legKm(play, to) <= play.gas;
export function flyTo(play: TourPlay, to: Landmark): TourPlay {
  if (play.done.includes(to) || !play.task.stops.includes(to) || !reaches(play, to)) return play;
  const km = legKm(play, to);
  return { ...play, at: LANDMARK_AT[to], done: [...play.done, to], gas: play.gas - km, km };
}
export const isStranded = (play: TourPlay): boolean =>
  !isDone(play) &&
  play.task.stops.every((stop) => play.done.includes(stop) || !reaches(play, stop));
/** The tour starts again where it began: nothing is lost but the clean trip. */
export const refill = (play: TourPlay): TourPlay => ({
  ...startOf(play.task),
  refills: play.refills + 1,
});

// ---- Both ---------------------------------------------------------------------------------------------------

export function startOf(task: TourTask, at?: Place): TourPlay;
export function startOf(task: Task, at?: Place): Play;
export function startOf(task: Task, at: Place = START): Play {
  return task.kind === 'tour'
    ? { task, at: task.from, done: [], gas: task.gas, refills: 0, km: 0 }
    : { task, at, landings: [], guide: null };
}
/** The right place with the first photo and without the guide; a tour on its first tank. */
export const isClean = (play: Play): boolean =>
  isTour(play) ? !play.refills : play.landings.length <= 1 && !play.guide;

// ---- Stars, points and time ----------------------------------------------------------------------

export const DONE_POINTS = 10;
export const CLEAN_POINTS = 10;
export const DAY_POINTS = 10;

/**
 * Three stars when at least four of five photos came out right the first time, two when at least
 * two of five did: looking somewhere else first is how one gets to know the world.
 */
export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const share = clean.filter(Boolean).length / clean.length;
  if (share >= 0.8) return 3;
  return share >= 0.4 ? 2 : 1;
}

export type GlobePace = 'off' | 'relaxed' | 'normal' | 'fast';
/** Seconds until the night has come round. */
export const GLOBE_PACES = [
  { id: 'off', label: 'paceOff', order: 0, tour: 0 },
  { id: 'relaxed', label: 'paceRelaxed', order: 30, tour: 80 },
  { id: 'normal', label: 'paceNormal', order: 20, tour: 55 },
  { id: 'fast', label: 'paceFast', order: 12, tour: 35 },
] as const satisfies readonly { id: GlobePace; label: string; order: number; tour: number }[];
export const parseGlobePace = (value: unknown): GlobePace =>
  GLOBE_PACES.find(({ id }) => id === value)?.id ?? 'off';
export const daySeconds = (pace: GlobePace, task: Task): number =>
  GLOBE_PACES.find(({ id }) => id === pace)![task.kind];
