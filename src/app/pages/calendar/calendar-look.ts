import { type Month, type Season, seasonOf } from './calendar-dates';
import type { Thing } from './calendar-scores';

/** The colours the flat scene and the 3D world share. */

/** Monday to Sunday: always beside the day's name, never instead of it. */
export const WEEKDAY_COLORS = [
  '#4f86d9',
  '#e8812e',
  '#3f9d62',
  '#8a63c9',
  '#d9a514',
  '#2a9aa8',
  '#d8433b',
] as const;

/** The same seven, deep enough to carry white letters, also under the lights of the 3D page. */
export const HEAD_COLORS = [
  '#2e599d',
  '#91430b',
  '#23663a',
  '#634397',
  '#785408',
  '#14626c',
  '#9e2b26',
] as const;

/** A column whose weekday is gone. */
export const NO_HEAD = '#5d6582';

/** A picture for each season: on its card, and on a page that has lost its name. */
export const SEASON_THINGS: Readonly<Record<Season, Thing>> = {
  spring: { month: 3, nr: 0 },
  summer: { month: 6, nr: 2 },
  autumn: { month: 11, nr: 1 },
  winter: { month: 12, nr: 0 },
};

export interface SeasonLook {
  readonly sky: readonly [string, string];
  readonly ground: string;
  readonly hill: string;
  /** Three tones a page's doors take turns in. */
  readonly doors: readonly [string, string, string];
  readonly wall: string;
  readonly frame: string;
  /** What covers a number that has gone. */
  readonly puff: string;
}
export const SEASON_LOOKS: Readonly<Record<Season, SeasonLook>> = {
  spring: {
    sky: ['#a9dcf7', '#e4f6e4'],
    ground: '#8fd06a',
    hill: '#74bd62',
    doors: ['#f7a9c0', '#a8dba0', '#fbe08a'],
    wall: '#fff3e2',
    frame: '#b0703c',
    puff: '#ffffff',
  },
  summer: {
    sky: ['#7fccf5', '#fff0c0'],
    ground: '#a6d455',
    hill: '#7fbf4d',
    doors: ['#ffc95c', '#8fd3ee', '#f79a7e'],
    wall: '#fff6dc',
    frame: '#b0703c',
    puff: '#ffffff',
  },
  autumn: {
    sky: ['#f3cf9c', '#fdebc9'],
    ground: '#c9b04a',
    hill: '#c98a3a',
    doors: ['#f0a060', '#e8c65a', '#d98a72'],
    wall: '#fdeed3',
    frame: '#8f5a30',
    puff: '#fff8ec',
  },
  winter: {
    sky: ['#a9c8ea', '#eaf3fb'],
    ground: '#f2f8ff',
    hill: '#cfe0f2',
    doors: ['#9cc4ee', '#f0a6ac', '#b8dfd2'],
    wall: '#f3f1ea',
    frame: '#8a5a3c',
    puff: '#ffffff',
  },
};
/** What the wheel and the house stand in: a mild day that belongs to no season. */
export const MILD: SeasonLook = {
  ...SEASON_LOOKS.spring,
  sky: ['#9fd8f5', '#eef7e6'],
  doors: ['#8fc3ea', '#f3b183', '#a9d59a'],
};
export const lookOf = (month: Month | null): SeasonLook =>
  month === null ? MILD : SEASON_LOOKS[seasonOf(month)];

/** Which of the three tones a door has: neighbours never share one. */
export const toneOf = (column: number, row: number) => (column + row * 2) % 3;

export const INK = '#26315c';
