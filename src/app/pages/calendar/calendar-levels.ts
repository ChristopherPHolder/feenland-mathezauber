import { levelsFrom } from '../../core/level-cards';

/** The film a level shows on its card and behind "?". */
export type DemoKind =
  | 'near'
  | 'days'
  | 'weeks'
  | 'next'
  | 'nth'
  | 'three'
  | 'long'
  | 'digits'
  | 'row'
  | 'door'
  | 'weekday'
  | 'nthDay'
  | 'every'
  | 'names'
  | 'sleeps'
  | 'over'
  | 'fake'
  | 'lost'
  | 'secret';

/** A level's number, the example on its card and its film. */
type Card = readonly [stage: number, example: string, demo: DemoKind];

/**
 * The levels of the Calendar House in the catalog. Their visitors and what they ask are made in
 * `calendar-tasks.ts`, so the first bundle does not carry them.
 */
export const calendarLevels = levelsFrom(
  'calendar',
  'calendar',
  [
    [
      'calWeek',
      [
        [1, '◀ ● ▶', 'near'],
        [2, '● + 3', 'days'],
        [3, '7 + 2', 'weeks'],
      ] satisfies Card[],
    ],
    [
      'calYear',
      [
        [4, '4 → 5', 'next'],
        [5, '1 2 3 ?', 'nth'],
        [6, '❄ ✿ ☀ ☂', 'three'],
        [7, '30 / 31', 'long'],
        [15, '5 · 11', 'digits'],
        [16, '1 → 2 → 3', 'row'],
      ] satisfies Card[],
    ],
    [
      'calPage',
      [
        [8, '17 ?', 'door'],
        [9, '17 ↑ ?', 'weekday'],
        [10, '9 + 7', 'nthDay'],
        [17, '3 · 6 · 9', 'every'],
        [18, '? ? ? ? ?', 'names'],
      ] satisfies Card[],
    ],
    [
      'calClever',
      [
        [11, '9 → 14', 'sleeps'],
        [12, '30 → 2', 'over'],
        [13, '30 · 31 · 32', 'fake'],
        [19, '❄ + 31', 'lost'],
        [20, '12 < ? < 20', 'secret'],
        [14, '★ ★ ★', 'sleeps'],
      ] satisfies Card[],
    ],
  ],
  (demo) => ['calendar', demo],
);
export const TOTAL_STAGES = calendarLevels.length;

/** The film of a level. */
export const demoOf = (stage: number): DemoKind =>
  calendarLevels.find(({ id }) => id === `calendar-${stage}`)!.skills[1] as DemoKind;
