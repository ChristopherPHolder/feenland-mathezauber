import {
  type Part,
  type PartId,
  type Parts,
  reaches,
  type Roll,
  rollAll,
  sharesOf,
} from './nuts-machine';
import { builds, type NutTask, type Tray } from './nuts-stages';

export interface NutPlay {
  readonly task: NutTask;
  /** The machine as it is now. */
  readonly parts: Parts;
  readonly tray: Tray;
  /** Where the squirrel stands with its basket: the child's answer. */
  readonly spot: number | null;
  /** Nuts that were let go and did not end where they should. */
  readonly misses: number;
}
export const startPlay = (task: NutTask, parts: Parts = task.parts): NutPlay => ({
  task: { ...task, parts },
  parts,
  tray: task.tray,
  spot: null,
  misses: 0,
});

// ---- Building ------------------------------------------------------------------------------------------

/** Screwed on: it was there before the child came. */
export const isFixed = ({ task }: NutPlay, place: number): boolean => task.parts[place] !== null;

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
  if (!builds(play.task) || isFixed(play, place)) return { play, change: 'none' };
  if (!there)
    return hand !== null && play.tray[hand] > 0
      ? { play: lay(play, place, { id: hand, way: -1 }), change: 'put' }
      : { play, change: 'none' };
  if (there.id !== 'cross' && there.way < 0)
    return { play: lay(play, place, { ...there, way: 1 }), change: 'tip' };
  return { play: lay(play, place, null), change: 'take' };
}
/** Lays a part here, or nothing. What was there goes back into the tray. */
export function lay(play: NutPlay, place: number, part: Part | null): NutPlay {
  const there = play.parts[place] ?? null;
  const tray = { ...play.tray };
  if (there) tray[there.id]++;
  if (part) tray[part.id]--;
  return { ...play, tray, parts: play.parts.map((one, n) => (n === place ? part : one)) };
}

// ---- Letting go ----------------------------------------------------------------------------------------

export interface Run {
  readonly rolls: readonly Roll[];
  readonly good: boolean;
  /** For every nut: did it end where it should? */
  readonly each: readonly boolean[];
  /** So many nuts are let go: when one of them goes wrong in a machine of the child, no more come. */
  readonly until: number;
}
/** Lets the nuts go. Afterwards a machine the child builds is as it was; any other stays tipped. */
export function letGo(play: NutPlay): { readonly play: NutPlay; readonly run: Run } {
  const { task, spot } = play;
  const { rolls, parts } = rollAll(task.rows, play.parts, task.nuts.length);
  const judged = judge(task, rolls, spot);
  const wrong = builds(task) ? judged.each.indexOf(false) : -1;
  const run = { rolls, ...judged, until: wrong < 0 ? rolls.length : wrong + 1 };
  return {
    run,
    play: {
      ...play,
      parts: builds(task) ? play.parts : parts,
      misses: play.misses + (run.good ? 0 : 1),
    },
  };
}
function judge(
  { kind, rows, nuts, gold, want, baskets, shares }: NutTask,
  rolls: readonly Roll[],
  spot: number | null,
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
    case 'lead':
    case 'sort': {
      const each = rolls.map(({ lands }, k) => lands !== null && baskets[lands] === nuts[k]);
      return { each, good: each.every(Boolean) };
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
  /** count: so many nuts come by there. */
  readonly numbers: Readonly<Record<number, number>>;
  /** The nut that goes wrong first, and the basket it should go to. */
  readonly nut: number | null;
  readonly basket: number | null;
}
const NO_HELP: Help = { places: [], numbers: {}, nut: null, basket: null };
export function helpFor(play: NutPlay, more: boolean): Help {
  const { task, parts } = play;
  const { kind, rows, nuts, gold, baskets, shares } = task;
  const { rolls } = rollAll(rows, parts, nuts.length);
  if (kind === 'catch') {
    const { steps } = rolls[gold]!;
    // Never the last part: what that one does is for the child to say.
    const shown = more ? rows - 1 : Math.ceil((rows - 1) / 2);
    return { ...NO_HELP, places: steps.slice(0, shown).map(({ place }) => place), nut: gold };
  }
  if (kind === 'count') {
    const numbers: Record<number, number> = {};
    const shown = more ? rows : rows - 1;
    for (const { steps } of rolls)
      for (const { place } of steps.slice(0, shown)) numbers[place] = (numbers[place] ?? 0) + 1;
    return { ...NO_HELP, places: Object.keys(numbers).map(Number), numbers };
  }
  // The first nut that goes wrong, and the first place where it does.
  const { each } = judge(task, rolls, null);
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
/** A build may be tried out once. An answer counts the first time. */
export const freeMisses = (task: Pick<NutTask, 'kind'>): number => (builds(task) ? 1 : 0);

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
