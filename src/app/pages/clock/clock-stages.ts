import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';

// The levels as the menu knows them. This file is part of the start download, so nothing that
// makes puzzles belongs here.

/**
 * The Clock Tower: Pip the owl keeps Scoluna's big clock, and the whole village runs on it.
 * Each turn is an event ("The bakery opens") with a time. The child sets the hands, reads them,
 * or works out how long until something happens.
 *
 * Everything here is pure: events, levels, the round generator, answer choices, the checks,
 * scoring and stars. The page and the scenes only draw what it says.
 */

/**
 * What the child does on a turn:
 * - `set`: move the hands to the time on the card, then ring;
 * - `pick`: read the clock and pick the time from three;
 * - `type`: read the clock and type the digital time;
 * - `until`: say how many minutes from one time to another (or, with `back`, how long ago).
 * - `length`: say a length another way: 90 minutes is an hour and a half;
 * - `order`: tap three visitors in the order they come.
 * A `set` turn with `start` and `hours` is "whole hours later": the hands start at `start`. With
 * `start` and `length` the event lasts that many minutes, and the child sets the clock to its end.
 */
export type ClockTask = 'set' | 'pick' | 'type' | 'until' | 'length' | 'order';
/** What a `length` turn wants: its name, hours and minutes, or minutes alone. */
export type LengthAsk = 'words' | 'hours' | 'minutes';
/** How the card (or the choices) show a time: words, digital, or 24-hour digital. */
export type ClockShow = 'words' | 'digital' | 'digital24';
/** The minute marks a level uses. */
export type MinuteRule = 'hour' | 'half' | 'quarter' | 'quarters' | 'five' | 'one';

export const EVENT_IDS = [
  'rooster',
  'bakery',
  'school',
  'market',
  'post',
  'lunch',
  'nap',
  'swim',
  'tea',
  'bath',
  'fireworks',
  'stars',
] as const;
export type EventId = (typeof EVENT_IDS)[number] | 'midnight';

/** One kind of turn a level asks: what to do and how the time is shown. */
export interface Mode {
  readonly task: ClockTask;
  readonly show: ClockShow;
  /** Whole hours later (with `task: 'set'`). */
  readonly later?: boolean;
  readonly minutes?: MinuteRule;
  /** "How long ago?" (with `task: 'until'`). */
  readonly back?: boolean;
  /** "How long" on the 24-hour clock, ending after noon (with `task: 'until'`). */
  readonly noon?: boolean;
  /** What to turn the length into (with `task: 'length'`). */
  readonly ask?: LengthAsk;
  /** "It lasts 90 minutes": set the clock to the end (with `task: 'set'`). */
  readonly lasts?: boolean;
  /** Three visits close together (with `task: 'order'`). */
  readonly near?: boolean;
}

export interface ClockStage {
  readonly stage: number;
  readonly group: MessageKey;
  /** The rule card on the intro, also the level's skill id. */
  readonly trick: ClockTrick;
  /** The worked example on the level card. */
  readonly example: string;
  readonly minutes: MinuteRule;
  readonly modes: readonly Mode[];
  /** Turns in a round, the midnight bell included. */
  readonly turns: number;
  /** Three stars are needed to master the level. */
  readonly strict?: boolean;
  /** Only the events from late morning on: the 24-hour "how long" level. */
  readonly afternoon?: boolean;
  /** Only events that go on for a while: a rooster does not crow for 90 minutes. */
  readonly lasting?: boolean;
}

export type ClockTrick =
  | 'hour'
  | 'half'
  | 'quarter'
  | 'quarters'
  | 'five'
  | 'toDigital'
  | 'minute'
  | 'afternoon'
  | 'ampm'
  | 'later'
  | 'until'
  | 'ago'
  | 'noon'
  | 'lengths'
  | 'day'
  | 'master';

const set = (show: ClockShow, minutes?: MinuteRule): Mode => ({ task: 'set', show, minutes });
const pick = (show: ClockShow, minutes?: MinuteRule): Mode => ({ task: 'pick', show, minutes });

export const clockStages: readonly ClockStage[] = [
  {
    stage: 1,
    group: 'clockFull',
    trick: 'hour',
    example: '3:00',
    minutes: 'hour',
    modes: [set('words'), pick('words'), set('digital')],
    turns: 9,
  },
  {
    stage: 2,
    group: 'clockFull',
    trick: 'half',
    example: '3:30',
    minutes: 'half',
    modes: [set('words'), pick('words'), set('digital'), pick('digital')],
    turns: 9,
  },
  {
    stage: 3,
    group: 'clockQuarters',
    trick: 'quarter',
    example: '3:15 · 3:45',
    minutes: 'quarter',
    modes: [set('words'), pick('words')],
    turns: 9,
  },
  {
    stage: 4,
    group: 'clockQuarters',
    trick: 'quarters',
    example: '7:45',
    minutes: 'quarters',
    modes: [set('digital'), pick('words'), set('words'), pick('digital')],
    turns: 9,
  },
  {
    stage: 5,
    group: 'clockMinutes',
    trick: 'five',
    example: '4:25',
    minutes: 'five',
    modes: [set('words'), pick('digital'), set('digital'), pick('words')],
    turns: 9,
  },
  {
    stage: 6,
    group: 'clockMinutes',
    trick: 'toDigital',
    example: '8:40',
    minutes: 'five',
    modes: [{ task: 'type', show: 'digital' }, { task: 'type', show: 'digital' }, pick('digital')],
    turns: 9,
  },
  {
    stage: 7,
    group: 'clockMinutes',
    trick: 'minute',
    example: '2:17',
    minutes: 'one',
    modes: [set('digital'), { task: 'type', show: 'digital' }],
    turns: 9,
  },
  {
    stage: 8,
    group: 'clockDay',
    trick: 'afternoon',
    example: '15:00',
    minutes: 'quarters',
    modes: [set('digital24'), pick('digital24')],
    turns: 9,
  },
  {
    stage: 9,
    group: 'clockDay',
    trick: 'ampm',
    example: '7:00 · 19:00',
    minutes: 'quarters',
    modes: [pick('digital24')],
    turns: 9,
  },
  {
    stage: 10,
    group: 'clockHowLong',
    trick: 'later',
    example: '3:30 + 2 h',
    minutes: 'quarters',
    modes: [
      { task: 'set', show: 'digital', later: true },
      { task: 'set', show: 'words', later: true },
    ],
    turns: 9,
  },
  {
    stage: 11,
    group: 'clockHowLong',
    trick: 'until',
    example: '3:40 → 4:15',
    minutes: 'five',
    modes: [{ task: 'until', show: 'digital' }],
    turns: 9,
  },
  {
    stage: 13,
    group: 'clockHowLong',
    trick: 'ago',
    example: '6:15 ← 5:40',
    minutes: 'five',
    modes: [{ task: 'until', show: 'digital', back: true }],
    turns: 9,
  },
  {
    stage: 15,
    group: 'clockHowLong',
    trick: 'lengths',
    example: '90 min = 1 h 30 min',
    minutes: 'quarters',
    modes: [
      { task: 'length', show: 'digital', ask: 'words' },
      { task: 'length', show: 'digital', ask: 'hours' },
      { task: 'length', show: 'digital', ask: 'minutes' },
      { task: 'set', show: 'digital', lasts: true },
    ],
    turns: 9,
    lasting: true,
  },
  {
    stage: 14,
    group: 'clockHowLong',
    trick: 'noon',
    example: '11:40 → 13:05',
    minutes: 'five',
    modes: [{ task: 'until', show: 'digital24', noon: true }],
    // Seven events from lunch on, and the midnight bell.
    turns: 8,
    afternoon: true,
  },
  {
    stage: 16,
    group: 'clockHowLong',
    trick: 'day',
    example: '9:30 · 15:00 · 19:00',
    minutes: 'five',
    modes: [
      { task: 'order', show: 'digital24' },
      { task: 'order', show: 'digital24', near: true },
    ],
    turns: 9,
  },
  {
    stage: 12,
    group: 'clockHowLong',
    trick: 'master',
    example: '⏰',
    minutes: 'five',
    modes: [
      set('words', 'five'),
      // Each picking turn has its own slip among the choices: half four for half past three,
      // swapped hands, and the other half of the day.
      pick('words', 'quarters'),
      pick('digital', 'five'),
      pick('digital24', 'quarters'),
      { task: 'type', show: 'digital', minutes: 'five' },
      set('digital24', 'quarters'),
      { task: 'until', show: 'digital', minutes: 'five' },
      { task: 'set', show: 'digital', later: true, minutes: 'quarters' },
    ],
    turns: 9,
    strict: true,
  },
];

export const clockLevels: readonly Level[] = clockStages.map((stage) => ({
  id: `clock-${stage.stage}`,
  example: stage.example,
  title: `clock${stage.stage}` as MessageKey,
  description: `clock${stage.stage}Help` as MessageKey,
  skills: ['telling-time', stage.trick],
  format: 'clock',
  group: stage.group,
}));
