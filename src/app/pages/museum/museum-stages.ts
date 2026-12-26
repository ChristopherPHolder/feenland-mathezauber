import { stagesFrom } from '../../core/level-cards';
import type { MessageKey } from '../../core/messages';
import { type Random, shuffle } from '../../core/random';
import { museumLevels } from './museum-levels';
import {
  ageOf,
  BURIED,
  firstKid,
  inOrder,
  isApart,
  JOB_IDS,
  type JobId,
  JOBS,
  KID_YEARS,
  LAYER_IDS,
  type LayerId,
  MUCH_LATER,
  NOT_YET,
  older,
  PEOPLE,
  type PersonId,
  pieceOf,
  type Rope,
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
  | { readonly kind: 'sort'; readonly row: readonly ThingId[] }
  /** One after the other is called: the oldest first, or the newest. */
  | { readonly kind: 'parade'; readonly from: 'old' | 'new'; readonly things: readonly ThingId[] }
  /** Which newer thing does the same job? */
  | { readonly kind: 'job'; readonly jobs: readonly JobId[]; readonly queue: readonly ThingId[] }
  /** Which layer of the ground is it from? Nothing is written on those that are `blank`. */
  | {
      readonly kind: 'dig';
      /** From the top down, with what lies there already. */
      readonly layers: readonly LayerId[];
      readonly leads: readonly (ThingId | null)[];
      readonly blank: readonly number[];
      readonly queue: readonly ThingId[];
    }
  /** Between which two knots of the time rope does it belong? */
  | { readonly kind: 'rope'; readonly rope: Rope; readonly queue: readonly ThingId[] }
  /** Newer than the one, and older than the other: which one is it? */
  | {
      readonly kind: 'between';
      readonly after: ThingId;
      readonly before: ThingId;
      readonly things: readonly ThingId[];
    }
  /** Three things in a chest: who was the first who could pack it? The queue is what is newest. */
  | {
      readonly kind: 'chest';
      readonly queue: readonly ThingId[];
      readonly chests: readonly (readonly ThingId[])[];
    };

export type FilmKind = 'gap' | 'whose' | 'odd' | 'sort' | 'years' | 'first' | 'parade' | 'job' | 'dig' | 'rope' | 'between' | 'chest'; // prettier-ignore
export interface Stage {
  /** The number in its id. Where the level stands in the row is another matter. */
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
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

const paradeHall = (pool: Pool, count: number, apart: number, from: 'old' | 'new', random: Random): MuseumTask => ({ kind: 'parade', from, things: shuffle(random, rowOf(pool, count, apart, random)) }); // prettier-ignore

/** Two halls with something old for each of the newer things, and never the same job twice in one. */
function jobHalls(random: Random): readonly MuseumTask[] {
  const was = new Map(JOB_IDS.map((job) => [job, shuffle<ThingId>(random, JOBS[job].was)]));
  const jobs = shuffle(random, JOB_IDS);
  // Something to write with there is in both halls, in another way.
  const second: readonly JobId[] = ['write', ...jobs.filter((job) => job !== 'write').slice(0, 3)];
  const first = [...jobs.filter((job) => !second.includes(job)), 'write' as const];
  return [first, second].map((some, hall) => ({
    kind: 'job',
    jobs: shuffle(random, some),
    queue: shuffle(random, some).map((job) => was.get(job)![job === 'write' ? hall : 0]!),
  }));
}

/**
 * A cut through the ground, with the newest layer on top. A layer with nothing on it can only be found
 * by what lies over and under it, so two of them never lie next to each other.
 */
function digHall(count: number, blanks: number, finds: number, random: Random): MuseumTask {
  const some = shuffle(random, LAYER_IDS).slice(0, count);
  const layers = LAYER_IDS.filter((layer) => some.includes(layer));
  const blank: number[] = [];
  for (const n of shuffle(
    random,
    layers.map((_, n) => n),
  ))
    if (blank.length < blanks && !blank.some((other) => Math.abs(other - n) < 2)) blank.push(n);
  const own = layers.map((layer) => shuffle(random, BURIED[layer] as readonly ThingId[]));
  // Every blank layer gets something, and nothing shows that these are the ones.
  const asked = [...blank, ...shuffle(random, layers.map((_, n) => n).filter((n) => !blank.includes(n)))]; // prettier-ignore
  return {
    kind: 'dig',
    layers,
    leads: own.map(([lead], n) => (blank.includes(n) ? null : lead!)),
    blank: blank.sort((a, b) => a - b),
    queue: shuffle(random, asked.slice(0, finds)).map((n) => own[n]![1]!),
  };
}

/** Three ropes: thousands of years, hundreds and tens. What hangs on one is far from its knots. */
export const ROPES = {
  thousands: { rope: [-5000, -4000, -3000, -2000, -1000, 0], from: ['pyramid', 'sphinx', 'mummy', 'coin', 'codex', 'castle', 'visor'] }, // prettier-ignore
  hundreds: { rope: [1500, 1600, 1700, 1800, 1900, 2000], from: ['potato', 'telescope', 'balloon', 'train', 'camera', 'bigwheel', 'radio', 'rocket'] }, // prettier-ignore
  tens: { rope: [1950, 1960, 1970, 1980, 1990], from: ['tv', 'rocket', 'cassette', 'mobile', 'handheld'] }, // prettier-ignore
} as const satisfies Record<string, { rope: Rope; from: readonly ThingId[] }>;
function ropeHall(kind: keyof typeof ROPES, count: number, random: Random): MuseumTask {
  const { rope, from } = ROPES[kind];
  const queue: ThingId[] = [];
  for (const id of shuffle<ThingId>(random, from))
    if (queue.length < count && !queue.some((one) => pieceOf(rope, one) === pieceOf(rope, id)))
      queue.push(id);
  return { kind: 'rope', rope, queue };
}

/** Of the things that are left exactly one is newer than the one and older than the other. */
function betweenHall(things: number, apart: number, random: Random): MuseumTask {
  const row = rowOf('all', things + 2, apart, random);
  // Something too old and something too new are always there as well.
  const n = 2 + Math.floor(random() * (row.length - 4));
  const [after, before] = [row[n - 1]!, row[n + 1]!];
  const left = row.filter((id) => id !== after && id !== before);
  return { kind: 'between', after, before, things: shuffle(random, left) };
}

/** What fits into a chest, from the oldest to the newest. */
export const CHEST: readonly ThingId[] = ['telescope', 'camera', 'phone', 'bulb', 'gramophone', 'teddy', 'slate', 'radio', 'tv', 'cassette', 'computer', 'mobile', 'handheld', 'robot', 'smartphone']; // prettier-ignore
const olderFor = (id: ThingId) => CHEST.filter((one) => ageOf(one) >= ageOf(id) + 10);
function chestHall(count: number, random: Random): MuseumTask {
  const kids = shuffle(random, KID_YEARS);
  /** For every child what can be the newest thing in its chest, with two older ones to go with it. */
  const mine = kids.map((kid) =>
    shuffle(
      random,
      CHEST.filter((id) => firstKid(id) === kid && olderFor(id).length > 1),
    ),
  );
  // One for every child, and after that a second one for somebody.
  const queue = [...mine.map(([id]) => id!), ...mine.flatMap(([, id]) => (id ? [id] : []))].slice(0, count); // prettier-ignore
  return {
    kind: 'chest',
    queue,
    chests: queue.map((id) => {
      const others = shuffle(
        random,
        CHEST.filter((one) => ageOf(one) >= ageOf(id) + 10),
      );
      return shuffle(random, [id, ...others.slice(0, 2)]);
    }),
  };
}

type Rules = Omit<Stage, 'stage' | 'group' | 'example'>;
const stage = (film: FilmKind, halls: Stage['halls']): Rules => ({ film, halls });
const times = <T>(count: number, make: (n: number) => T): T[] => Array.from({ length: count }, (_, n) => make(n)); // prettier-ignore

/** What there is to do, by the number in the id. */
const STAGES: readonly Rules[] = [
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
      gapHall('all', 2, 2, 1.3, r),
      oddHall(who, 4, NOT_YET, 1, r),
      digHall(4, 1, 2, r),
      betweenHall(5, 1.3, r),
      chestHall(1, r),
      sortHall('all', 6, 1.3, 3, r),
    ];
  }),
  stage('parade', (r) => [paradeHall('easy', 4, 2, 'old', r), paradeHall('all', 4, 2, 'new', r)]),
  stage('job', jobHalls),
  stage('dig', (r) => [digHall(3, 0, 2, r), digHall(4, 1, 2, r), digHall(4, 2, 3, r)]),
  stage('rope', (r) => [
    ropeHall('thousands', 3, r),
    ropeHall('hundreds', 3, r),
    ropeHall('tens', 2, r),
  ]),
  stage('between', (r) => [4, 4, 5, 5, 5].map((many, n) => betweenHall(many, n < 2 ? 1.5 : 1.3, r))), // prettier-ignore
  stage('chest', (r) => [chestHall(6, r)]),
];
/** Every level in the order of the row. */
export const museumStages: readonly Stage[] = stagesFrom<Stage>(
  museumLevels,
  STAGES.map((one, n) => ({ ...one, stage: n + 1 })),
);

export const museumStage = (id: string | null | undefined): Stage | undefined =>
  museumStages.find(({ stage: n }) => id === `museum-${n}`);

/** How many answers a hall wants. */
export function stepsOf(task: MuseumTask): number {
  if ('queue' in task) return task.queue.length;
  // The last one of a parade is left over.
  return task.kind === 'odd'
    ? task.odd.length
    : task.kind === 'parade'
      ? task.things.length - 1
      : 1;
}
/** A row with a mistake in it, where one is wanted. */
export const isMuddled = (task: MuseumTask): boolean => task.kind !== 'sort' || !inOrder(task.row);
