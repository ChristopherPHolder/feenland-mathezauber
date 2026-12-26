import { pick, type Random, shuffle } from '../../core/random';
import { areNeighbours, type Hopper, neighboursOf } from './globe-borders';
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
  FIELD_SUBJECTS,
  type Goal,
  hasFlag,
  HIDEOUTS,
  homeOfSubject,
  landingFor,
  type Landmark,
  LANDMARK_AT,
  LANDMARKS,
  OCEAN_AT,
  OUTLINES,
  residentAt,
  type Subject,
  type WithCapital,
  type WithFlag,
} from './globe-places';
import { type HopTask, type OrderTask, START, type Task, type TourTask } from './globe-stages';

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
  /** Somebody who had got lost is in the basket now, on the way home. */
  readonly aboard: boolean;
  /** The guide has helped to find out who that is. */
  readonly helped: boolean;
}
/** Somebody on the globe stands where they do not belong, and nobody has noticed yet. */
export const seeksStray = ({ task, aboard }: OrderPlay): boolean => !!task.stray && !aboard;
/** These orders are for one spot on the map: a miss says which way it is. */
const isSpot = ({ kind }: Goal) =>
  kind === 'landmark' || kind === 'country' || kind === 'capital' || kind === 'flag';

export function isDone(play: Play): boolean {
  if (isTour(play)) return play.done.length === play.task.stops.length;
  return isHop(play) ? play.path.at(-1) === play.task.to : (play.landings.at(-1)?.hit ?? false);
}

function photoOf(goal: Goal, place: Place, hit: boolean, close: boolean, turn: number) {
  const spot = spotAt(place);
  const famous = (Object.entries(LANDMARK_AT) as [Landmark, Place][])
    .filter(([, at]) => kmBetween(at, place) < 500)
    .sort(([, a], [, b]) => kmBetween(a, place) - kmBetween(b, place))[0]?.[0];
  if (hit && goal.kind === 'animal') return { spot, subject: goal.animal, flag: null };
  if (hit && goal.kind === 'landmark') return { spot, subject: goal.landmark, flag: null };
  if (hit && goal.kind === 'field') return { spot, subject: goal.subject, flag: null };
  if (hit && goal.kind === 'case') return { spot, subject: 'case' as const, flag: null };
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
  const { goal, stray } = play.task;
  const seeks = stray && !play.aboard;
  if (seeks && goal.kind === 'animal' && seen === goal.animal)
    return {
      ...play,
      at: stray.at,
      aboard: true,
      guide: null,
      helped: play.helped || !!play.guide,
    };
  // Whoever else stands there is at home.
  const { place, hit } = seeks
    ? { place: tap, hit: false }
    : landingFor(goal, tap, close, kmBetween);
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
      if (seeksStray(play)) {
        const { at, others: homely } = play.task.stray!;
        const met = play.landings.map(({ subject }) => subject);
        const some = shuffle(random, homely).sort(
          (a, b) => Number(met.includes(a)) - Number(met.includes(b)),
        );
        const places = [at, ...some.slice(0, 2).map((one) => ANIMAL_HOME[one].at)];
        return shuffle(random, places).map((one) => ({ at: one, name: null }));
      }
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
    case 'shape':
      return others(OUTLINES, goal.land, (land) => aimOf({ kind: 'shape', land })).map((land) => ({
        at: aimOf({ kind: 'shape', land }),
        name: null,
      }));
    case 'field':
      return others(FIELD_SUBJECTS, goal.subject, homeOfSubject).map((one) => ({
        at: homeOfSubject(one),
        name: null,
      }));
    case 'case':
      return others(HIDEOUTS, goal.at, (one) => one).map((at) => ({ at, name: null }));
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

/** What can be heard of a lost suitcase: from every stop so far, it lies on a ring round that stop. */
export function ringsOf({ task: { goal }, landings }: OrderPlay): readonly {
  readonly at: Place;
  readonly km: number;
}[] {
  if (goal.kind !== 'case') return [];
  return [goal.from, ...landings.filter(({ hit }) => !hit).map(({ place }) => place)].map((at) => ({
    at,
    km: kmBetween(at, goal.at),
  }));
}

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
export type Play = OrderPlay | TourPlay | HopPlay;
export const legKm = (play: TourPlay, to: Landmark): number => kmBetween(play.at, LANDMARK_AT[to]);
export const reaches = (play: TourPlay, to: Landmark): boolean => legKm(play, to) <= play.gas;
/** Somebody there waits for a parcel that has not been fetched yet. */
export const waits = ({ task: { parcel }, done }: TourPlay, stop: Landmark): boolean =>
  parcel?.to === stop && !done.includes(parcel.from);
/** The parcel is in the basket. */
export const carries = ({ task: { parcel }, done }: TourPlay): boolean =>
  !!parcel && done.includes(parcel.from) && !done.includes(parcel.to);
export function flyTo(play: TourPlay, to: Landmark): TourPlay {
  if (play.done.includes(to) || !play.task.stops.includes(to) || !reaches(play, to)) return play;
  if (waits(play, to)) return play;
  const km = legKm(play, to);
  return { ...play, at: LANDMARK_AT[to], done: [...play.done, to], gas: play.gas - km, km };
}
export const isStranded = (play: TourPlay | HopPlay): boolean =>
  !isDone(play) &&
  (isTour(play)
    ? play.task.stops.every(
        (stop) => play.done.includes(stop) || !reaches(play, stop) || waits(play, stop),
      )
    : !stampsLeft(play));
/** The trip starts again where it began: nothing is lost but the clean trip. */
export function refill(play: TourPlay): TourPlay;
export function refill(play: TourPlay | HopPlay): TourPlay | HopPlay;
export function refill(play: TourPlay | HopPlay): TourPlay | HopPlay {
  const refills = play.refills + 1;
  return isTour(play)
    ? { ...startOf(play.task), refills }
    : { ...startOf(play.task), refills, helped: play.helped };
}

// ---- From country to country ------------------------------------------------------------------------------

export interface HopPlay {
  readonly task: HopTask;
  readonly at: Place;
  /** Every country so far, with the one it began in. */
  readonly path: readonly Hopper[];
  readonly refills: number;
  readonly km: number;
  /** The guide marks the neighbours of this country. */
  readonly guide: boolean;
  readonly helped: boolean;
}
export const isHop = (play: Play): play is HopPlay => play.task.kind === 'hop';
export const stampsLeft = ({ task, path }: HopPlay): number => task.stamps - (path.length - 1);
/** Over one border, if there is one and the pass has room for a stamp. */
export function hopTo(play: HopPlay, to: Hopper): HopPlay {
  if (isDone(play) || !stampsLeft(play) || !areNeighbours(play.path.at(-1)!, to)) return play;
  const at = COUNTRY_AT[to];
  return { ...play, at, path: [...play.path, to], km: kmBetween(play.at, at), guide: false };
}
export const showNeighbours = (play: HopPlay): HopPlay => ({ ...play, guide: true, helped: true });
export const nextTo = ({ path }: HopPlay): readonly Hopper[] => neighboursOf(path.at(-1)!);

// ---- All of them ---------------------------------------------------------------------------------------------------

export function startOf(task: TourTask, at?: Place): TourPlay;
export function startOf(task: HopTask, at?: Place): HopPlay;
export function startOf(task: Task, at?: Place): Play;
export function startOf(task: Task, at: Place = START): Play {
  switch (task.kind) {
    case 'tour':
      return { task, at: task.from, done: [], gas: task.gas, refills: 0, km: 0 };
    case 'hop': {
      const { from } = task;
      const start = { path: [from], refills: 0, km: 0, guide: false, helped: false };
      return { task, at: COUNTRY_AT[from], ...start };
    }
    case 'order':
      return { task, at, landings: [], guide: null, aboard: false, helped: false };
  }
}
/** Two rings cross in two places, and the first one is given: with four stops it can be done. */
export const CASE_STOPS = 4;
/** The right place with the first photo and without the guide; a trip in one go. */
export function isClean(play: Play): boolean {
  if (isTour(play)) return !play.refills;
  if (isHop(play)) return !play.refills && !play.helped;
  const most = play.task.goal.kind === 'case' ? CASE_STOPS : 1;
  return play.landings.length <= most && !play.guide && !play.helped;
}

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
/** A trip, somebody lost and a hidden suitcase take more than one look. */
export const isLong = (task: Task): boolean =>
  task.kind !== 'order' || !!task.stray || task.goal.kind === 'case';
export const daySeconds = (pace: GlobePace, task: Task): number =>
  GLOBE_PACES.find(({ id }) => id === pace)![isLong(task) ? 'tour' : 'order'];
