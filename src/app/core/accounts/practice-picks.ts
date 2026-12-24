/**
 * "Practise this week" (issue #637): the levels a grown-up picked for a child. The Worker writes
 * them as one of the child's synced saves, so they reach every device like the rest of the
 * progress; the app only reads them. Plain TypeScript: the Worker imports this file too.
 */
export const PICKS_KEY = 'feenland.picks.v1';
/** Up to this many at a time for one child, from one group. */
export const MAX_PICKS = 6;
/** After this long a pick quietly disappears, played or not. */
export const PICK_MS = 7 * 24 * 3600_000;

export interface PracticePick {
  readonly level: string;
  /** The group whose grown-up picked it: a family and a class keep their own picks. */
  readonly by: string;
  /** When it was picked, epoch milliseconds. */
  readonly at: number;
}

export const PICK_LEVEL = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/;

/** The picks in a save, oldest first; anything that is not a pick is dropped. */
export function parsePicks(stored: unknown): readonly PracticePick[] {
  if (!stored || typeof stored !== 'object') return [];
  const { version, picks } = stored as Record<string, unknown>;
  if (version !== 1 || !Array.isArray(picks)) return [];
  return picks
    .flatMap((pick: unknown): PracticePick[] => {
      if (!pick || typeof pick !== 'object') return [];
      const { level, by, at } = pick as Record<string, unknown>;
      return typeof level === 'string' &&
        PICK_LEVEL.test(level) &&
        typeof by === 'string' &&
        typeof at === 'number'
        ? [{ level, by, at }]
        : [];
    })
    .sort((a, b) => a.at - b.at);
}

export function parsePicksText(text: string | null): readonly PracticePick[] {
  try {
    return parsePicks(JSON.parse(text ?? 'null'));
  } catch {
    return [];
  }
}

export const isActive = (pick: PracticePick, now: number) => pick.at + PICK_MS > now;

/**
 * The save after one group chose these levels: other groups' picks stay, and a level that was
 * picked already keeps its day. Picks whose week is over go.
 */
export function changePicks(
  picks: readonly PracticePick[],
  by: string,
  levels: readonly string[],
  now: number,
): readonly PracticePick[] {
  const active = picks.filter((pick) => isActive(pick, now));
  return [
    ...active.filter((pick) => pick.by !== by),
    ...levels.map(
      (level) =>
        active.find((pick) => pick.by === by && pick.level === level) ?? { level, by, at: now },
    ),
  ];
}
