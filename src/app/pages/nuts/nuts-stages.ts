import { stagesFrom } from '../../core/level-cards';
import type { MessageKey } from '../../core/messages';
import { pick, type Random, randomInt, shuffle } from '../../core/random';
import { nutsLevels } from './nuts-cards';
import {
  type Part,
  type PartId,
  type Parts,
  placeAt,
  placesIn,
  type Roll,
  rollAll,
  sharesOf,
  turnings,
  type Way,
  waysTo,
} from './nuts-machine';

export type NutKind = 'hazel' | 'walnut' | 'acorn';
export const NUT_KINDS: readonly NutKind[] = ['hazel', 'walnut', 'acorn'];
/**
 * catch: stand where the golden nut comes down. count: stand where so many of them come down.
 * lead: one nut, one basket. fix: the same, with a machine in which boards stand the wrong way.
 * sort: every kind into its own basket. order: the machine is done, and the nuts are put in a row.
 * share: so many into every basket. many: let so many nuts go that one basket gets its number.
 */
export type TaskKind = 'catch' | 'count' | 'lead' | 'fix' | 'sort' | 'order' | 'share' | 'many';
export type Tray = Readonly<Record<PartId, number>>;
export const EMPTY_TRAY: Tray = {
  board: 0,
  cross: 0,
  switch: 0,
  twin: 0,
  mushroom: 0,
  owl: 0,
};

export interface NutTask {
  readonly kind: TaskKind;
  readonly rows: number;
  /** The machine as it is found. What stands in it is screwed on. */
  readonly parts: Parts;
  /** What there is to build with. */
  readonly tray: Tray;
  /** What rolls. order: in the row that works. many: as many as there are. */
  readonly nuts: readonly NutKind[];
  /** catch: the golden one of them. */
  readonly gold: number;
  /** count: so many. */
  readonly want: number;
  /** fix: so many boards can be turned over. */
  readonly turns: number;
  /** lead, fix, sort, order: the kind every basket is for. */
  readonly baskets: readonly (NutKind | null)[];
  /** share, many: how many every basket is for. */
  readonly shares: readonly (number | null)[];
  /** The machine goes on just as the last nut left it. */
  readonly stays: boolean;
}
/** The films: how a kind of level is played. */
export type NutFilm = TaskKind | 'cross' | 'mushroom' | 'owl' | 'switch' | 'twins';
type Kinded = Pick<NutTask, 'kind'>;
/** The child changes the machine. */
export const builds = ({ kind }: Kinded): boolean =>
  kind === 'lead' || kind === 'fix' || kind === 'sort' || kind === 'share';
/** The child puts the nuts on the branch. */
export const lines = ({ kind }: Kinded): boolean => kind === 'order' || kind === 'many';
/** The child sends the squirrel to where they will come out. */
export const watches = ({ kind }: Kinded): boolean => kind === 'catch' || kind === 'count';

export interface NutStage {
  /** The number in the level's id, which it keeps wherever it stands in the row. */
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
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
  readonly mushrooms: readonly [number, number];
  /** Two of the switches hang on one rope. */
  readonly twins: boolean;
  /** So many owls sleep beside the way. */
  readonly owls: readonly [number, number];
  /** fix: so many boards stand the wrong way, for every task. */
  readonly turns: readonly number[];
  /** So many parts to put in; the others stand there already. */
  readonly open: readonly [number, number];
  /** So many different baskets. */
  readonly ends: readonly [number, number];
  /** Seconds for one task on the normal pace. */
  readonly seconds: number;
}
const NONE = [0, 0] as const;
type Rules = Omit<NutStage, 'group' | 'example'>;
const stage = (
  id: number,
  kind: TaskKind,
  rows: number,
  tasks: number,
  seconds: number,
  more: Partial<Omit<Rules, 'stage' | 'kind' | 'rows' | 'tasks' | 'seconds'>> = {},
): Rules => ({
  stage: id,
  kind,
  film: kind,
  rows,
  tasks,
  seconds,
  row: 1,
  nuts: 1,
  switches: NONE,
  crosses: NONE,
  mushrooms: NONE,
  twins: false,
  owls: NONE,
  turns: [],
  open: NONE,
  ends: [1, 1] as const,
  ...more,
});

const RULES: readonly Rules[] = [
  // Follow the nut with a finger.
  stage(1, 'catch', 3, 5, 14),
  stage(2, 'catch', 5, 5, 20, { film: 'cross', crosses: [1, 2] }),
  stage(15, 'catch', 4, 5, 22, { film: 'mushroom', mushrooms: [1, 2], crosses: [0, 1] }),
  // Build a way for one nut.
  stage(3, 'lead', 3, 4, 30, { open: [2, 2] }),
  stage(4, 'lead', 4, 4, 45, { open: [2, 3] }),
  stage(16, 'lead', 4, 4, 55, { film: 'owl', open: [4, 4], owls: [2, 3] }),
  stage(5, 'lead', 5, 4, 60, { open: [2, 3], crosses: [1, 2] }),
  // Everything stands there, but one board or two stand the wrong way.
  stage(17, 'fix', 5, 5, 50, { turns: [1, 1, 1, 2, 2], crosses: [0, 1] }),
  // A switch tips over with every nut.
  stage(6, 'catch', 3, 6, 16, { film: 'switch', row: 3, switches: [1, 1] }),
  stage(7, 'catch', 3, 8, 20, { film: 'switch', row: 4, switches: [2, 3] }),
  stage(18, 'catch', 4, 8, 25, { film: 'twins', row: 4, switches: [1, 1], twins: true }),
  stage(8, 'catch', 4, 4, 35, { film: 'switch', nuts: 5, switches: [2, 3], crosses: [0, 1] }),
  // Every kind into its basket.
  stage(9, 'sort', 3, 3, 70, { nuts: 4, switches: [1, 1], open: [2, 3], ends: [2, 2] }),
  stage(10, 'sort', 3, 3, 90, { nuts: 4, switches: [2, 2], open: [3, 4], ends: [3, 3] }),
  stage(19, 'order', 3, 4, 60, { nuts: 5, switches: [2, 3], ends: [3, 3] }),
  stage(11, 'sort', 4, 3, 120, {
    nuts: 6,
    switches: [2, 2],
    crosses: [1, 1],
    open: [3, 4],
    ends: [2, 3],
  }),
  // Halves of halves.
  stage(12, 'count', 3, 4, 45, { nuts: 8, switches: [2, 4], ends: [3, 4] }),
  stage(13, 'share', 3, 3, 90, { nuts: 8, switches: [2, 3], open: [4, 6], ends: [2, 4] }),
  stage(20, 'many', 3, 4, 50, { nuts: 8, switches: [2, 3], ends: [3, 4] }),
  stage(14, 'share', 4, 3, 130, { nuts: 8, switches: [3, 4], open: [5, 7], ends: [3, 4] }),
];
export const nutStages = stagesFrom<NutStage>(nutsLevels, RULES);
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
function anyMachine(level: NutStage, random: Random): Parts {
  const { rows, switches, crosses, mushrooms, twins } = level;
  const size = placesIn(rows);
  // Nothing crosses or bounces at the very top, where every nut comes from the same side.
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
  put('mushroom', several(mushrooms));
  if (twins) {
    // Side by side in one row, so that a nut never meets both of them.
    const row = randomInt(random, 1, rows - 2);
    const n = randomInt(random, 0, row - 1);
    for (const at of [n, n + 1]) made[placeAt(row, at)] = { id: 'twin', way: way(random) };
  }
  return made;
}
const countOf = (parts: Parts, places: ReadonlySet<number>, id: PartId) =>
  [...places].filter((place) => parts[place]?.id === id).length;
const BLANK = {
  tray: EMPTY_TRAY,
  gold: 0,
  want: 0,
  turns: 0,
  baskets: [],
  shares: [],
  stays: false,
} as const;

/** Does the rope matter: would the nuts come out elsewhere if each twin tipped alone? */
function roped(rows: number, parts: Parts, rolls: readonly Roll[]): boolean {
  const apart = parts.map((part) =>
    part?.id === 'twin' ? ({ ...part, id: 'switch' } as Part) : part,
  );
  const alone = rollAll(rows, apart, rolls.length).rolls;
  return rolls.some(({ lands }, k) => lands !== alone[k]!.lands);
}
/** A basket that so many turned boards lead to, and fewer do not. */
function askTurns(rows: number, parts: Parts, turns: number, not: number | null): number | null {
  const count = (many: number) => {
    const by = Array.from({ length: rows + 1 }, () => 0);
    for (const { lands } of turnings(rows, parts, many)) by[lands]!++;
    return by;
  };
  const fewer = Array.from({ length: turns }, (_, many) => count(many));
  const good = count(turns).flatMap((n, lands) =>
    n > 0 && n <= turns + 1 && lands !== not && fewer.every((by) => !by[lands]) ? [lands] : [],
  );
  return good[0] ?? null;
}
/** How many of all the nuts one basket should get: never as many as when they all roll. */
function askMany(
  rolls: readonly Roll[],
  shares: readonly number[],
): { readonly lands: number; readonly want: number } | null {
  let best: { readonly lands: number; readonly want: number; readonly nuts: number } | null = null;
  shares.forEach((all, lands) => {
    for (let want = 1; want < all; want++) {
      const nuts =
        rolls.findIndex(
          (_, k) => sharesOf(shares.length - 1, rolls.slice(0, k + 1))[lands] === want,
        ) + 1;
      // The basket that takes some thinking: more nuts are needed than it says.
      if (nuts > want + 1 && (!best || nuts > best.nuts)) best = { lands, want, nuts };
    }
  });
  return best;
}
/** One task of a level, the `at`th of its round. `not` is where the last one ended, which would be a dull answer again. */
export function openTask(
  level: NutStage,
  random: Random,
  not: number | null = null,
  at = 0,
): NutTask {
  const { kind, rows, nuts: many, switches, crosses, mushrooms, ends, open, owls, twins } = level;
  for (let tries = 0; ; tries++) {
    const parts = anyMachine(level, random);
    const { rolls } = rollAll(rows, parts, many * level.row);
    const places = passed(rolls);
    const relaxed = tries > 3000;
    if (!relaxed) {
      if (!within(countOf(parts, places, 'switch'), switches)) continue;
      if (!within(countOf(parts, places, 'cross'), crosses)) continue;
      if (!within(countOf(parts, places, 'mushroom'), mushrooms)) continue;
      if (twins && !roped(rows, parts, rolls)) continue;
    }
    const nuts = Array.from({ length: many }, () => pick(random, NUT_KINDS));
    const shares = sharesOf(rows, rolls);
    const landed = shares.filter(Boolean).length;
    if (kind === 'catch') {
      const gold = many === 1 ? 0 : between(random, [2, many - 1]);
      if (rolls[gold]!.lands === not && !relaxed) continue;
      return { ...BLANK, kind, rows, parts, nuts, gold };
    }
    if (kind === 'fix') {
      const turns = level.turns[at % level.turns.length]!;
      const lands = askTurns(rows, parts, turns, not);
      if (lands === null) continue;
      const [nut] = nuts as [NutKind];
      const baskets = shares.map((_, n) => (n === lands ? nut : null));
      return { ...BLANK, kind, rows, parts, nuts, turns, baskets };
    }
    if (!within(landed, ends) && !relaxed) continue;
    if (kind === 'many') {
      const asked = askMany(rolls, shares);
      if (!asked) continue;
      const only = shares.map((_, n) => (n === asked.lands ? asked.want : null));
      const same = nuts.map(() => nuts[0]!);
      return { ...BLANK, kind, rows, parts, nuts: same, want: asked.want, shares: only };
    }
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
    if (owls[1]) {
      const beside = left.flatMap((_, place) => (places.has(place) ? [] : [place]));
      const asleep = new Set(shuffle(random, beside).slice(0, between(random, owls)));
      const [good, all] = [asleep, new Set<number>()].map((on) =>
        waysTo(rows, on, rolls[0]!.lands!),
      );
      // Without them there would be several ways, and with them there are hardly any.
      if (good! > 2 || all! < 4) continue;
      for (const place of asleep) left[place] = { id: 'owl', way: 1 };
    }
    const made = { ...BLANK, rows, parts: left, tray };
    if (kind === 'share') return { ...made, kind, nuts, shares: shares.map((n) => (n ? n : null)) };
    // Every place that gets something gets a kind of its own.
    const kinds = shuffle(random, NUT_KINDS);
    let k = 0;
    const baskets = shares.map((n) => (n ? kinds[k++ % kinds.length]! : null));
    const sorted = rolls.map(({ lands }) => baskets[lands!]!);
    if (kind === 'order') return { ...BLANK, kind, rows, parts, nuts: sorted, baskets };
    if (kind === 'sort' && new Set(sorted).size < 2) continue;
    return { ...made, kind, nuts: sorted, baskets };
  }
}

/** What there is to do in a round. */
export function openRound(level: NutStage, random: Random): readonly NutTask[] {
  const tasks: NutTask[] = [];
  let last: number | null = null;
  while (tasks.length < level.tasks) {
    const task = openTask(level, random, last, tasks.length);
    const { rolls } = rollAll(task.rows, task.parts, task.nuts.length * level.row);
    for (let k = 0; k < level.row; k++) tasks.push(k ? { ...task, stays: true } : task);
    last =
      task.kind === 'count'
        ? sharesOf(task.rows, rolls).indexOf(task.want)
        : task.kind === 'lead' || task.kind === 'fix'
          ? task.baskets.findIndex(Boolean)
          : (rolls[task.gold]?.lands ?? null);
  }
  return tasks;
}
