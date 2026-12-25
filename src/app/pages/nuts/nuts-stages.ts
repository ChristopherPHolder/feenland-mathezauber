import { pick, type Random, randomInt, shuffle } from '../../core/random';
import {
  type Part,
  type PartId,
  type Parts,
  placesIn,
  type Roll,
  rollAll,
  sharesOf,
  type Way,
} from './nuts-machine';

export type NutKind = 'hazel' | 'walnut' | 'acorn';
export const NUT_KINDS: readonly NutKind[] = ['hazel', 'walnut', 'acorn'];
/**
 * catch: stand where the golden nut comes down. count: stand where so many of them come down.
 * lead: one nut, one basket. sort: every kind into its own basket. share: so many into every basket.
 */
export type TaskKind = 'catch' | 'count' | 'lead' | 'sort' | 'share';
export type Tray = Readonly<Record<PartId, number>>;
export const EMPTY_TRAY: Tray = { board: 0, cross: 0, switch: 0 };

export interface NutTask {
  readonly kind: TaskKind;
  readonly rows: number;
  /** The machine as it is found. What stands in it is screwed on. */
  readonly parts: Parts;
  /** What there is to build with. */
  readonly tray: Tray;
  readonly nuts: readonly NutKind[];
  /** catch: the golden one of them. */
  readonly gold: number;
  /** count: so many. */
  readonly want: number;
  /** lead, sort: the kind every basket is for. */
  readonly baskets: readonly (NutKind | null)[];
  /** share: how many every basket is for. */
  readonly shares: readonly (number | null)[];
  /** The machine goes on just as the last nut left it. */
  readonly stays: boolean;
}
/** The films: how a kind of level is played. */
export type NutFilm = 'catch' | 'cross' | 'lead' | 'switch' | 'sort' | 'count' | 'share';
export const builds = ({ kind }: Pick<NutTask, 'kind'>): boolean =>
  kind === 'lead' || kind === 'sort' || kind === 'share';

export interface NutStage {
  readonly stage: number;
  readonly kind: TaskKind;
  readonly film: NutFilm;
  readonly rows: number;
  readonly tasks: number;
  /** So many tasks in a row on one machine. */
  readonly row: number;
  readonly nuts: number;
  /** So many switches and crossings a nut meets, at least and at most. */
  readonly switches: readonly [number, number];
  readonly crosses: readonly [number, number];
  /** So many parts to put in; the others stand there already. */
  readonly open: readonly [number, number];
  /** So many different baskets. */
  readonly ends: readonly [number, number];
  /** Seconds for one task on the normal pace. */
  readonly seconds: number;
}
const NONE = [0, 0] as const;
const stage = (
  kind: TaskKind,
  rows: number,
  tasks: number,
  seconds: number,
  more: Partial<Omit<NutStage, 'stage' | 'kind' | 'rows' | 'tasks' | 'seconds'>> = {},
) => ({
  kind,
  film: kind as NutFilm,
  rows,
  tasks,
  seconds,
  row: 1,
  nuts: 1,
  switches: NONE,
  crosses: NONE,
  open: NONE,
  ends: [1, 1] as const,
  ...more,
});

export const nutStages: readonly NutStage[] = [
  // Follow the nut with a finger.
  stage('catch', 3, 5, 14),
  stage('catch', 5, 5, 20, { film: 'cross', crosses: [1, 2] }),
  // Build a way for one nut.
  stage('lead', 3, 4, 30, { open: [2, 2] }),
  stage('lead', 4, 4, 45, { open: [2, 3] }),
  stage('lead', 5, 4, 60, { open: [2, 3], crosses: [1, 2] }),
  // A switch tips over with every nut.
  stage('catch', 3, 6, 16, { film: 'switch', row: 3, switches: [1, 1] }),
  stage('catch', 3, 8, 20, { film: 'switch', row: 4, switches: [2, 3] }),
  stage('catch', 4, 4, 35, { film: 'switch', nuts: 5, switches: [2, 3], crosses: [0, 1] }),
  // Every kind into its basket.
  stage('sort', 3, 3, 70, { nuts: 4, switches: [1, 1], open: [2, 3], ends: [2, 2] }),
  stage('sort', 3, 3, 90, { nuts: 4, switches: [2, 2], open: [3, 4], ends: [3, 3] }),
  stage('sort', 4, 3, 120, {
    nuts: 6,
    switches: [2, 2],
    crosses: [1, 1],
    open: [3, 4],
    ends: [2, 3],
  }),
  // Halves of halves.
  stage('count', 3, 4, 45, { nuts: 8, switches: [2, 4], ends: [3, 4] }),
  stage('share', 3, 3, 90, { nuts: 8, switches: [2, 3], open: [4, 6], ends: [2, 4] }),
  stage('share', 4, 3, 130, { nuts: 8, switches: [3, 4], open: [5, 7], ends: [3, 4] }),
].map((one, index) => ({ stage: index + 1, ...one }));
export const nutStage = (id: string | null | undefined): NutStage | undefined =>
  nutStages.find(({ stage }) => id === `nuts-${stage}`);

const within = (n: number, [from, to]: readonly [number, number]) => n >= from && n <= to;
const between = (random: Random, [from, to]: readonly [number, number]) =>
  randomInt(random, from, to);
const way = (random: Random): Way => (random() < 0.5 ? -1 : 1);

/** The places the nuts really pass. */
export const passed = (rolls: readonly Roll[]): ReadonlySet<number> =>
  new Set(rolls.flatMap(({ steps }) => steps.map(({ place }) => place)));

/** Any full machine: mostly boards, and as many of the others as the level may have. */
function anyMachine({ rows, switches, crosses }: NutStage, random: Random): Parts {
  const size = placesIn(rows);
  // Nothing crosses at the very top, where every nut comes from the same side.
  const inside = shuffle(
    random,
    Array.from({ length: size - 1 }, (_, n) => n + 1),
  );
  const several = (at: readonly [number, number]) =>
    at[1] ? between(random, [at[0], at[1] + rows - 2]) : 0;
  const made: Part[] = Array.from({ length: size }, () => ({ id: 'board', way: way(random) }));
  let k = 0;
  const put = (id: PartId, count: number) => {
    for (; count > 0 && k < inside.length; count--) made[inside[k++]!] = { id, way: way(random) };
  };
  let many = several(switches);
  if (many && random() < 0.6) {
    made[0] = { id: 'switch', way: way(random) };
    many--;
  }
  put('switch', many);
  put('cross', several(crosses));
  return made;
}
const countOf = (parts: Parts, places: ReadonlySet<number>, id: PartId) =>
  [...places].filter((place) => parts[place]?.id === id).length;
const BLANK = {
  tray: EMPTY_TRAY,
  gold: 0,
  want: 0,
  baskets: [],
  shares: [],
  stays: false,
} as const;

/** One task of a level. `not` is where the last one ended, which would be a dull answer again. */
export function openTask(level: NutStage, random: Random, not: number | null = null): NutTask {
  const { kind, rows, nuts: many, switches, crosses, ends, open } = level;
  for (let tries = 0; ; tries++) {
    const parts = anyMachine(level, random);
    const { rolls } = rollAll(rows, parts, many * level.row);
    const places = passed(rolls);
    const relaxed = tries > 3000;
    if (!relaxed) {
      if (!within(countOf(parts, places, 'switch'), switches)) continue;
      if (!within(countOf(parts, places, 'cross'), crosses)) continue;
    }
    const nuts = Array.from({ length: many }, () => pick(random, NUT_KINDS));
    const shares = sharesOf(rows, rolls);
    const landed = shares.filter(Boolean).length;
    if (kind === 'catch') {
      const gold = many === 1 ? 0 : between(random, [2, many - 1]);
      if (rolls[gold]!.lands === not && !relaxed) continue;
      return { ...BLANK, kind, rows, parts, nuts, gold };
    }
    if (!within(landed, ends) && !relaxed) continue;
    if (kind === 'count') {
      // Asked for is what only one place gets, and never the easy half.
      const once = shares.filter((n) => n && shares.filter((one) => one === n).length === 1);
      const asked = once.filter((n) => shares.indexOf(n) !== not);
      if (!asked.length && !relaxed) continue;
      return { ...BLANK, kind, rows, parts, nuts, want: pick(random, asked.length ? asked : [4]) };
    }
    if (kind === 'lead' && rolls[0]!.lands === not && !relaxed) continue;
    const used = [...places];
    const take = Math.min(used.length, between(random, open));
    // What has to be thought about goes into the tray first.
    const [first, others] = [
      shuffle(
        random,
        used.filter((place) => parts[place]!.id !== 'board'),
      ),
      shuffle(
        random,
        used.filter((place) => parts[place]!.id === 'board'),
      ),
    ];
    const out = new Set([...first, ...others].slice(0, take));
    const tray = { ...EMPTY_TRAY } as Record<PartId, number>;
    for (const place of out) tray[parts[place]!.id]++;
    const left = parts.map((part, place) => (out.has(place) || !places.has(place) ? null : part));
    const made = { ...BLANK, rows, parts: left, tray };
    if (kind === 'share') return { ...made, kind, nuts, shares: shares.map((n) => (n ? n : null)) };
    // Every place that gets something gets a kind of its own.
    const kinds = shuffle(random, NUT_KINDS);
    let k = 0;
    const baskets = shares.map((n) => (n ? kinds[k++ % kinds.length]! : null));
    const sorted = rolls.map(({ lands }) => baskets[lands!]!);
    if (kind === 'sort' && new Set(sorted).size < 2) continue;
    return { ...made, kind, nuts: sorted, baskets };
  }
}

/** What there is to do in a round. */
export function openRound(level: NutStage, random: Random): readonly NutTask[] {
  const tasks: NutTask[] = [];
  let last: number | null = null;
  while (tasks.length < level.tasks) {
    const task = openTask(level, random, last);
    const { rolls } = rollAll(task.rows, task.parts, task.nuts.length * level.row);
    for (let k = 0; k < level.row; k++) tasks.push(k ? { ...task, stays: true } : task);
    last =
      task.kind === 'count'
        ? sharesOf(task.rows, rolls).indexOf(task.want)
        : task.kind === 'lead'
          ? task.baskets.findIndex(Boolean)
          : (rolls[task.gold]?.lands ?? null);
  }
  return tasks;
}
