import {
  type Part,
  type PartId,
  type Parts,
  reaches,
  type Roll,
  rollAll,
  sharesOf,
  turned,
} from './nuts-machine';
import { builds, lines, type NutKind, type NutTask, type Tray } from './nuts-stages';

export interface NutPlay {
  readonly task: NutTask;
  /** The machine as it is now. */
  readonly parts: Parts;
  readonly tray: Tray;
  /** The nuts on the branch. In some levels the child puts them there. */
  readonly nuts: readonly NutKind[];
  /** fix: the boards that the child has turned over, the last one at the end. */
  readonly turned: readonly number[];
  /** Where the squirrel stands with its basket: the child's answer. */
  readonly spot: number | null;
  /** Nuts that were let go and did not end where they should. */
  readonly misses: number;
}
export const startPlay = (task: NutTask, parts: Parts = task.parts): NutPlay => ({
  task: { ...task, parts },
  parts,
  tray: task.tray,
  nuts: lines(task) ? [] : task.nuts,
  turned: [],
  spot: null,
  misses: 0,
});

// ---- Building ------------------------------------------------------------------------------------------

/** Screwed on: it was there before the child came. */
export const isFixed = ({ task, turned }: NutPlay, place: number): boolean =>
  task.parts[place] !== null && !turned.includes(place);
/** What every basket is for: a kind, a number, or null where none stands. */
export const basketsOf = ({ kind, rows, baskets, shares }: NutTask) =>
  kind === 'share' || kind === 'many'
    ? shares
    : kind === 'catch' || kind === 'count'
      ? Array.from({ length: rows + 1 }, () => null)
      : baskets;

export type Change = 'put' | 'tip' | 'take' | 'none';
/**
 * A tap on a place. An empty one gets what the hand holds. A part leads to the left first, after
 * another tap to the right, and with the next one it is back in the tray; a crossing goes back at once.
 */
export function touch(
  play: NutPlay,
  place: number,
  hand: PartId | null,
): { readonly play: NutPlay; readonly change: Change } {
  const there = play.parts[place] ?? null;
  if (play.task.kind === 'fix')
    return there?.id === 'board'
      ? { play: turn(play, place), change: play.turned.includes(place) ? 'take' : 'tip' }
      : { play, change: 'none' };
  if (!builds(play.task) || isFixed(play, place)) return { play, change: 'none' };
  if (!there)
    return hand !== null && play.tray[hand] > 0
      ? { play: lay(play, place, { id: hand, way: -1 }), change: 'put' }
      : { play, change: 'none' };
  if (there.id !== 'cross' && there.way < 0)
    return { play: lay(play, place, { ...there, way: 1 }), change: 'tip' };
  return { play: lay(play, place, null), change: 'take' };
}
/** Turns a board over, or back again. When no turn is left, the oldest one goes back. */
function turn(play: NutPlay, place: number): NutPlay {
  const { task, turned: before } = play;
  const now = before.includes(place)
    ? before.filter((one) => one !== place)
    : [...before, place].slice(-task.turns);
  return { ...play, turned: now, parts: now.reduce(turned, task.parts) };
}
/** Lays a part here, or nothing. What was there goes back into the tray. */
export function lay(play: NutPlay, place: number, part: Part | null): NutPlay {
  const there = play.parts[place] ?? null;
  const tray = { ...play.tray };
  if (there) tray[there.id]++;
  if (part) tray[part.id]--;
  return { ...play, tray, parts: play.parts.map((one, n) => (n === place ? part : one)) };
}

// ---- The nuts on the branch ------------------------------------------------------------------------------

/** So many of this kind are still in the bag. */
export const inBag = ({ task, nuts }: NutPlay, kind: NutKind): number => {
  const [all, out] = [task.nuts, nuts].map((some) => some.filter((one) => one === kind).length);
  return all! - out!;
};
/** One more nut at the end of the row, or the last one back into the bag. */
export const lineUp = (play: NutPlay, kind: NutKind): NutPlay =>
  inBag(play, kind) > 0 ? { ...play, nuts: [...play.nuts, kind] } : play;
export const takeBack = (play: NutPlay): NutPlay => ({ ...play, nuts: play.nuts.slice(0, -1) });
/** Everything is in place, so that the nuts can be let go. */
export const isReady = ({ task, tray, nuts, turned, spot }: NutPlay): boolean => {
  switch (task.kind) {
    case 'catch':
    case 'count':
      return spot !== null;
    case 'order':
      return nuts.length === task.nuts.length;
    case 'many':
      return nuts.length > 0;
    case 'fix':
      return turned.length === task.turns;
    default:
      return Object.values(tray).every((left) => !left);
  }
};

// ---- Letting go ----------------------------------------------------------------------------------------

export interface Run {
  readonly rolls: readonly Roll[];
  readonly good: boolean;
  /** For every nut: did it end where it should? */
  readonly each: readonly boolean[];
  /** So many nuts are let go: when one of them goes wrong in a machine of the child, no more come. */
  readonly until: number;
}
/** Lets the nuts go. Afterwards the machine is as it was; only where the squirrel waits for the next nut it stays tipped. */
export function letGo(play: NutPlay): { readonly play: NutPlay; readonly run: Run } {
  const { task } = play;
  const { rolls, parts } = rollAll(task.rows, play.parts, play.nuts.length);
  const judged = judge(play, rolls);
  const wrong = builds(task) || lines(task) ? judged.each.indexOf(false) : -1;
  const run = { rolls, ...judged, until: wrong < 0 ? rolls.length : wrong + 1 };
  return {
    run,
    play: {
      ...play,
      parts: task.kind === 'catch' ? parts : play.parts,
      misses: play.misses + (run.good ? 0 : 1),
    },
  };
}
function judge(
  { task: { kind, rows, gold, want, baskets, shares, nuts: all }, nuts, spot }: NutPlay,
  rolls: readonly Roll[],
): Pick<Run, 'good' | 'each'> {
  const got = sharesOf(rows, rolls);
  switch (kind) {
    case 'catch': {
      const each = rolls.map(({ lands }, k) => k !== gold || lands === spot);
      return { each, good: each[gold]! };
    }
    case 'count':
      return {
        each: rolls.map(() => true),
        good: spot !== null && got[spot] === want,
      };
    case 'many':
      return {
        each: rolls.map(() => true),
        good: got.every((n, at) => shares[at] === null || n === shares[at]),
      };
    case 'lead':
    case 'fix':
    case 'order':
    case 'sort': {
      const each = rolls.map(({ lands }, k) => lands !== null && baskets[lands] === nuts[k]);
      return { each, good: each.length === all.length && each.every(Boolean) };
    }
    case 'share': {
      // What comes on top of a full basket is one too many.
      const each = rolls.map(({ lands }, k) => {
        if (lands === null) return false;
        const before = rolls.slice(0, k + 1).filter((one) => one.lands === lands).length;
        return before <= (shares[lands] ?? 0);
      });
      return { each, good: got.every((n, at) => n === (shares[at] ?? 0)) };
    }
  }
}

// ---- Help ----------------------------------------------------------------------------------------------

/** What the lantern shows: a piece of a way, never where it ends, and never which part to take. */
export interface Help {
  /** Places that light up, one after the other. */
  readonly places: readonly number[];
  /** count, many: so many nuts come by there. */
  readonly numbers: Readonly<Record<number, number>>;
  /** The nut that goes wrong first, and the basket it should go to. */
  readonly nut: number | null;
  readonly basket: number | null;
}
const NO_HELP: Help = { places: [], numbers: {}, nut: null, basket: null };
export function helpFor(play: NutPlay, more: boolean): Help {
  const { task, parts } = play;
  const { kind, rows, gold, baskets, shares } = task;
  const { nuts } = play;
  const { rolls } = rollAll(rows, parts, nuts.length);
  const half = Math.ceil((rows - 1) / 2);
  if (kind === 'catch') {
    const { steps } = rolls[gold]!;
    // Never the last part: what that one does is for the child to say.
    const shown = more ? rows - 1 : half;
    return { ...NO_HELP, places: steps.slice(0, shown).map(({ place }) => place), nut: gold };
  }
  if (kind === 'count' || kind === 'many') {
    const numbers: Record<number, number> = {};
    const shown = more ? rows : rows - 1;
    for (const { steps } of rolls)
      for (const { place } of steps.slice(0, shown)) numbers[place] = (numbers[place] ?? 0) + 1;
    return { ...NO_HELP, places: Object.keys(numbers).map(Number), numbers };
  }
  const { each } = judge(play, rolls);
  if (kind === 'order') {
    // The way of the first nut that is not right or not there yet, without its end.
    const k = each.indexOf(false) < 0 ? nuts.length : each.indexOf(false);
    if (k === task.nuts.length) return NO_HELP;
    const { steps } = rollAll(rows, parts, k + 1).rolls[k]!;
    const places = steps.slice(0, more ? rows - 1 : half).map(({ place }) => place);
    return { ...NO_HELP, places, nut: k };
  }
  if (kind === 'fix') {
    // Where it rolls now. Which board has to turn is for the child to find.
    const { steps } = rolls[0]!;
    const places = steps.slice(0, more ? rows : half).map(({ place }) => place);
    return each[0] ? NO_HELP : { ...NO_HELP, places, nut: 0 };
  }
  // The first nut that goes wrong, and the first place where it does.
  const nut = each.findIndex((good) => !good);
  if (nut < 0) return NO_HELP;
  const goals =
    kind === 'share'
      ? shares.flatMap((n, at) => (n ? [at] : []))
      : baskets.flatMap((one, at) => (one === nuts[nut] ? [at] : []));
  const { steps, lands } = rolls[nut]!;
  const next = steps.map(({ place, way }, k) =>
    way === null ? null : (steps[k + 1]?.place ?? (lands === null ? null : place)),
  );
  const wrong = steps.findIndex(
    ({ way }, k) =>
      way === null ||
      (k + 1 < steps.length && !goals.some((goal) => reaches(rows, next[k]!, goal))),
  );
  const at = steps[wrong < 0 ? steps.length - 1 : wrong]!.place;
  return {
    ...NO_HELP,
    places: [at],
    nut,
    basket: more && kind !== 'share' ? goals[0]! : null,
  };
}

// ---- Points, stars and the wind ------------------------------------------------------------------------

export const SOLVED_POINTS = 15;
export const CLEAN_POINTS = 15;
export const CLOCK_POINTS = 10;
/** What was built or put in a row may be tried out once. An answer counts the first time. */
export const freeMisses = (task: Pick<NutTask, 'kind'>): number =>
  builds(task) || task.kind === 'order' ? 1 : 0;

export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const good = clean.filter(Boolean).length;
  if (good === clean.length) return 3;
  return good * 2 >= clean.length ? 2 : 1;
}

export type NutPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** How much of the usual time there is before the wind lets the nut go. */
export const NUT_PACES = [
  { id: 'off', label: 'paceOff', share: 0 },
  { id: 'relaxed', label: 'paceRelaxed', share: 1.6 },
  { id: 'normal', label: 'paceNormal', share: 1 },
  { id: 'fast', label: 'paceFast', share: 0.65 },
] as const satisfies readonly { id: NutPace; label: string; share: number }[];
export const parseNutPace = (value: unknown): NutPace =>
  NUT_PACES.find(({ id }) => id === value)?.id ?? 'off';
export const clockSeconds = (pace: NutPace, seconds: number): number =>
  Math.round(seconds * NUT_PACES.find(({ id }) => id === pace)!.share);
