import type { Random } from '../random';
import type { AdventureLevel } from './level-years';

/**
 * Why a stop was picked: something the child can already do, something new, another go at a
 * level that is not at three stars yet, sums that are on their way to gold (the facts that are
 * due, core/facts), a level a grown-up picked (`Picks`), or a surprise when there is none of those.
 */
export type StopKind = 'warmup' | 'new' | 'again' | 'tricky' | 'picked' | 'surprise';

export interface PlannedStop {
  readonly levelId: string;
  readonly kind: StopKind;
}

export interface PlanInput {
  readonly levels: readonly AdventureLevel[];
  /** Best stars per level; a level that is missing was never finished. */
  readonly stars: Readonly<Record<string, number>>;
  /** Finished levels, since old saves have some without stars. */
  readonly completed: ReadonlySet<string>;
  /** The school year the child's age suggests (`ageYear`). */
  readonly start: number;
  /** Games of the last adventures, newest first: they rest for a while. */
  readonly recent: readonly string[];
  /** A level that brings several due facts back; it takes the place of "again". */
  readonly tricky?: string;
  readonly random: Random;
}

/** A new level may be this much harder than where the child is now. */
export const STRETCH = 0.7;
/** What a game costs for having been in the last adventure; it fades with every one since. */
const REST = 0.9;

/**
 * Where the child is, in school years: the age says where to start, and the hardest things
 * they already do well move it on. One lucky level moves nothing: it takes three.
 */
export function childYear(input: Pick<PlanInput, 'levels' | 'stars' | 'start'>): number {
  const done = input.levels
    .filter((level) => (input.stars[level.id] ?? 0) >= 2)
    .map((level) => level.year)
    .sort((a, b) => b - a);
  return Math.max(input.start, done[2] ?? 0);
}

/** Three stops in three different games. Pure: the same input gives the same day. */
export function planAdventure(input: PlanInput): readonly PlannedStop[] {
  const { levels, stars, completed, recent, random } = input;
  const year = childYear(input);
  const used = new Set<string>();
  const rested = (game: string) => {
    const ago = recent.indexOf(game);
    return ago < 0 ? 0 : REST * Math.max(0, 1 - Math.floor(ago / 3) / 4);
  };
  const best = (
    from: readonly AdventureLevel[],
    cost: (level: AdventureLevel) => number,
  ): AdventureLevel | undefined => {
    let pick: AdventureLevel | undefined;
    let least = Infinity;
    for (const level of from) {
      if (used.has(level.game)) continue;
      const price = cost(level) + rested(level.game) + random() * 0.35;
      if (price < least) {
        least = price;
        pick = level;
      }
    }
    return pick;
  };
  const played = (level: AdventureLevel) => completed.has(level.id) || level.id in stars;
  const fresh = levels.filter((level) => !played(level));
  /** The step a child would take next in each game: nothing below where they already are. */
  const steps = nextSteps(levels, played, year);
  const far = (level: AdventureLevel, aim: number) =>
    Math.abs(level.year - aim) + (level.year > year + STRETCH ? 4 : 0);

  const take = (kind: StopKind, level: AdventureLevel | undefined): PlannedStop | undefined => {
    if (!level) return undefined;
    used.add(level.game);
    return { levelId: level.id, kind };
  };
  const surprise = () =>
    take(
      'surprise',
      best(steps, (level) => far(level, year)),
    ) ??
    take(
      'surprise',
      best(levels, (level) => far(level, year)),
    );

  // Not two days running in the same game, however many facts wait there.
  const tricky = take(
    'tricky',
    levels.find((level) => level.id === input.tricky && !recent.slice(0, 3).includes(level.game)),
  );
  // The new level is chosen next, since it has the fewest good places; it is
  // played second.
  const next =
    take(
      'new',
      best(steps, (level) => far(level, year + 0.15)),
    ) ??
    take(
      'new',
      best(fresh, (level) => far(level, year)),
    );
  const again =
    tricky ??
    take(
      'again',
      best(
        levels.filter((level) => (stars[level.id] ?? 3) < 3),
        (level) => (stars[level.id] ?? 0) * 0.3,
      ),
    );
  const warmup =
    take(
      'warmup',
      best(
        levels.filter((level) => (stars[level.id] ?? 0) === 3),
        // Not the very first things they ever did, if there is a choice.
        (level) => Math.abs(level.year - (year - 0.4)) * 0.5,
      ),
    ) ??
    take(
      'warmup',
      best(fresh, (level) => far(level, year - 0.4)),
    );
  return [warmup ?? surprise(), next ?? surprise(), again ?? surprise()].filter(
    (stop) => stop !== undefined,
  );
}

/**
 * Gives a grown-up's picks the open places after the first stop, so a day is never only what
 * somebody else chose. Two different games if the picks allow it. A stop that is done stays.
 */
export function placePicks<Stop extends PlannedStop>(
  stops: readonly Stop[],
  picks: readonly string[],
  gameOf: (levelId: string) => string | undefined,
  isDone: (stop: Stop) => boolean,
  toStop: (planned: PlannedStop) => Stop,
): readonly Stop[] {
  const waiting = picks.filter((id) => !stops.some((stop) => stop.levelId === id));
  const placed = [...stops];
  placed.forEach((stop, index) => {
    if (!index || !waiting.length || isDone(stop) || stop.kind === 'picked') return;
    const others = placed.filter((other) => other !== stop).map(({ levelId }) => gameOf(levelId));
    const other = waiting.findIndex((id) => !others.includes(gameOf(id)));
    const [levelId] = waiting.splice(Math.max(0, other), 1);
    placed[index] = toStop({ levelId: levelId!, kind: 'picked' });
  });
  return placed;
}

/** For each game, the first unplayed level that is not below where the child is. */
export function nextSteps(
  levels: readonly AdventureLevel[],
  played: (level: AdventureLevel) => boolean,
  year: number,
): readonly AdventureLevel[] {
  const steps = new Map<string, AdventureLevel>();
  for (const level of levels) {
    if (played(level)) continue;
    const step = steps.get(level.game);
    // Too easy so far: a later level of the same game is closer to the child.
    if (!step || (step.year < year - 0.5 && level.year <= year + STRETCH / 2))
      steps.set(level.game, level);
  }
  return [...steps.values()];
}
