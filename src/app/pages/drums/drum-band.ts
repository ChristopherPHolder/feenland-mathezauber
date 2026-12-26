import { DRUM_ORDER } from './drum-levels';

/**
 * The forest band's extras: friends who join the band for good as the child finishes levels,
 * and then play along in every level's song. Unlocks only ever add; nothing is locked away.
 * The five core musicians still come and go with the streak inside a round.
 */
export const BAND_EXTRAS = [
  { id: 'cricket', levels: 1 },
  { id: 'snail', levels: 3 },
  { id: 'woodpecker', levels: 5 },
  { id: 'squirrel', levels: 7 },
  { id: 'fireflies', levels: 9 },
  { id: 'owl', levels: 12 },
  { id: 'hare', levels: 16 },
  { id: 'mole', levels: DRUM_ORDER.length },
] as const;

export type BandExtra = (typeof BAND_EXTRAS)[number]['id'];
export const EXTRA_IDS: readonly BandExtra[] = BAND_EXTRAS.map((extra) => extra.id);

const LEVEL = /^drums-([1-9]\d*)$/;

/** How many different drums levels appear in a list of completed level ids. */
export function finishedLevels(completed: readonly string[] | undefined): number {
  const finished = new Set<number>();
  for (const id of completed ?? []) {
    const match = LEVEL.exec(id);
    if (match && DRUM_ORDER.includes(Number(match[1]))) finished.add(Number(match[1]));
  }
  return finished.size;
}

/** How many extras have joined after `finished` levels: they join in order. */
export function extrasJoined(finished: number): number {
  return BAND_EXTRAS.filter((extra) => finished >= extra.levels).length;
}

/** The next extra to join and how many more levels it needs, or null once all have joined. */
export function nextExtra(finished: number): { id: BandExtra; more: number } | null {
  const next = BAND_EXTRAS.find((extra) => finished < extra.levels);
  return next ? { id: next.id, more: next.levels - finished } : null;
}

/** The extras who joined between two counts of finished levels, for the finish card. */
export function newlyJoined(before: number, after: number): readonly BandExtra[] {
  return BAND_EXTRAS.filter((extra) => before < extra.levels && after >= extra.levels).map(
    (extra) => extra.id,
  );
}

/**
 * How much of the picture's foot the band gets: 0 on wide boards, where it stands in the corner,
 * to 1 on upright ones, where it is a stage along the whole foot and Pom's path moves up.
 */
export function bandStage(aspect: number): number {
  return Math.min(1, Math.max(0, (1.5 - aspect) / 0.35));
}
