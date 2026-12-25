import { type Body, fitOf, goalOf, pathOf, type Planet, wayBetween } from './planets-sky';
import { type FlyTask, movesOf, type PathTask, type SizeTask, type Task } from './planets-stages';

// ---- Putting planets into their places ----------------------------------------------------------

/** What a place says to somebody who tries it. */
export type Verdict = 'fits' | 'hot' | 'cold' | 'big' | 'small';
export interface PlacePlay {
  readonly task: PathTask | SizeTask;
  /** Still in the box. */
  readonly box: readonly Body[];
  /** Who sits in which place, from the Sun outwards or from small to large. */
  readonly places: readonly (Body | null)[];
  readonly misses: number;
  /** In the order they were put back: the comet takes the last one with it. */
  readonly put: readonly number[];
  readonly last: { readonly body: Body; readonly place: number; readonly verdict: Verdict } | null;
}
export function startPlace(task: PathTask | SizeTask): PlacePlay {
  const all: readonly Body[] = task.kind === 'path' ? task.planets : task.rings;
  const loose: readonly Body[] = task.loose;
  return {
    task,
    box: loose,
    places: all.map((body) => (loose.includes(body) ? null : body)),
    misses: 0,
    put: [],
    last: null,
  };
}
/** Too near the Sun a planet gets hot, too far away it freezes; a ring is too tight or too wide. */
export function verdictOf(task: PathTask | SizeTask, body: Body, place: number): Verdict {
  if (task.kind === 'size') return fitOf(body, task.rings[place]!);
  const own = pathOf(body as Planet);
  return own === place ? 'fits' : place < own ? 'hot' : 'cold';
}
export function putInto(play: PlacePlay, body: Body, place: number): PlacePlay {
  if (!play.box.includes(body) || play.places[place] !== null) return play;
  const verdict = verdictOf(play.task, body, place);
  const last = { body, place, verdict };
  if (verdict !== 'fits') return { ...play, misses: play.misses + 1, last };
  return {
    ...play,
    box: play.box.filter((one) => one !== body),
    places: play.places.map((one, n) => (n === place ? body : one)),
    put: [...play.put, place],
    last,
  };
}
/** The comet is back and takes the last planet along: into the box with it. */
export function sweep(play: PlacePlay): PlacePlay {
  const place = play.put.at(-1);
  if (place === undefined || !play.box.length) return play;
  return {
    ...play,
    box: [...play.box, play.places[place]!],
    places: play.places.map((one, n) => (n === place ? null : one)),
    put: play.put.slice(0, -1),
    last: null,
  };
}

// ---- Flying ----------------------------------------------------------------------------------------------

export interface FlyPlay {
  readonly task: FlyTask;
  readonly at: Planet;
  readonly fuel: number;
  /** Which wishes have come true. */
  readonly done: readonly boolean[];
  /** Everywhere the rocket has been, in order, with the start. */
  readonly trip: readonly Planet[];
  /** Landings on planets nobody asked for. */
  readonly misses: number;
  /** The tanker had to come. */
  readonly refuels: number;
  readonly last: { readonly planet: Planet; readonly hit: boolean; readonly cost: number } | null;
}
export const startFly = (task: FlyTask): FlyPlay => ({
  task,
  at: task.from,
  fuel: task.fuel,
  done: task.wishes.map(() => false),
  trip: [task.from],
  misses: 0,
  refuels: 0,
  last: null,
});
export const reaches = ({ at, fuel }: FlyPlay, to: Planet): boolean => wayBetween(at, to) <= fuel;
export function flyTo(play: FlyPlay, to: Planet): FlyPlay {
  if (to === play.at || !reaches(play, to)) return play;
  const hits = play.task.wishes.map((wish, n) => !play.done[n] && goalOf(wish) === to);
  const hit = hits.includes(true);
  const cost = wayBetween(play.at, to);
  return {
    ...play,
    at: to,
    fuel: play.fuel - cost,
    done: play.done.map((was, n) => was || hits[n]!),
    trip: [...play.trip, to],
    misses: play.misses + (hit ? 0 : 1),
    last: { planet: to, hit, cost },
  };
}
/** The tank does not reach to any planet that is still wanted. */
export const isStranded = (play: FlyPlay): boolean =>
  !isDone(play) &&
  !play.task.wishes.some((wish, n) => !play.done[n] && reaches(play, goalOf(wish)));
/** The tanker fills it up. The trip goes on, but it was not the clever one. */
export const refuel = (play: FlyPlay): FlyPlay => ({
  ...play,
  fuel: play.task.fuel,
  refuels: play.refuels + 1,
});

// ---- Both -------------------------------------------------------------------------------------------------

export type Play = PlacePlay | FlyPlay;
export const isFlight = (play: Play): play is FlyPlay => play.task.kind === 'fly';
export const startOf = (task: Task): Play =>
  task.kind === 'fly' ? startFly(task) : startPlace(task);
export const isDone = (play: Play): boolean =>
  isFlight(play) ? play.done.every(Boolean) : !play.box.length;

/** One wrong try is part of finding out, two where there is a lot to put back. */
export const freeMisses = (task: Task): number => (movesOf(task) > 5 ? 2 : 1);
/** Done well: with hardly a wrong try, or on the fuel the rocket was given. */
export const isClean = (play: Play): boolean =>
  play.misses <= freeMisses(play.task) && !(isFlight(play) && play.refuels);

// ---- Stars, points and time ----------------------------------------------------------------------

export const DONE_POINTS = 20;
export const CLEAN_POINTS = 20;
/** Without a wrong try, without help and without the tanker. */
export const NEAT_POINTS = 10;
export const COMET_POINTS = 15;

/** Three stars when every task went well, two when at least half of them did. */
export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const good = clean.filter(Boolean).length;
  if (good === clean.length) return 3;
  return good * 2 >= clean.length ? 2 : 1;
}

export type PlanetsPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** Seconds until the comet is back: to look around, and for every move. */
export const PLANETS_PACES = [
  { id: 'off', label: 'paceOff', look: 0, move: 0 },
  { id: 'relaxed', label: 'paceRelaxed', look: 16, move: 11 },
  { id: 'normal', label: 'paceNormal', look: 11, move: 7.5 },
  { id: 'fast', label: 'paceFast', look: 7, move: 4.5 },
] as const satisfies readonly { id: PlanetsPace; label: string; look: number; move: number }[];
export const parsePlanetsPace = (value: unknown): PlanetsPace =>
  PLANETS_PACES.find(({ id }) => id === value)?.id ?? 'off';
export function cometSeconds(pace: PlanetsPace, task: Task): number {
  const { look, move } = PLANETS_PACES.find(({ id }) => id === pace)!;
  // A mission has to be read and thought about.
  return Math.round(look + move * movesOf(task) * (task.kind === 'fly' ? 1.8 : 1));
}
