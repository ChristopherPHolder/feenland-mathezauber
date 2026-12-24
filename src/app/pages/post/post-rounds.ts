import type { Letter, PostStage } from './post-letters';

/** Seconds until the rain is there, once a letter waits. */
export const POST_PACES = [
  { id: 'off', label: 'paceOff', base: 0 },
  { id: 'relaxed', label: 'paceRelaxed', base: 80 },
  { id: 'normal', label: 'paceNormal', base: 50 },
  { id: 'fast', label: 'paceFast', base: 32 },
] as const;
export type PostPace = (typeof POST_PACES)[number]['id'];

export function parsePostPace(value: unknown): PostPace {
  return POST_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}

/** Finding a house on the plan is quick; a route laid from nothing takes its time. */
const EFFORT: Readonly<Record<Letter['mode'], number>> = {
  lay: 1,
  gaps: 0.7,
  mend: 1,
  where: 0.8,
  plan: 0.5,
  spot: 0.5,
};

/** Seconds a letter has before the rain: more for a long way and for the loop card. */
export function rainSeconds(
  pace: PostPace,
  { mode, best, loop }: Pick<Letter, 'mode' | 'best' | 'loop'>,
): number {
  const base = POST_PACES.find((item) => item.id === pace)?.base ?? 0;
  const long = Math.max(0, best - 4) * 0.08;
  return Math.round(base * EFFORT[mode] * (1 + long + (loop ? 0.35 : 0)));
}

/** Three letters delivered first try in a row: a tailwind, and points double. */
export const TAILWIND_STREAK = 3;

export const POINTS = { letter: 10, firstTry: 10, inTime: 15, short: 10 } as const;

export interface Delivery {
  readonly firstTry: boolean;
  readonly inTime: boolean;
  /** Laid with the fewest cards there are. */
  readonly shortest: boolean;
  readonly tailwind: boolean;
  /** The big letter at the end of the round. */
  readonly express: boolean;
}

/** Points for a letter: tailwind and express double it, not the bonus for time or a short way. */
export function letterPoints(one: Delivery): number {
  const letter =
    (POINTS.letter + (one.firstTry ? POINTS.firstTry : 0)) *
    (one.express ? 2 : 1) *
    (one.tailwind ? 2 : 1);
  return letter + (one.inTime ? POINTS.inTime : 0) + (one.shortest ? POINTS.short : 0);
}

/**
 * Three stars when four of five letters came home first try, two for half of them. `total` is
 * the round's own letters; a second chance won stands in for the letter it came back for.
 */
export function roundStars(firstTries: number, total: number): 1 | 2 | 3 {
  return firstTries >= total * 0.8 ? 3 : firstTries >= total / 2 ? 2 : 1;
}

export function isMastered(stage: PostStage, stars: number): boolean {
  return stars >= stage.masteryStars;
}
