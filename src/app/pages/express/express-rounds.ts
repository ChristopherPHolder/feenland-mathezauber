import { effort } from './express-clues';
import type { ExpressStage, Riddle } from './express-riddles';

/** The station clock: how much time a riddle has until the train should have left. */
export const EXPRESS_PACES = [
  { id: 'off', label: 'paceOff', share: 0 },
  { id: 'relaxed', label: 'paceRelaxed', share: 1.6 },
  { id: 'normal', label: 'paceNormal', share: 1 },
  { id: 'fast', label: 'paceFast', share: 0.65 },
] as const;
export type ExpressPace = (typeof EXPRESS_PACES)[number]['id'];

export function parseExpressPace(value: unknown): ExpressPace {
  return EXPRESS_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}

const SQUARE_SECONDS = { sums: 40, some: 55, signs: 75, middle: 100 } as const;

/** Seconds for a riddle, five at a time: reading every clue, and each step it takes. */
export function clockSeconds(pace: ExpressPace, riddle: Riddle): number {
  const share = EXPRESS_PACES.find((item) => item.id === pace)?.share ?? 0;
  const base =
    riddle.mode === 'square'
      ? SQUARE_SECONDS[riddle.kind as keyof typeof SQUARE_SECONDS]
      : riddle.theme === 'you'
        ? riddle.kind === 'chase'
          ? 50
          : 35
        : (riddle.fib === null ? 12 : 40) + riddle.clues.length * 5 + effort(riddle.deduction) * 6;
  return Math.round((base * share) / 5) * 5;
}

/** Three trains sent off first try in a row: full steam, and points double. */
export const STEAM_STREAK = 3;

export const POINTS = { riddle: 10, firstTry: 10, onTime: 15 } as const;

export interface Departure {
  readonly firstTry: boolean;
  readonly onTime: boolean;
  readonly steam: boolean;
  /** The big riddle at the last stop. */
  readonly big: boolean;
}

/** Points for a train sent off: full steam and the last stop double it, not the bonus for time. */
export function departurePoints(one: Departure): number {
  const riddle =
    (POINTS.riddle + (one.firstTry ? POINTS.firstTry : 0)) *
    (one.big ? 2 : 1) *
    (one.steam ? 2 : 1);
  return riddle + (one.onTime ? POINTS.onTime : 0);
}

/**
 * Three stars when three of four trains left first try, two for half of them. `total` is the
 * journey's own riddles; a second chance won stands in for the riddle it came back for.
 */
export function journeyStars(firstTries: number, total: number): 1 | 2 | 3 {
  return firstTries >= total * 0.75 ? 3 : firstTries >= total / 2 ? 2 : 1;
}

export const isMastered = (stage: ExpressStage, stars: number): boolean =>
  stars >= stage.masteryStars;
