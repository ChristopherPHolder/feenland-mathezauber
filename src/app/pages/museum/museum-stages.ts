import { type Random, shuffle } from '../../core/random';
import {
  inOrder,
  isApart,
  MUCH_LATER,
  NOT_YET,
  older,
  PEOPLE,
  type PersonId,
  THING_IDS,
  type ThingId,
  THINGS,
} from './museum-things';

/** One hall of the museum, and what there is to do in it. */
export type MuseumTask =
  /** One thing after the other rolls in and goes into the right gap of the row. */
  | {
      readonly kind: 'gap';
      readonly row: readonly ThingId[];
      readonly queue: readonly ThingId[];
      /** The new things are wrapped up: only the year on the sign helps. */
      readonly years: boolean;
    }
  /** Whose is it? */
  | {
      readonly kind: 'whose';
      readonly people: readonly PersonId[];
      readonly queue: readonly ThingId[];
    }
  /** Which child was the first who could have had it? */
  | { readonly kind: 'first'; readonly queue: readonly ThingId[] }
  /** Something here was not there yet in this person's time. */
  | {
      readonly kind: 'odd';
      readonly person: PersonId;
      readonly things: readonly ThingId[];
      readonly odd: readonly ThingId[];
    }
  /** The things have danced: some have swapped places. */
  | { readonly kind: 'sort'; readonly row: readonly ThingId[] };

export type FilmKind = 'gap' | 'whose' | 'odd' | 'sort' | 'years' | 'first';
export interface Stage {
  readonly stage: number;
  readonly film: FilmKind;
  readonly halls: (random: Random) => readonly MuseumTask[];
}

// ---- What a row is made of --------------------------------------------------------------------------------

export const POOLS = {
  /** Worlds apart. */
  easy: ['dino', 'cave', 'pyramid', 'arena', 'castle', 'train', 'smartphone'],
  /** From one place to another. */
  travel: ['cart', 'viking', 'caravel', 'balloon', 'train', 'bigwheel', 'car', 'plane', 'rocket', 'scooter', 'heli'], // prettier-ignore
  /** Light, music, news: things at home. */
  home: ['flute', 'clay', 'press', 'phone', 'bulb', 'gramophone', 'radio', 'tv', 'cassette', 'handheld', 'smartphone', 'robot'], // prettier-ignore
  long: ['dino', 'flute', 'cave', 'cart', 'pyramid', 'coin', 'arena', 'viking', 'castle', 'press', 'telescope', 'balloon'], // prettier-ignore
  years: THING_IDS.filter((id) => THINGS[id].year > 1400 && id !== 'potato'),
  all: ['dino', 'cave', 'pyramid', 'coin', 'arena', 'viking', 'castle', 'press', 'telescope', 'balloon', 'train', 'phone', 'plane', 'radio', 'tv', 'rocket', 'mobile', 'smartphone'], // prettier-ignore
} as const satisfies Record<string, readonly ThingId[]>;
type Pool = keyof typeof POOLS;

/** So many things of a pool, all of them clearly apart in time, the oldest first. */
export function rowOf(pool: Pool, count: number, times: number, random: Random): ThingId[] {
  const sorted = (row: readonly ThingId[]) => [...row].sort((a, b) => (older(a, b) ? -1 : 1));
  const grow = (from: readonly ThingId[]) => {
    const row: ThingId[] = [];
    for (const id of from)
      if (row.length < count && row.every((one) => isApart(one, id, times))) row.push(id);
    return row;
  };
  for (let n = 0; n < 40; n++) {
    const row = grow(shuffle(random, POOLS[pool]));
    if (row.length === count) return sorted(row);
  }
  return sorted(grow(sorted(POOLS[pool])));
}
function gapHall(
  pool: Pool,
  start: number,
  add: number,
  times: number,
  random: Random,
  years = false,
): MuseumTask {
  const all = rowOf(pool, start + add, times, random);
  // One that stands there alone is one from the middle: there is room on both sides.
  const there =
    start === 1
      ? [all[1 + Math.floor(random() * (all.length - 2))]!]
      : shuffle(random, all).slice(0, start);
  return {
    kind: 'gap',
    row: all.filter((id) => there.includes(id)),
    queue: shuffle(
      random,
      all.filter((id) => !there.includes(id)),
    ),
    years,
  };
}
/** The right row with exactly so many swaps in it: fewer would not be enough to put it right. */
export function muddle(row: readonly ThingId[], swaps: number, random: Random): ThingId[] {
  const mixed = [...row];
  const group = row.map((_, n) => n);
  for (let n = 0; n < swaps; n++) {
    const pairs = row.flatMap((_, a) => row.flatMap((_, b) => (a < b && group[a] !== group[b] ? [[a, b] as const] : []))); // prettier-ignore
    const pair = pairs[Math.floor(random() * pairs.length)];
    if (!pair) break;
    const [a, b] = pair;
    [mixed[a], mixed[b]] = [mixed[b]!, mixed[a]!];
    const [keep, gone] = [group[a]!, group[b]!];
    group.forEach((one, k) => {
      if (one === gone) group[k] = keep;
    });
  }
  return mixed;
}
const sortHall = (pool: Pool, count: number, times: number, swaps: number, random: Random): MuseumTask => ({ kind: 'sort', row: muddle(rowOf(pool, count, times, random), swaps, random) }); // prettier-ignore

/** Things for these people, each of them at least once, never the same one twice in a row. */
function whoseHall(people: readonly PersonId[], count: number, random: Random): MuseumTask {
  const own = people.map((who) => shuffle(random, PEOPLE[who].has as readonly ThingId[]));
  const rounds = Array.from({ length: Math.ceil(count / people.length) }, (_, n) =>
    shuffle(
      random,
      own.flatMap((has) => (has[n] ? [has[n]] : [])),
    ),
  );
  return { kind: 'whose', people, queue: rounds.flat().slice(0, count) };
}
type Past = Exclude<PersonId, 'today'>;
const PAST: readonly Past[] = ['stone', 'egypt', 'rome', 'knight', 'granny'];
function oddHall(
  person: Past,
  own: number,
  from: Readonly<Record<Past, readonly ThingId[]>>,
  odd: number,
  random: Random,
): MuseumTask {
  const late = shuffle(random, from[person]).slice(0, odd);
  const has = shuffle(random, PEOPLE[person].has as readonly ThingId[]).slice(0, own);
  return { kind: 'odd', person, things: shuffle(random, [...has, ...late]), odd: late };
}
/** Things of the last hundred and thirty years, spread over the children. */
function firstHall(count: number, random: Random): MuseumTask {
  const groups: readonly (readonly ThingId[])[] = [
    ['phone', 'bulb', 'car', 'gramophone'],
    ['teddy', 'plane', 'radio'],
    ['tv'],
    ['rocket', 'cassette', 'computer', 'mobile', 'handheld'],
    ['robot', 'smartphone', 'scooter'],
  ];
  const one = shuffle(random, groups).map((group) => shuffle(random, group));
  const queue = [...one.map(([id]) => id!), ...one.flatMap(([, id]) => (id ? [id] : []))];
  return { kind: 'first', queue: queue.slice(0, count) };
}

const stage = (film: FilmKind, halls: Stage['halls']): Omit<Stage, 'stage'> => ({ film, halls });
const times = <T>(count: number, make: (n: number) => T): T[] => Array.from({ length: count }, (_, n) => make(n)); // prettier-ignore

export const museumStages: readonly Stage[] = [
  stage('gap', (r) => times(2, () => gapHall('easy', 1, 3, 2, r))),
  stage('whose', (r) => [whoseHall(['stone', 'knight', 'today'], 6, r)]),
  stage('odd', (r) => shuffle(r, PAST).map((who) => oddHall(who, 3, MUCH_LATER, 1, r))),
  stage('gap', (r) => times(2, () => gapHall('travel', 1, 3, 1.3, r))),
  stage('sort', (r) => [
    sortHall('easy', 4, 2, 1, r),
    sortHall('travel', 4, 1.35, 1, r),
    sortHall('home', 4, 1.35, 1, r),
  ]),
  stage('whose', (r) => [whoseHall(['stone', r() < 0.5 ? 'egypt' : 'rome', 'knight', 'granny'], 7, r)]), // prettier-ignore
  stage('gap', (r) => times(2, () => gapHall('home', 2, 3, 1.3, r))),
  stage('odd', (r) => shuffle(r, PAST).map((who) => oddHall(who, 4, NOT_YET, 1, r))),
  stage('years', (r) => times(2, () => gapHall('years', 2, 3, 1, r, true))),
  stage('sort', (r) => [
    sortHall('travel', 5, 1.3, 2, r),
    sortHall('home', 5, 1.3, 2, r),
    sortHall('all', 5, 1.4, 2, r),
  ]),
  stage('gap', (r) => times(2, () => gapHall('long', 2, 3, 1.3, r))),
  stage('first', (r) => [firstHall(7, r)]),
  stage('odd', (r) =>
    shuffle(r, PAST)
      .slice(0, 4)
      .map((who) => {
        const [easy, hard] = [shuffle(r, MUCH_LATER[who])[0]!, shuffle(r, NOT_YET[who])[0]!];
        return oddHall(who, 4, { ...NOT_YET, [who]: [easy, hard] }, 2, r);
      }),
  ),
  stage('sort', (r) => {
    const who = shuffle(r, PAST)[0]!;
    return [
      gapHall('all', 2, 3, 1.25, r),
      oddHall(who, 4, NOT_YET, 1, r),
      sortHall('all', 5, 1.3, 2, r),
      sortHall('all', 6, 1.3, 3, r),
    ];
  }),
].map((one, index) => ({ ...one, stage: index + 1 }));

export const museumStage = (id: string | null | undefined): Stage | undefined =>
  museumStages.find(({ stage: n }) => id === `museum-${n}`);

/** How many answers a hall wants. */
export const stepsOf = (task: MuseumTask): number =>
  task.kind === 'sort' ? 1 : task.kind === 'odd' ? task.odd.length : task.queue.length;
/** A row with a mistake in it, where one is wanted. */
export const isMuddled = (task: MuseumTask): boolean => task.kind !== 'sort' || !inOrder(task.row);
