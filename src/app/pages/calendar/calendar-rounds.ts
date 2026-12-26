import type { CalendarStage, Task, TaskKind } from './calendar-tasks';

/** Seconds until Tilo has fallen asleep, once a visitor has asked. */
export const CALENDAR_PACES = [
  { id: 'off', label: 'paceOff', base: 0 },
  { id: 'relaxed', label: 'paceRelaxed', base: 45 },
  { id: 'normal', label: 'paceNormal', base: 28 },
  { id: 'fast', label: 'paceFast', base: 17 },
] as const;
export type CalendarPace = (typeof CALENDAR_PACES)[number]['id'];

export function parseCalendarPace(value: unknown): CalendarPace {
  return CALENDAR_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}

/** Kinds where a child reads and counts more than once round the wheel. */
const LONGER: Readonly<Partial<Record<TaskKind, number>>> = {
  weeks: 1.2,
  three: 1.3,
  nthDay: 1.15,
  after: 1.2,
  weekLater: 1.15,
  sleeps: 1.3,
  over: 1.4,
  overSleeps: 1.4,
  overDate: 1.4,
  fake: 1.3,
  monthEnd: 1.15,
  digitMonth: 1.15,
  digitDate: 1.15,
  inDigits: 1.15,
  row: 1.7,
  soon: 1.4,
  every: 1.3,
  howMany: 1.15,
  rhythm: 1.6,
  named: 1.4,
  column: 1.3,
  lostPage: 1.3,
  startsOn: 1.15,
  secret: 1.5,
};

export function sleepySeconds(pace: CalendarPace, { kind }: Pick<Task, 'kind'>): number {
  const base = CALENDAR_PACES.find((item) => item.id === pace)?.base ?? 0;
  return Math.round(base * (LONGER[kind] ?? 1));
}

/** Three doors found first try in a row: the golden key, and points double. */
export const GOLDEN_STREAK = 3;

export const POINTS = { door: 10, firstTry: 10, inTime: 15 } as const;

export interface Found {
  readonly firstTry: boolean;
  /** Before Tilo fell asleep. */
  readonly inTime: boolean;
  readonly golden: boolean;
  /** The last door of the round. */
  readonly feast: boolean;
}

/** Points for a door: the golden key and the feast double it, not the bonus for time. */
export function doorPoints({ firstTry, inTime, golden, feast }: Found): number {
  const door =
    (POINTS.door + (firstTry ? POINTS.firstTry : 0)) * (feast ? 2 : 1) * (golden ? 2 : 1);
  return door + (inTime ? POINTS.inTime : 0);
}

/**
 * Three stars when four of five doors were found first try, two for half of them. `total` is the
 * round's own visitors; a second chance won stands in for the visitor it came back for.
 */
export function roundStars(firstTries: number, total: number): 1 | 2 | 3 {
  return firstTries >= total * 0.8 ? 3 : firstTries >= total / 2 ? 2 : 1;
}

export function isMastered(stage: CalendarStage, stars: number): boolean {
  return stars >= stage.masteryStars;
}
